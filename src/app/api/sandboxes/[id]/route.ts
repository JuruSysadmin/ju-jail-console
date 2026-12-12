import { getSandbox, stopSandbox } from "@/features/sandboxes";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return getSandbox(id);
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return stopSandbox(id);
}
