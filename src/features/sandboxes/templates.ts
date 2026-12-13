import { eq } from "drizzle-orm";
import { currentMembership } from "@/features/auth";
import { d1, templates } from "@/shared/d1";
import { errorResponse } from "@/shared/ju-jail";
import type { SandboxTemplate } from "./types/template.ts";

function mapTemplate(row: typeof templates.$inferSelect): SandboxTemplate {
  return {
    id: row.id,
    label: row.label,
    description: row.description,
    defaultTtlSeconds: row.defaultTtlSeconds,
    vcpuCount: row.vcpuCount,
    memoryMib: row.memoryMib,
    maxVcpuCount: row.maxVcpuCount,
    maxMemoryMib: row.maxMemoryMib,
    networking: row.networking === 1,
  };
}

export async function listEnabledTemplates(): Promise<SandboxTemplate[]> {
  const rows = await d1()
    .select()
    .from(templates)
    .where(eq(templates.enabled, 1))
    .orderBy(templates.label);
  return rows.map(mapTemplate);
}

export async function getEnabledTemplate(
  id: string,
): Promise<SandboxTemplate | null> {
  const rows = await d1()
    .select()
    .from(templates)
    .where(eq(templates.id, id))
    .limit(1);
  const row = rows[0];
  if (row === undefined || row.enabled !== 1) return null;
  return mapTemplate(row);
}

export async function listTemplates(): Promise<Response> {
  try {
    await currentMembership();
    const items = await listEnabledTemplates();
    return Response.json(
      { ok: true, templates: items },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (cause) {
    return errorResponse(cause);
  }
}
