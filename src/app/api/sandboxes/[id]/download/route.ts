import { downloadSandboxFile } from "@/features/sandboxes";
import type { SandboxRouteContext } from "@/features/sandboxes/types/route-context";

export const runtime = "nodejs";

export async function GET(request: Request, context: SandboxRouteContext) {
  const { id } = await context.params;
  return downloadSandboxFile(id, request);
}
