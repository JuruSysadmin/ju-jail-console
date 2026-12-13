import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

export function consoleStateDirectory(): string {
  const configured = process.env.CONSOLE_STATE_DIR;
  if (configured) {
    if (!path.isAbsolute(configured)) {
      throw new Error("CONSOLE_STATE_DIR precisa ser um caminho absoluto.");
    }
    mkdirSync(configured, { recursive: true, mode: 0o700 });
    return configured;
  }
  const xdg = process.env.XDG_STATE_HOME;
  const base =
    xdg && path.isAbsolute(xdg) ? xdg : path.join(homedir(), ".local", "state");
  const directory = path.join(base, "ju-jail-console");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  return directory;
}
