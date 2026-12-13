import { isAbsolute } from "node:path";
import { AccessError } from "./authorization.ts";

export function credentialsPath(): string {
  const dir = process.env.CREDENTIALS_DIRECTORY;
  if (!dir || !isAbsolute(dir)) {
    throw new AccessError(503, "Cofre de credenciais indisponível.");
  }
  return dir;
}
