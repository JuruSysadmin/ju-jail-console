import { listTemplates } from "@/features/sandboxes/templates";

export const runtime = "nodejs";

export async function GET() {
  return listTemplates();
}
