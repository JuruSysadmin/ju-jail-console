import { downloadSandboxFile } from "@/features/sandboxes";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return downloadSandboxFile(id, request);
}
