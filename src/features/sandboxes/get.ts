import { errorResponse, snapshotOf } from "@/shared/ju-jail";
import { openSandbox } from "./open";

export async function getSandbox(id: string): Promise<Response> {
  try {
    const sandbox = await openSandbox(id);
    return Response.json(
      { ok: true, sandbox: snapshotOf(sandbox) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (cause) {
    return errorResponse(cause);
  }
}
