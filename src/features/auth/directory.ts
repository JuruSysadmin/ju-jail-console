import { readFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { z } from "zod";
import { AccessError } from "./authorization";

const identifier = /^[a-z0-9_-]{1,64}$/;
const membership = z.object({
  team_slug: z.string(),
  role: z.enum(["owner", "member"]),
  principal_id: z.string(),
  credential_ref: z.string().regex(identifier),
});
const responseSchema = z.object({
  success: z.literal(true),
  result: z.tuple([
    z.object({ success: z.literal(true), results: z.array(membership).max(1) }),
  ]),
});

type AccessIdentity = { issuer: string; subject: string };

export function credentialsPath(): string {
  const dir = process.env.CREDENTIALS_DIRECTORY;
  if (!dir || !isAbsolute(dir)) {
    throw new AccessError(503, "Cofre de credenciais indisponível.");
  }
  return dir;
}

const membershipQuery = `
SELECT t.slug AS team_slug, m.role, p.principal_id, p.credential_ref
FROM users AS u
JOIN memberships AS m ON m.user_issuer = u.issuer AND m.user_subject = u.subject
JOIN teams AS t ON t.slug = m.team_slug
JOIN principals AS p ON p.team_slug = m.team_slug AND p.principal_id = m.principal_id
WHERE u.issuer = ? AND u.subject = ? AND m.team_slug = ?
  AND u.enabled = 1 AND m.enabled = 1 AND t.enabled = 1 AND p.enabled = 1
`;

export async function findMembership(identity: AccessIdentity) {
  const account = process.env.D1_ACCOUNT_ID;
  const database = process.env.D1_DATABASE_ID;
  const team = process.env.CONSOLE_TEAM ?? process.env.PLAYGROUND_TEAM;
  if (!account || !/^[0-9a-f]{32}$/.test(account) ||
      !database || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(database) ||
      !team || !identifier.test(team)) {
    throw new AccessError(503, "Diretório D1 não configurado.");
  }

  try {
    const token = (await readFile(join(credentialsPath(), "d1-reader"), "utf8")).trim();
    if (!token) throw new Error("missing runtime D1 credential");
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${database}/query`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ sql: membershipQuery, params: [identity.issuer, identity.subject, team] }),
        signal: AbortSignal.timeout(5_000),
        redirect: "error",
        cache: "no-store",
      },
    );
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error("D1 query rejected");
    }
    const result = responseSchema.parse(await response.json());
    return result.result[0].results[0] ?? null;
  } catch {
    throw new AccessError(503, "Não foi possível consultar o diretório.");
  }
}
