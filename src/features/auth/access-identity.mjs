import { createRemoteJWKSet, jwtVerify } from "jose";

let verifier;

function env(...names) {
  for (const name of names) {
    const value = process.env[name];
    if (value) return value;
  }
  return undefined;
}

export function accessVerifier() {
  if (verifier) return verifier;

  const origin = env("CONSOLE_ACCESS_ISSUER", "PLAYGROUND_ACCESS_ISSUER");
  const audience = env("CONSOLE_ACCESS_AUDIENCE", "PLAYGROUND_ACCESS_AUDIENCE");
  if (!origin || !audience || !/^[a-f0-9]{64}$/.test(audience)) {
    throw new Error("Configure CONSOLE_ACCESS_ISSUER e CONSOLE_ACCESS_AUDIENCE.");
  }
  const issuer = new URL(origin);
  if (issuer.protocol !== "https:" || issuer.port || issuer.username ||
      issuer.password || issuer.pathname !== "/" || issuer.search ||
      issuer.hash || !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer.hostname)) {
    throw new Error("CONSOLE_ACCESS_ISSUER precisa ser uma origem Cloudflare Access HTTPS.");
  }
  const keys = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer));

  /** @param {string | undefined | null} assertion */
  verifier = async (assertion) => {
    if (!assertion) return null;
    try {
      const { payload } = await jwtVerify(assertion, keys, {
        algorithms: ["RS256"],
        issuer: issuer.origin,
        audience,
        requiredClaims: ["exp", "sub", "email", "type"],
      });
      if (payload.type !== "app" || typeof payload.sub !== "string" ||
          !payload.sub || typeof payload.email !== "string" || !payload.email) {
        return null;
      }
      return { issuer: issuer.origin, subject: payload.sub, email: payload.email };
    } catch {
      return null;
    }
  };
  return verifier;
}
