import { sql } from "drizzle-orm";
import {
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const users = sqliteTable(
  "users",
  {
    issuer: text("issuer").notNull(),
    subject: text("subject").notNull(),
    email: text("email").notNull(),
    displayName: text("display_name"),
    enabled: integer("enabled").notNull().default(1),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [primaryKey({ columns: [table.issuer, table.subject] })],
);

export const teams = sqliteTable("teams", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  enabled: integer("enabled").notNull().default(1),
});

export const principals = sqliteTable(
  "principals",
  {
    teamSlug: text("team_slug")
      .notNull()
      .references(() => teams.slug),
    principalId: text("principal_id").notNull(),
    credentialRef: text("credential_ref").notNull(),
    enabled: integer("enabled").notNull().default(1),
  },
  (table) => [
    primaryKey({ columns: [table.teamSlug, table.principalId] }),
    uniqueIndex("principals_principal_id").on(table.principalId),
    uniqueIndex("principals_credential_ref").on(table.credentialRef),
  ],
);

export const memberships = sqliteTable(
  "memberships",
  {
    userIssuer: text("user_issuer").notNull(),
    userSubject: text("user_subject").notNull(),
    teamSlug: text("team_slug")
      .notNull()
      .references(() => teams.slug),
    principalId: text("principal_id").notNull(),
    role: text("role", { enum: ["owner", "member"] }).notNull(),
    enabled: integer("enabled").notNull().default(1),
  },
  (table) => [
    primaryKey({
      columns: [table.userIssuer, table.userSubject, table.teamSlug],
    }),
  ],
);

export const templates = sqliteTable("templates", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  description: text("description").notNull().default(""),
  enabled: integer("enabled").notNull().default(1),
  defaultTtlSeconds: integer("default_ttl_seconds").notNull(),
  vcpuCount: integer("vcpu_count").notNull(),
  memoryMib: integer("memory_mib").notNull(),
  maxVcpuCount: integer("max_vcpu_count").notNull(),
  maxMemoryMib: integer("max_memory_mib").notNull(),
  networking: integer("networking").notNull().default(0),
  buildId: text("build_id").notNull(),
  r2Prefix: text("r2_prefix").notNull(),
  kernelSha256: text("kernel_sha256").notNull(),
  rootfsSha256: text("rootfs_sha256").notNull(),
  manifestSha256: text("manifest_sha256").notNull(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});
