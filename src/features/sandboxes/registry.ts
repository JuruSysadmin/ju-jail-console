import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import { consoleStateDirectory } from "../../shared/state/directory.ts";
import type { SandboxRowSql } from "./types/registry-row.ts";
import type { SandboxRecord } from "./types/sandbox-record.ts";



let databaseSingleton: DatabaseSync | undefined;

function database(): DatabaseSync {
  if (databaseSingleton) return databaseSingleton;
  const databasePath = path.join(
    consoleStateDirectory(),
    "sandboxes-v2.sqlite",
  );
  const database = new DatabaseSync(databasePath);
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS sandboxes (
      id TEXT PRIMARY KEY NOT NULL,
      template_id TEXT NOT NULL,
      team_slug TEXT NOT NULL,
      principal_id TEXT NOT NULL,
      user_issuer TEXT NOT NULL,
      user_subject TEXT NOT NULL,
      state TEXT NOT NULL CHECK (state IN ('running', 'stopped')),
      expires_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      stopped_at TEXT
    ) STRICT;
    CREATE INDEX IF NOT EXISTS sandboxes_team_user_created
      ON sandboxes (team_slug, user_issuer, user_subject, created_at DESC);
  `);
  databaseSingleton = database;
  return database;
}

const sandboxRowSqlSchema = z.object({
  id: z.string(),
  template_id: z.string(),
  team_slug: z.string(),
  principal_id: z.string(),
  user_issuer: z.string(),
  user_subject: z.string(),
  state: z.enum(["running", "stopped"]),
  expires_at: z.string().nullable(),
  created_at: z.string(),
  stopped_at: z.string().nullable(),
});

function mapRow(row: SandboxRowSql): SandboxRecord {
  return {
    id: row.id,
    templateId: row.template_id,
    teamSlug: row.team_slug,
    principalId: row.principal_id,
    userIssuer: row.user_issuer,
    userSubject: row.user_subject,
    state: row.state,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    stoppedAt: row.stopped_at,
  };
}

export function recordSandboxCreated(input: {
  id: string;
  templateId: string;
  teamSlug: string;
  principalId: string;
  userIssuer: string;
  userSubject: string;
  expiresAt?: string;
}): void {
  const createdAt = new Date().toISOString();
  database()
    .prepare(
      `INSERT INTO sandboxes (
         id, template_id, team_slug, principal_id, user_issuer, user_subject,
         state, expires_at, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, 'running', ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         template_id = excluded.template_id,
         team_slug = excluded.team_slug,
         principal_id = excluded.principal_id,
         user_issuer = excluded.user_issuer,
         user_subject = excluded.user_subject,
         state = 'running',
         expires_at = excluded.expires_at,
         created_at = excluded.created_at,
         stopped_at = NULL`,
    )
    .run(
      input.id,
      input.templateId,
      input.teamSlug,
      input.principalId,
      input.userIssuer,
      input.userSubject,
      input.expiresAt ?? null,
      createdAt,
    );
}

export function recordSandboxStopped(id: string): void {
  database()
    .prepare(
      `UPDATE sandboxes
       SET state = 'stopped', stopped_at = ?
       WHERE id = ?`,
    )
    .run(new Date().toISOString(), id);
}

export function expireDueSandboxes(nowIso: string = new Date().toISOString()): number {
  const result = database()
    .prepare(
      `UPDATE sandboxes
       SET state = 'stopped', stopped_at = ?
       WHERE state = 'running'
         AND expires_at IS NOT NULL
         AND expires_at <= ?`,
    )
    .run(nowIso, nowIso);
  return Number(result.changes);
}

export function listSandboxesForUser(input: {
  teamSlug: string;
  userIssuer: string;
  userSubject: string;
  includeStopped?: boolean;
  limit?: number;
}): SandboxRecord[] {
  expireDueSandboxes();
  const requested = input.limit ?? 50;
  const limit = Math.min(Math.max(requested, 1), 200);
  const includeStopped = input.includeStopped === true;
  const rows = database()
    .prepare(
      `SELECT id, template_id, team_slug, principal_id, user_issuer, user_subject,
              state, expires_at, created_at, stopped_at
       FROM sandboxes
       WHERE team_slug = ?
         AND user_issuer = ?
         AND user_subject = ?
         AND (? = 1 OR state = 'running')
       ORDER BY created_at DESC
       LIMIT ?`,
    )
    .all(
      input.teamSlug,
      input.userIssuer,
      input.userSubject,
      includeStopped ? 1 : 0,
      limit,
    );
  return sandboxRowSqlSchema.array().parse(rows).map((row) => mapRow(row));
}

export {type SandboxRecord} from "./types/sandbox-record.ts";