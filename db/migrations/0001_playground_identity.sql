CREATE TABLE users (
  issuer TEXT NOT NULL,
  subject TEXT NOT NULL,
  email TEXT NOT NULL,
  display_name TEXT,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (issuer, subject)
) STRICT;

CREATE TABLE teams (
  slug TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1))
) STRICT;

-- principal_id is the stable principal configured in the Go supervisor.
-- credential_ref names a secret delivered to Next.js by the service manager.
CREATE TABLE principals (
  team_slug TEXT NOT NULL REFERENCES teams (slug) ON DELETE RESTRICT,
  principal_id TEXT NOT NULL UNIQUE,
  credential_ref TEXT NOT NULL UNIQUE
    CHECK (length(credential_ref) BETWEEN 1 AND 64
           AND credential_ref NOT GLOB '*[^a-z0-9_-]*'),
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  PRIMARY KEY (team_slug, principal_id)
) STRICT;

CREATE TABLE memberships (
  user_issuer TEXT NOT NULL,
  user_subject TEXT NOT NULL,
  team_slug TEXT NOT NULL,
  principal_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'member')),
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  PRIMARY KEY (user_issuer, user_subject, team_slug),
  FOREIGN KEY (user_issuer, user_subject)
    REFERENCES users (issuer, subject) ON DELETE RESTRICT,
  FOREIGN KEY (team_slug, principal_id)
    REFERENCES principals (team_slug, principal_id) ON DELETE RESTRICT
) STRICT;

CREATE INDEX memberships_principal ON memberships (team_slug, principal_id);
