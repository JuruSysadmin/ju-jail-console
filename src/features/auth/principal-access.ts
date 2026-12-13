import { readFile } from "node:fs/promises";
import path from "node:path";
import { juJailBaseUrl } from "../../shared/ju-jail/config.ts";
import { AccessError } from "./authorization.ts";
import { credentialsPath } from "./credentials-path.ts";
import { findMembership } from "./directory.ts";
import { serviceTokenSchema } from "./service-token-schema.ts";
import type { AccessIdentity } from "./types/access-identity.ts";
import type { PrincipalAccess } from "./types/principal-access.ts";



export async function resolvePrincipalAccess(
  identity: AccessIdentity,
): Promise<PrincipalAccess> {
  const membership = await findMembership(identity);
  if (!membership) {
    throw new AccessError(
      403,
      "Sua identidade não tem vínculo ativo com a equipe.",
    );
  }

  try {
    const file = path.join(
      credentialsPath(),
      `ju-jail-${membership.credential_ref}.json`,
    );
    const token = serviceTokenSchema.parse(
      JSON.parse(await readFile(file, "utf8")),
    );
    return {
      baseUrl: juJailBaseUrl(),
      clientId: token.clientId,
      clientSecret: token.clientSecret,
    };
  } catch (cause) {
    if (cause instanceof AccessError) throw cause;
    throw new AccessError(503, "Credencial do principal Ju-Jail indisponível.");
  }
}

export {type PrincipalAccess} from "./types/principal-access.ts";