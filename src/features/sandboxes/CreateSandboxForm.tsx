"use client";

import {
  Body1,
  Button,
  Caption1,
  Card,
  CardHeader,
  Field,
  Input,
  makeStyles,
  MessageBar,
  MessageBarBody,
  Title3,
  tokens,
} from "@fluentui/react-components";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type CreatedSandbox = {
  id: string;
  state: string;
  expiresAt?: string;
};

const useStyles = makeStyles({
  card: {
    display: "grid",
    gap: tokens.spacingVerticalM,
  },
  form: {
    display: "grid",
    gap: tokens.spacingVerticalM,
  },
  result: {
    display: "grid",
    gap: tokens.spacingVerticalXS,
  },
  code: {
    margin: 0,
    padding: tokens.spacingVerticalM,
    backgroundColor: tokens.colorNeutralBackground3,
    borderRadius: tokens.borderRadiusMedium,
    overflowX: "auto",
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
});

export function CreateSandboxForm({ disabled }: { disabled?: boolean }) {
  const styles = useStyles();
  const router = useRouter();
  const [ttlSeconds, setTtlSeconds] = useState("300");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sandbox, setSandbox] = useState<CreatedSandbox | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    setBusy(true);
    setError(null);
    setSandbox(null);
    try {
      const response = await fetch("/api/sandboxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ttlSeconds: Number(ttlSeconds),
        }),
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          typeof data === "object" &&
          data !== null &&
          "error" in data &&
          typeof (data as { error?: { message?: unknown } }).error?.message ===
            "string"
            ? (data as { error: { message: string } }).error.message
            : `Falha ao criar sandbox (HTTP ${response.status})`;
        setError(message);
        return;
      }
      const created =
        typeof data === "object" &&
        data !== null &&
        "sandbox" in data &&
        typeof (data as { sandbox: unknown }).sandbox === "object"
          ? ((data as { sandbox: CreatedSandbox }).sandbox)
          : null;
      if (!created?.id) {
        setError("Resposta inválida do servidor.");
        return;
      }
      setSandbox(created);
      router.push(`/sandboxes/${encodeURIComponent(created.id)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className={styles.card}>
      <CardHeader
        header={<Title3 as="h2">Criar</Title3>}
        description={
          <Body1>
            MicroVM no Runtime. A entrada aparece em{" "}
            <code>/sandboxes</code> e o workbench abre em seguida.
          </Body1>
        }
      />

      <form className={styles.form} onSubmit={onSubmit}>
        <Field
          label="TTL (segundos)"
          hint="30–3600. A VM expira sozinha após esse prazo."
          required
        >
          <Input
            name="ttlSeconds"
            type="number"
            value={ttlSeconds}
            min={30}
            max={3600}
            required
            disabled={disabled || busy}
            onChange={(_, data) => setTtlSeconds(data.value)}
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
          disabled={disabled || busy}
          aria-busy={busy}
        >
          {busy ? "Criando…" : "Criar sandbox"}
        </Button>
      </form>

      {sandbox ? (
        <div className={styles.result} role="status" aria-live="polite">
          <MessageBar intent="success">
            <MessageBarBody>
              Sandbox criada · {sandbox.state}
              {sandbox.expiresAt
                ? ` · expira ${new Date(sandbox.expiresAt).toLocaleString("pt-BR")}`
                : ""}
            </MessageBarBody>
          </MessageBar>
          <Caption1>id</Caption1>
          <pre className={styles.code}>
            <code>{sandbox.id}</code>
          </pre>
        </div>
      ) : null}
    </Card>
  );
}
