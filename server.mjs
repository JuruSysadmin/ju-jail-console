import { readFile } from "node:fs/promises";
import { createServer } from "node:https";
import { join } from "node:path";
import next from "next";
import { accessVerifier } from "./src/features/auth/access-identity.mjs";

const port = 3000;
const dev = process.argv.includes("--dev");
const app = next({ dev, hostname: "127.0.0.1", port });
const handle = app.getRequestHandler();

function env(...names) {
  for (const name of names) {
    const value = process.env[name];
    if (value) return value;
  }
  return undefined;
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

function deny(res, status) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify({
    ok: false,
    error: { kind: "unauthorized", message: "Autenticação do Cloudflare Access exigida." },
  }));
}

await app.prepare();
const consoleOrigin = httpsOrigin(
  env("CONSOLE_URL", "PLAYGROUND_URL"),
  "CONSOLE_URL",
);
const verify = accessVerifier();
const credentials = process.env.CREDENTIALS_DIRECTORY;
if (!credentials?.startsWith("/")) {
  throw new Error("Configure os arquivos TLS via CREDENTIALS_DIRECTORY.");
}
const [cert, key] = await Promise.all([
  readFile(join(credentials, "origin.crt")),
  readFile(join(credentials, "origin.key")),
]);
async function serve(req, res) {
  const assertions = req.headersDistinct["cf-access-jwt-assertion"];
  if (req.headers.host !== consoleOrigin.host || assertions?.length !== 1) {
    deny(res, 401);
    return;
  }
  if (!await verify(assertions[0])) {
    deny(res, 401);
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD" &&
      (req.headers["sec-fetch-site"] === "cross-site" ||
       (req.headers.origin !== undefined && req.headers.origin !== consoleOrigin.origin))) {
    deny(res, 403);
    return;
  }
  await handle(req, res);
}

const server = createServer({ cert, key, minVersion: "TLSv1.3" }, (req, res) => {
  serve(req, res).catch(() => {
    if (res.headersSent) res.destroy();
    else {
      res.writeHead(500, { "Cache-Control": "no-store" });
      res.end();
    }
  });
});
server.on("upgrade", (_request, socket) => socket.destroy());
server.listen(port, "127.0.0.1");
