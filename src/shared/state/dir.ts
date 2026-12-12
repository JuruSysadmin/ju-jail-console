import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";

export function consoleStateDir(): string {
  const configured = process.env.CONSOLE_STATE_DIR;
  if (configured) {
    if (!isAbsolute(configured)) {
      throw new Error("CONSOLE_STATE_DIR precisa ser um caminho absoluto.");
    }
    mkdirSync(configured, { recursive: true, mode: 0o700 });
    return configured;
  }
  const xdg = process.env.XDG_STATE_HOME;
  const base =
    xdg && isAbsolute(xdg) ? xdg : join(homedir(), ".local", "state");
  const dir = join(base, "ju-jail-console");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return dir;
}
