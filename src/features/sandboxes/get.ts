import { JuJailError } from "@ju-jail2/sdk";
import { errorResponse, snapshotOf } from "@/shared/ju-jail";
import { openSandbox } from "./open";
import { expireDueSandboxes, recordSandboxStopped } from "./registry";

export async function getSandbox(id: string): Promise<Response> {
  expireDueSandboxes();
  try {
    const sandbox = await openSandbox(id);
    if (sandbox.state !== "ready") {
      recordSandboxStopped(id);
      return Response.json(
        {
          ok: false,
          error: {
            kind: "not_found",
            message: "Sandbox encerrada.",
            outcomeUnknown: false,
          },
        },
        { status: 410, headers: { "Cache-Control": "no-store" } },
      );
    }
    return Response.json(
      { ok: true, sandbox: snapshotOf(sandbox) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (cause) {
    if (
      cause instanceof JuJailError &&
      (cause.kind === "not_found" || cause.status === 410 || cause.status === 404)
    ) {
      recordSandboxStopped(id);
    }
    return errorResponse(cause);
  }
}
