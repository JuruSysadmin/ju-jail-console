import { useEffect, useState } from "react";
import { apiErrorSchema } from "@/shared/http";
import {
  createSandboxResponseSchema,
  listTemplatesResponseSchema,
} from "./schema.ts";
import type { CreatedSandbox } from "./types/sandbox-record.ts";
import type { SandboxTemplate } from "./types/template.ts";

export type ErrorSetter = (error: string | null) => void;

export function useTemplateCatalog(setError: ErrorSetter) {
  const [templates, setTemplates] = useState<SandboxTemplate[] | null>(null);
  const [templateId, setTemplateId] = useState("");
  const [ttlSeconds, setTtlSeconds] = useState("300");
  const [vcpuCount, setVcpuCount] = useState("");
  const [memoryMiB, setMemoryMiB] = useState("");

  useEffect(() => {
    const state = { cancelled: false };
    void (async () => {
      try {
        const response = await fetch("/api/templates");
        const data: unknown = await response.json();
        if (!response.ok) {
          if (state.cancelled) return;
          setError(apiErrorSchema.parse(data).error.message);
          setTemplates([]);
          return;
        }
        const items = listTemplatesResponseSchema.parse(data).templates;
        if (state.cancelled) return;
        setTemplates(items);
        const first = items[0];
        if (first !== undefined) {
          setTemplateId(first.id);
          setTtlSeconds(String(first.defaultTtlSeconds));
          setVcpuCount(String(first.vcpuCount));
          setMemoryMiB(String(first.memoryMib));
        }
      } catch (cause) {
        if (state.cancelled) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "Falha ao listar templates.",
        );
        setTemplates([]);
      }
    })();
    return () => {
      state.cancelled = true;
    };
  }, [setError]);

  function selectTemplate(nextId: string): void {
    setTemplateId(nextId);
    const template = templates?.find((item) => item.id === nextId);
    if (template === undefined) return;
    setTtlSeconds(String(template.defaultTtlSeconds));
    setVcpuCount(String(template.vcpuCount));
    setMemoryMiB(String(template.memoryMib));
  }

  return {
    templates,
    templateId,
    ttlSeconds,
    vcpuCount,
    memoryMiB,
    setTtlSeconds,
    setVcpuCount,
    setMemoryMiB,
    selectTemplate,
  };
}

export async function submitSandbox(input: {
  readonly selected: SandboxTemplate;
  readonly ttlSeconds: string;
  readonly vcpuCount: string;
  readonly memoryMiB: string;
  readonly setBusy: (busy: boolean) => void;
  readonly setError: ErrorSetter;
  readonly setSandbox: (sandbox: CreatedSandbox | null) => void;
  readonly goToList: () => void;
}): Promise<void> {
  input.setBusy(true);
  input.setError(null);
  input.setSandbox(null);
  try {
    const response = await fetch("/api/sandboxes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        templateId: input.selected.id,
        ttlSeconds: Number(input.ttlSeconds),
        vcpuCount: Number(input.vcpuCount),
        memoryMiB: Number(input.memoryMiB),
      }),
    });
    const data: unknown = await response.json();
    if (!response.ok) {
      input.setError(apiErrorSchema.parse(data).error.message);
      return;
    }
    const parsed = createSandboxResponseSchema.parse(data).sandbox;
    const created: CreatedSandbox = {
      id: parsed.id,
      templateId: parsed.templateId,
      state: parsed.state,
      ...(parsed.expiresAt !== undefined && {
        expiresAt: parsed.expiresAt,
      }),
    };
    input.setSandbox(created);
    input.goToList();
  } catch (cause) {
    if (!(cause instanceof Error)) throw cause;
    input.setError(cause.message);
  } finally {
    input.setBusy(false);
  }
}
