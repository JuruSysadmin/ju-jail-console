import { currentIdentity } from "@/features/auth/credentials";
import { findMembership } from "@/features/auth/directory";
import { errorResponse } from "@/shared/ju-jail";

export const runtime = "nodejs";

function teamLabel(slug: string): string {
  const configured = process.env.CONSOLE_TEAM_LABEL;
  if (configured && /^[a-z0-9_-]{1,64}$/i.test(configured)) return configured;
  // Product name is console; D1/infra may still use the legacy slug.
  return slug === "playground" ? "console" : slug;
}

export async function GET() {
  try {
    const identity = await currentIdentity();
    const membership = await findMembership(identity);
    return Response.json({
      identity,
      membership: membership ? {
        team: teamLabel(membership.team_slug),
        role: membership.role,
        principal: membership.principal_id,
      } : null,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    return errorResponse(cause);
  }
}
