import { and, eq } from "drizzle-orm";
import {
  d1,
  memberships,
  principals,
  teams,
  users,
} from "../../shared/d1/index.ts";
import { AccessError } from "./authorization.ts";
import {
  credentialReferencePattern,
  membershipSchema,
} from "./membership-schema.ts";
import type { AccessIdentity } from "./types/access-identity.ts";
import type { Membership } from "./types/membership.ts";

function consoleTeam(): string {
  const team = process.env.CONSOLE_TEAM;
  if (team === undefined || !credentialReferencePattern.test(team)) {
    throw new AccessError(503, "Diretório D1 não configurado.");
  }
  return team;
}

export async function findMembership(
  identity: AccessIdentity,
): Promise<Membership | null> {
  const team = consoleTeam();

  try {
    const rows = await d1()
      .select({
        team_slug: teams.slug,
        role: memberships.role,
        principal_id: principals.principalId,
        credential_ref: principals.credentialRef,
      })
      .from(users)
      .innerJoin(
        memberships,
        and(
          eq(memberships.userIssuer, users.issuer),
          eq(memberships.userSubject, users.subject),
        ),
      )
      .innerJoin(teams, eq(teams.slug, memberships.teamSlug))
      .innerJoin(
        principals,
        and(
          eq(principals.teamSlug, memberships.teamSlug),
          eq(principals.principalId, memberships.principalId),
        ),
      )
      .where(
        and(
          eq(users.issuer, identity.issuer),
          eq(users.subject, identity.subject),
          eq(memberships.teamSlug, team),
          eq(users.enabled, 1),
          eq(memberships.enabled, 1),
          eq(teams.enabled, 1),
          eq(principals.enabled, 1),
        ),
      )
      .limit(1);

    const row = rows[0];
    return row ? membershipSchema.parse(row) : null;
  } catch (cause) {
    if (cause instanceof AccessError) throw cause;
    throw new AccessError(503, "Não foi possível consultar o diretório.");
  }
}
