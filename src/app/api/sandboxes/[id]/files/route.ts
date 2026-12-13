import { readSandboxFile, writeSandboxFile } from "@/features/sandboxes";
import type { SandboxRouteContext } from "@/features/sandboxes/types/route-context";

export const runtime = "nodejs";

export async function GET(request: Request, context: SandboxRouteContext) {
  const { id } = await context.params;
  return readSandboxFile(id, request);
}

export async function PUT(request: Request, context: SandboxRouteContext) {
  const { id } = await context.params;
  return writeSandboxFile(id, request);
}
