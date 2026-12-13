import { getSandbox, stopSandbox } from "@/features/sandboxes";
import type { SandboxRouteContext } from "@/features/sandboxes/types/route-context";

export const runtime = "nodejs";

export async function GET(_request: Request, context: SandboxRouteContext) {
  const { id } = await context.params;
  return getSandbox(id);
}

export async function DELETE(_request: Request, context: SandboxRouteContext) {
  const { id } = await context.params;
  return stopSandbox(id);
}
