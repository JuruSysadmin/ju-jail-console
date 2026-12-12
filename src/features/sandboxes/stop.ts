import { errorResponse, snapshotOf } from "@/shared/ju-jail";
import { openSandbox } from "./open";
import { recordSandboxStopped } from "./registry";

export async function stopSandbox(id: string): Promise<Response> {
  try {
    const sandbox = await openSandbox(id);
    await sandbox.stop();
    recordSandboxStopped(id);
    return Response.json(
      {
        ok: true,
        sandbox: { ...snapshotOf(sandbox), state: "stopped" },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (cause) {
    return errorResponse(cause);
  }
}
