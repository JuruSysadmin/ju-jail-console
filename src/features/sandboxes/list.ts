import { currentMembership } from "@/features/auth";
import { errorResponse } from "@/shared/ju-jail";
import { listSandboxesForUser } from "./registry";

export async function listSandboxes(request: Request): Promise<Response> {
  try {
    const { identity, membership } = await currentMembership();
    const url = new URL(request.url);
    const includeStopped = url.searchParams.get("includeStopped") === "1";
    const sandboxes = listSandboxesForUser({
      teamSlug: membership.team_slug,
      userIssuer: identity.issuer,
      userSubject: identity.subject,
      includeStopped,
    }).map((row) => ({
      id: row.id,
      templateId: row.templateId,
      state: row.state,
      expiresAt: row.expiresAt,
      createdAt: row.createdAt,
      stoppedAt: row.stoppedAt,
    }));
    return Response.json(
      { ok: true, sandboxes },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (cause) {
    return errorResponse(cause);
  }
}
