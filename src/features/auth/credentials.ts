import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ClientOptions } from "@ju-jail2/sdk";
import { headers } from "next/headers";
import { z } from "zod";
import { juJailBaseUrl } from "@/shared/ju-jail/config";
import { accessVerifier } from "./access-identity.mjs";
import { AccessError } from "./authorization";
import { credentialsPath, findMembership } from "./directory";

const serviceToken = z.strictObject({
  clientId: z.string().regex(/^[A-Za-z0-9_-]+\.access$/),
  clientSecret: z.string().min(1),
});

export async function currentIdentity() {
  const assertion = (await headers()).get("cf-access-jwt-assertion");
  const identity = await accessVerifier()(assertion);
  if (!identity) {
    throw new AccessError(401, "Autenticação do Cloudflare Access exigida.");
  }
  return identity;
}

export async function currentMembership() {
  const identity = await currentIdentity();
  const membership = await findMembership(identity);
  if (!membership) {
    throw new AccessError(403, "Sua identidade não tem vínculo ativo com a equipe.");
  }
  return { identity, membership };
}

export async function resolveClientOptions(): Promise<ClientOptions> {
  const { membership } = await currentMembership();
  const baseUrl = juJailBaseUrl();
  try {
    const file = join(credentialsPath(), `ju-jail-${membership.credential_ref}.json`);
    const cloudflareAccess = serviceToken.parse(JSON.parse(await readFile(file, "utf8")));
    return { baseUrl, timeoutMs: 135_000, cloudflareAccess };
  } catch {
    throw new AccessError(503, "Credencial do principal Ju-Jail indisponível.");
  }
}
