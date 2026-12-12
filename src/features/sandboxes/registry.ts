import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { consoleStateDir } from "@/shared/state";

export type SandboxRecord = {
  id: string;
  teamSlug: string;
  principalId: string;
  userIssuer: string;
  userSubject: string;
  state: "running" | "stopped";
  expiresAt: string | null;
  createdAt: string;
  stoppedAt: string | null;
};

type Row = {
  id: string;
  team_slug: string;
  principal_id: string;
  user_issuer: string;
  user_subject: string;
  state: "running" | "stopped";
  expires_at: string | null;
  created_at: string;
  stopped_at: string | null;
};

let dbSingleton: DatabaseSync | undefined;

function db(): DatabaseSync {
  if (dbSingleton) return dbSingleton;
  const path = join(consoleStateDir(), "sandboxes.sqlite");
  const database = new DatabaseSync(path);
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS sandboxes (
      id TEXT PRIMARY KEY NOT NULL,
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
  dbSingleton = database;
  return database;
}

function mapRow(row: Row): SandboxRecord {
  return {
    id: row.id,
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
  teamSlug: string;
  principalId: string;
  userIssuer: string;
  userSubject: string;
  expiresAt?: string;
}): void {
  const createdAt = new Date().toISOString();
  db()
    .prepare(
      `INSERT INTO sandboxes (
         id, team_slug, principal_id, user_issuer, user_subject,
         state, expires_at, created_at
       ) VALUES (?, ?, ?, ?, ?, 'running', ?, ?)
       ON CONFLICT(id) DO UPDATE SET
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
      input.teamSlug,
      input.principalId,
      input.userIssuer,
      input.userSubject,
      input.expiresAt ?? null,
      createdAt,
    );
}

export function recordSandboxStopped(id: string): void {
  db()
    .prepare(
      `UPDATE sandboxes
       SET state = 'stopped', stopped_at = ?
       WHERE id = ?`,
    )
    .run(new Date().toISOString(), id);
}

export function listSandboxesForUser(input: {
  teamSlug: string;
  userIssuer: string;
  userSubject: string;
  includeStopped?: boolean;
  limit?: number;
}): SandboxRecord[] {
  const limit = Math.min(Math.max(input.limit ?? 50, 1), 200);
  const includeStopped = input.includeStopped === true;
  const rows = db()
    .prepare(
      `SELECT id, team_slug, principal_id, user_issuer, user_subject,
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
    ) as Row[];
  return rows.map(mapRow);
}
