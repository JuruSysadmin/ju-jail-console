import { Sandbox } from "@ju-jail2/sdk";
import { resolveClientOptions } from "@/features/auth";
import { parseJsonBody } from "@/shared/http";
import { errorResponse, snapshotOf } from "@/shared/ju-jail";
import { createSandboxBodySchema } from "./schema";

export async function createSandbox(request: Request): Promise<Response> {
  try {
    const body = await parseJsonBody(request, createSandboxBodySchema);
    const client = await resolveClientOptions();
    const sandbox = await Sandbox.create({
      ...client,
      ttlSeconds: body.ttlSeconds,
      ...(body.idempotencyKey !== undefined && {
        idempotencyKey: body.idempotencyKey,
      }),
    });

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
