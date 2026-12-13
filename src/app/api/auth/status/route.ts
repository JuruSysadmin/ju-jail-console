import { currentIdentity } from "@/features/auth/credentials";
import { findMembership } from "@/features/auth/directory";
import { errorResponse } from "@/shared/ju-jail";

export const runtime = "nodejs";

function teamLabel(slug: string): string {
  const configured = process.env.CONSOLE_TEAM_LABEL;
  if (configured === undefined || !/^[a-z0-9_-]{1,64}$/i.test(configured)) {
    return slug;
  }
  return configured;
}

export async function GET() {
  try {
    const identity = await currentIdentity();
    const membership = await findMembership(identity);
    return Response.json(
      {
        identity,
        membership:
          membership === null
            ? null
            : {
                team: teamLabel(membership.team_slug),
                role: membership.role,
                principal: membership.principal_id,
              },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (cause) {
    return errorResponse(cause);
  }
}
