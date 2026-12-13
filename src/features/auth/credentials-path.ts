import "server-only";

import path from "node:path";
import { AccessError } from "./authorization.ts";

export function credentialsPath(): string {
  const directory = process.env.CREDENTIALS_DIRECTORY;
  if (!directory || !path.isAbsolute(directory)) {
    throw new AccessError(503, "Cofre de credenciais indisponível.");
  }
  return directory;
}
