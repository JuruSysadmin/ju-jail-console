import { createSandbox } from "@/features/sandboxes";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return createSandbox(request);
}
