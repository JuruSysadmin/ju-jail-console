import { Sandbox } from "@ju-jail2/sdk";
import { currentMembership, resolveClientOptions } from "@/features/auth";
import { parseJsonBody } from "@/shared/http";
import { errorResponse, snapshotOf } from "@/shared/ju-jail";
import { recordSandboxCreated } from "./registry";
import { createSandboxBodySchema } from "./schema";

export async function createSandbox(request: Request): Promise<Response> {
  try {
    const body = await parseJsonBody(request, createSandboxBodySchema);
    const { identity, membership } = await currentMembership();
    const client = await resolveClientOptions();
    const sandbox = await Sandbox.create({
      ...client,
      ttlSeconds: body.ttlSeconds,
      ...(body.idempotencyKey !== undefined && {
        idempotencyKey: body.idempotencyKey,
      }),
    });

    try {
      recordSandboxCreated({
        id: sandbox.id,
        teamSlug: membership.team_slug,
        principalId: membership.principal_id,
        userIssuer: identity.issuer,
        userSubject: identity.subject,
        ...(sandbox.expiresAt !== undefined && { expiresAt: sandbox.expiresAt }),
      });
    } catch (cause) {
      try {
        await sandbox.stop();
      } catch {
        /* best-effort rollback */
      }
      throw cause;
    }

    return Response.json(
      {
        ok: true,
        sandbox: snapshotOf(sandbox),
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (cause) {
    return errorResponse(cause);
  }
}
