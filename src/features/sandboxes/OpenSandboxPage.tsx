"use client";

import {
  makeStyles,
  MessageBar,
  MessageBarBody,
  Spinner,
  tokens,
} from "@fluentui/react-components";
import { useEffect, useState } from "react";
import { OpenSandboxForm } from "./OpenSandboxForm";

const useStyles = makeStyles({
  stack: {
    display: "grid",
    gap: tokens.spacingVerticalL,
  },
});

export function OpenSandboxPage() {
  const styles = useStyles();
  const [canOpen, setCanOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const response = await fetch("/api/auth/status");
        const data: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const message =
            typeof data === "object" &&
            data !== null &&
            "error" in data &&
            typeof (data as { error?: { message?: unknown } }).error?.message ===
              "string"
              ? (data as { error: { message: string } }).error.message
              : `Falha ao carregar sessão (HTTP ${response.status})`;
          setError(message);
          return;
        }
        const membership =
          typeof data === "object" &&
          data !== null &&
          "membership" in data
            ? (data as { membership: unknown }).membership
            : null;
        setCanOpen(membership !== null);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return <Spinner label="Carregando…" />;
  }

  if (error) {
    return (
      <MessageBar intent="error">
        <MessageBarBody>{error}</MessageBarBody>
      </MessageBar>
    );
  }

  return (
    <div className={styles.stack}>
      {!canOpen ? (
        <MessageBar intent="warning">
          <MessageBarBody>
            Sem vínculo ativo na equipe. Peça cadastro no diretório.
          </MessageBarBody>
        </MessageBar>
      ) : null}
      <OpenSandboxForm disabled={!canOpen} />
    </div>
  );
}
