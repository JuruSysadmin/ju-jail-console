"use client";

import {
  Body1,
  Button,
  Card,
  CardHeader,
  Dropdown,
  Field,
  Input,
  makeStyles,
  MessageBar,
  MessageBarBody,
  Option,
  Spinner,
  Title3,
  tokens,
} from "@fluentui/react-components";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { apiErrorSchema } from "@/shared/http";
import {
  createSandboxResponseSchema,
  listTemplatesResponseSchema,
} from "./schema.ts";
import type { CreatedSandbox } from "./types/sandbox-record.ts";
import type { SandboxTemplate } from "./types/template.ts";

const useStyles = makeStyles({
  card: {
    display: "grid",
    gap: tokens.spacingVerticalM,
  },
  form: {
    display: "grid",
    gap: tokens.spacingVerticalM,
  },
});

export function CreateSandboxForm() {
  const styles = useStyles();
  const router = useRouter();
  const [templates, setTemplates] = useState<SandboxTemplate[] | null>(null);
  const [templateId, setTemplateId] = useState("");
  const [ttlSeconds, setTtlSeconds] = useState("300");
  const [vcpuCount, setVcpuCount] = useState("");
  const [memoryMiB, setMemoryMiB] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sandbox, setSandbox] = useState<CreatedSandbox | null>(null);

  const selected =
    templates?.find((template) => template.id === templateId) ?? null;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/templates");
        const data: unknown = await response.json();
        if (!response.ok) {
          if (cancelled) return;
          setError(apiErrorSchema.parse(data).error.message);
          setTemplates([]);
          return;
        }
        const items = listTemplatesResponseSchema.parse(data).templates;
        if (cancelled) return;
        setTemplates(items);
        const first = items[0];
        if (first !== undefined) {
          setTemplateId(first.id);
          setTtlSeconds(String(first.defaultTtlSeconds));
          setVcpuCount(String(first.vcpuCount));
          setMemoryMiB(String(first.memoryMib));
        }
      } catch (cause) {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : "Falha ao listar templates.");
        setTemplates([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (selected === null) return;
    setTtlSeconds(String(selected.defaultTtlSeconds));
    setVcpuCount(String(selected.vcpuCount));
    setMemoryMiB(String(selected.memoryMib));
  }, [selected]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selected === null) return;
    setBusy(true);
    setError(null);
    setSandbox(null);
    try {
      const response = await fetch("/api/sandboxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: selected.id,
          ttlSeconds: Number(ttlSeconds),
          vcpuCount: Number(vcpuCount),
          memoryMiB: Number(memoryMiB),
        }),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        setError(apiErrorSchema.parse(data).error.message);
        return;
      }
      const created = createSandboxResponseSchema.parse(data).sandbox;
      setSandbox(created);
      router.push(`/sandboxes/${encodeURIComponent(created.id)}`);
    } catch (cause) {
      if (!(cause instanceof Error)) throw cause;
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  const resizable =
    selected !== null &&
    (selected.maxVcpuCount > selected.vcpuCount ||
      selected.maxMemoryMib > selected.memoryMib);

  return (
    <Card className={styles.card}>
      <CardHeader
        header={<Title3 as="h2">Criar</Title3>}
        description={
          <Body1>
            MicroVM no Runtime a partir de um template do catálogo.
          </Body1>
        }
      />

      {templates === null ? <Spinner label="Carregando templates…" /> : null}

      {templates !== null && templates.length === 0 ? (
        <MessageBar intent="warning" role="status">
          <MessageBarBody>
            Nenhum template habilitado no D1. Publique um build e sincronize o
            host.
          </MessageBarBody>
        </MessageBar>
      ) : null}

      {templates !== null && templates.length > 0 ? (
        <form className={styles.form} onSubmit={onSubmit}>
          <Field label="Template" required>
            <Dropdown
              value={selected?.label ?? ""}
              selectedOptions={templateId ? [templateId] : []}
              onOptionSelect={(_, data) => {
                if (typeof data.optionValue === "string") {
                  setTemplateId(data.optionValue);
                }
              }}
              disabled={busy}
            >
              {templates.map((template) => (
                <Option
                  key={template.id}
                  value={template.id}
                  text={template.label}
                >
                  {template.label}
                  {template.networking ? " · rede" : ""}
                </Option>
              ))}
            </Dropdown>
          </Field>

          <Field
            label="TTL (segundos)"
            hint="30–300. A VM é encerrada após esse prazo."
            required
          >
            <Input
              name="ttlSeconds"
              type="number"
              value={ttlSeconds}
              min={30}
              max={300}
              required
              disabled={busy}
              onChange={(_, data) => setTtlSeconds(data.value)}
            />
          </Field>

          <Field
            label="vCPU"
            hint={
              selected
                ? `1–${selected.maxVcpuCount}`
                : undefined
            }
            required
          >
            <Input
              name="vcpuCount"
              type="number"
              value={vcpuCount}
              min={1}
              max={selected?.maxVcpuCount ?? 1}
              required
              disabled={busy || !resizable}
              onChange={(_, data) => setVcpuCount(data.value)}
            />
          </Field>

          <Field
            label="Memória (MiB)"
            hint={
              selected
                ? `${selected.memoryMib}–${selected.maxMemoryMib}, múltiplos de 128`
                : undefined
            }
            required
          >
            <Input
              name="memoryMiB"
              type="number"
              value={memoryMiB}
              min={selected?.memoryMib ?? 128}
              max={selected?.maxMemoryMib ?? 128}
              step={128}
              required
              disabled={busy || !resizable}
              onChange={(_, data) => setMemoryMiB(data.value)}
            />
          </Field>

          {error ? (
            <MessageBar intent="error">
              <MessageBarBody>{error}</MessageBarBody>
            </MessageBar>
          ) : null}

          <Button
            type="submit"
            appearance="primary"
            disabled={busy || selected === null}
            aria-busy={busy}
          >
            Criar sandbox
          </Button>
        </form>
      ) : null}

      {sandbox !== null ? (
        <MessageBar intent="success" role="status">
          <MessageBarBody>VM criada ({sandbox.templateId}).</MessageBarBody>
        </MessageBar>
      ) : null}
    </Card>
  );
}
