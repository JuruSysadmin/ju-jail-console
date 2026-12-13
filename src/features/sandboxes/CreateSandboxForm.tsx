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
import { useState, type SubmitEvent } from "react";
import { submitSandbox, useTemplateCatalog } from "./template-catalog.ts";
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

function TemplateDropdown({
  templates,
  selected,
  templateId,
  busy,
  onSelect,
}: {
  readonly templates: readonly SandboxTemplate[];
  readonly selected: SandboxTemplate | null;
  readonly templateId: string;
  readonly busy: boolean;
  readonly onSelect: (templateId: string) => void;
}) {
  return (
    <Field label="Template" required>
      <Dropdown
        value={selected?.label ?? ""}
        selectedOptions={templateId ? [templateId] : []}
        onOptionSelect={(_, data) => {
          if (typeof data.optionValue === "string") {
            onSelect(data.optionValue);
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
  );
}

function NumberField({
  label,
  name,
  value,
  min,
  max,
  step,
  hint,
  disabled,
  onChange,
}: {
  readonly label: string;
  readonly name: string;
  readonly value: string;
  readonly min: number;
  readonly max: number;
  readonly step: number | undefined;
  readonly hint: string | undefined;
  readonly disabled: boolean;
  readonly onChange: (value: string) => void;
}) {
  return (
    <Field
      label={label}
      {...(hint !== undefined && { hint })}
      required
    >
      <Input
        name={name}
        type="number"
        value={value}
        min={min}
        max={max}
        {...(step !== undefined && { step })}
        required
        disabled={disabled}
        onChange={(_, data) => {
          onChange(data.value);
        }}
      />
    </Field>
  );
}

function CreatedMessage({
  sandbox,
}: {
  readonly sandbox: CreatedSandbox | null;
}) {
  if (sandbox === null) return null;
  return (
    <MessageBar intent="success" role="status">
      <MessageBarBody>VM criada ({sandbox.templateId}).</MessageBarBody>
    </MessageBar>
  );
}


function resourceFieldProperties(
  selected: SandboxTemplate | null,
  busy: boolean,
  resizable: boolean,
) {
  return {
    disabled: busy || !resizable,
    vcpuMax: selected?.maxVcpuCount ?? 1,
    memoryMin: selected?.memoryMib ?? 128,
    memoryMax: selected?.maxMemoryMib ?? 128,
    vcpuHint:
      selected === null
        ? undefined
        : `1–${String(selected.maxVcpuCount)}`,
    memoryHint:
      selected === null
        ? undefined
        : `${String(selected.memoryMib)}–${String(selected.maxMemoryMib)}, múltiplos de 128`,
  };
}

function ResourceFields({
  selected,
  busy,
  resizable,
  vcpuCount,
  memoryMiB,
  onVcpuChange,
  onMemoryChange,
}: {
  readonly selected: SandboxTemplate | null;
  readonly busy: boolean;
  readonly resizable: boolean;
  readonly vcpuCount: string;
  readonly memoryMiB: string;
  readonly onVcpuChange: (value: string) => void;
  readonly onMemoryChange: (value: string) => void;
}) {
  const fields = resourceFieldProperties(selected, busy, resizable);
  return (
    <>
      <NumberField
        label="vCPU"
        name="vcpuCount"
        value={vcpuCount}
        min={1}
        max={fields.vcpuMax}
        step={undefined}
        hint={fields.vcpuHint}
        disabled={fields.disabled}
        onChange={(value) => {
          onVcpuChange(value);
        }}
      />
      <NumberField
        label="Memória (MiB)"
        name="memoryMiB"
        value={memoryMiB}
        min={fields.memoryMin}
        max={fields.memoryMax}
        step={128}
        hint={fields.memoryHint}
        disabled={fields.disabled}
        onChange={(value) => {
          onMemoryChange(value);
        }}
      />
    </>
  );
}

type TemplateCatalog = ReturnType<typeof useTemplateCatalog>;

function TemplateForm({
  catalog,
  selected,
  busy,
  error,
  onSubmit,
}: {
  readonly catalog: TemplateCatalog;
  readonly selected: SandboxTemplate | null;
  readonly busy: boolean;
  readonly error: string | null;
  readonly onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
}) {
  const styles = useStyles();
  const resizable =
    selected !== null &&
    (selected.maxVcpuCount > selected.vcpuCount ||
      selected.maxMemoryMib > selected.memoryMib);
  return (
    <form className={styles.form} onSubmit={onSubmit}>
      <TemplateDropdown
        templates={catalog.templates ?? []}
        selected={selected}
        templateId={catalog.templateId}
        busy={busy}
        onSelect={catalog.selectTemplate}
      />
      <NumberField
        label="TTL (segundos)"
        name="ttlSeconds"
        value={catalog.ttlSeconds}
        min={30}
        max={300}
        step={undefined}
        hint="30–300. A VM é encerrada após esse prazo."
        disabled={busy}
        onChange={(value) => {
          catalog.setTtlSeconds(value);
        }}
      />
      <ResourceFields
        selected={selected}
        busy={busy}
        resizable={resizable}
        vcpuCount={catalog.vcpuCount}
        memoryMiB={catalog.memoryMiB}
        onVcpuChange={(value) => {
          catalog.setVcpuCount(value);
        }}
        onMemoryChange={(value) => {
          catalog.setMemoryMiB(value);
        }}
      />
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
  );
}

export function CreateSandboxForm() {
  const styles = useStyles();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sandbox, setSandbox] = useState<CreatedSandbox | null>(null);
  const catalog = useTemplateCatalog(setError);
  const { templates } = catalog;

  const selected =
    templates?.find((template) => template.id === catalog.templateId) ??
    null;
  function handleSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (selected === null) return;
    void submitSandbox({
      selected,
      ttlSeconds: catalog.ttlSeconds,
      vcpuCount: catalog.vcpuCount,
      memoryMiB: catalog.memoryMiB,
      setBusy,
      setError,
      setSandbox,
      goToList: () => {
        router.push("/sandboxes");
      },
    });
  }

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
        <TemplateForm
          catalog={catalog}
          selected={selected}
          busy={busy}
          error={error}
          onSubmit={handleSubmit}
        />
      ) : null}

      <CreatedMessage sandbox={sandbox} />
    </Card>
  );
}
