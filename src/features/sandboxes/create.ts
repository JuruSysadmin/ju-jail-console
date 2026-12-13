import { Sandbox } from "@ju-jail2/sdk";
import { currentMembership, resolveClientOptions } from "@/features/auth";
import { parseJsonBody } from "@/shared/http";
import { errorResponse, snapshotOf } from "@/shared/ju-jail";
import { recordSandboxCreated } from "./registry";
import { createSandboxBodySchema } from "./schema";
import { getEnabledTemplate } from "./templates";

export async function createSandbox(request: Request): Promise<Response> {
  try {
    const body = await parseJsonBody(request, createSandboxBodySchema);
    const template = await getEnabledTemplate(body.templateId);
    if (template === null) {
      return Response.json(
        {
          ok: false,
          error: {
            kind: "invalid_request",
            message: "Template indisponível.",
            outcomeUnknown: false,
          },
        },
        { status: 400 },
      );
    }
    if (
      (body.vcpuCount !== undefined &&
        (body.vcpuCount < 1 || body.vcpuCount > template.maxVcpuCount)) ||
      (body.memoryMiB !== undefined &&
        (body.memoryMiB < template.memoryMib ||
          body.memoryMiB > template.maxMemoryMib ||
          body.memoryMiB % 128 !== 0))
    ) {
      return Response.json(
        {
          ok: false,
          error: {
            kind: "invalid_request",
            message: "Recursos fora do envelope do template.",
            outcomeUnknown: false,
          },
        },
        { status: 400 },
      );
    }

    const { identity, membership } = await currentMembership();
    const client = await resolveClientOptions();
    const sandbox = await Sandbox.create({
      ...client,
      templateId: template.id,
      ttlSeconds: body.ttlSeconds,
      ...(body.vcpuCount !== undefined && { vcpuCount: body.vcpuCount }),
      ...(body.memoryMiB !== undefined && { memoryMiB: body.memoryMiB }),
      ...(body.idempotencyKey !== undefined && {
        idempotencyKey: body.idempotencyKey,
      }),
    });

    try {
      recordSandboxCreated({
        id: sandbox.id,
        templateId: template.id,
        teamSlug: membership.team_slug,
        principalId: membership.principal_id,
        userIssuer: identity.issuer,
        userSubject: identity.subject,
        ...(sandbox.expiresAt !== undefined && { expiresAt: sandbox.expiresAt }),
      });
    } catch (cause) {
      await sandbox.stop();
      throw cause;
    }

    return Response.json(
      {
        ok: true,
        sandbox: { ...snapshotOf(sandbox), templateId: template.id },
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
