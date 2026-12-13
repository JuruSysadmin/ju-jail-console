import { readFile } from "node:fs/promises";
import { createServer } from "node:https";
import path from "node:path";
import next from "next";
import { accessVerifier } from "./src/features/auth/access-identity.mjs";

const port = 3000;
const development = process.argv.includes("--dev");
const app = next({ dev: development, hostname: "127.0.0.1", port });
const handle = app.getRequestHandler();

function environment(...names) {
  for (const name of names) {
    const value = process.env[name];
    if (value) return value;
  }
  return;
}

function httpsOrigin(value, name) {
  if (!value) throw new Error(`Configure ${name}.`);
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw new Error(`${name} precisa ser uma origem HTTPS.`);
  }
  return url;
}

function deny(response, status) {
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify({
    ok: false,
    error: { kind: "unauthorized", message: "Autenticação do Cloudflare Access exigida." },
  }));
}

await app.prepare();
const consoleOrigin = httpsOrigin(
  environment("CONSOLE_URL", "PLAYGROUND_URL"),
  "CONSOLE_URL",
);
const verify = accessVerifier();
const credentials = process.env.CREDENTIALS_DIRECTORY;
if (!credentials?.startsWith("/")) {
  throw new Error("Configure os arquivos TLS via CREDENTIALS_DIRECTORY.");
}
const [cert, key] = await Promise.all([
  readFile(path.join(credentials, "origin.crt")),
  readFile(path.join(credentials, "origin.key")),
]);
async function serve(request, response) {
  const assertions = request.headersDistinct["cf-access-jwt-assertion"];
  if (request.headers.host !== consoleOrigin.host || assertions?.length !== 1) {
    deny(response, 401);
    return;
  }
  if (!await verify(assertions[0])) {
    deny(response, 401);
    return;
  }
  if (request.method !== "GET" && request.method !== "HEAD" &&
      (request.headers["sec-fetch-site"] === "cross-site" ||
       (request.headers.origin !== undefined && request.headers.origin !== consoleOrigin.origin))) {
    deny(response, 403);
    return;
  }
  await handle(request, response);
}

const server = createServer(
  { cert, key, minVersion: "TLSv1.3" },
  (request, response) => {
    serve(request, response).catch(() => {
      if (response.headersSent) response.destroy();
      else {
        response.writeHead(500, { "Cache-Control": "no-store" });
        response.end();
      }
    });
  },
);
server.listen(port, "127.0.0.1");
