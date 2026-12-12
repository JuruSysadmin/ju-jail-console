import { createSandbox, listSandboxes } from "@/features/sandboxes";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return listSandboxes(request);
}

export async function POST(request: Request) {
  return createSandbox(request);
}
