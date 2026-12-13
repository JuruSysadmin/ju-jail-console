import { headers } from "next/headers";
import type { ClientOptions } from "@ju-jail2/sdk";
import { accessVerifier } from "./access-identity.mjs";
import { AccessError } from "./authorization.ts";
import { findMembership } from "./directory.ts";
import { resolvePrincipalAccess } from "./principal-access.ts";

export async function currentIdentity() {
  const requestHeaders = await headers();
  const assertion = requestHeaders.get("cf-access-jwt-assertion");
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
  const identity = await currentIdentity();
  const access = await resolvePrincipalAccess(identity);
  return {
    baseUrl: access.baseUrl,
    timeoutMs: 135_000,
    cloudflareAccess: {
      clientId: access.clientId,
      clientSecret: access.clientSecret,
    },
  };
}
