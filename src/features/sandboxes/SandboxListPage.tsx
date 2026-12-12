"use client";

import {
  Body1,
  Button,
  Caption1,
  makeStyles,
  MessageBar,
  MessageBarBody,
  Spinner,
  Subtitle2,
  Title3,
  tokens,
} from "@fluentui/react-components";
import { ArrowClockwiseRegular, OpenRegular } from "@fluentui/react-icons";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type SandboxRow = {
  id: string;
  state: "running" | "stopped";
  expiresAt: string | null;
  createdAt: string;
  stoppedAt: string | null;
};

const useStyles = makeStyles({
  stack: {
    display: "grid",
    gap: tokens.spacingVerticalL,
  },
  header: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalM,
  },
  title: {
    margin: 0,
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: tokens.spacingHorizontalS,
  },
  list: {
    display: "grid",
    gap: tokens.spacingVerticalS,
  },
  row: {
    display: "grid",
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingVerticalM,
    backgroundColor: tokens.colorNeutralBackground1,
    borderLeft: `3px solid ${tokens.colorBrandStroke1}`,
    cursor: "pointer",
    ":hover": {
      backgroundColor: tokens.colorNeutralBackground1Hover,
    },
    ":focus-visible": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: tokens.strokeWidthThin,
    },
  },
  rowStopped: {
    borderLeftColor: tokens.colorNeutralStroke1,
    opacity: 0.72,
  },
  id: {
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
    overflowWrap: "anywhere",
  },
  meta: {
    color: tokens.colorNeutralForeground3,
  },
  empty: {
    color: tokens.colorNeutralForeground2,
  },
});

async function readError(response: Response): Promise<string> {
  const data: unknown = await response.json().catch(() => null);
  if (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof (data as { error?: { message?: unknown } }).error?.message === "string"
  ) {
    return (data as { error: { message: string } }).error.message;
  }
  return `HTTP ${response.status}`;
}

export function SandboxListPage() {
  const styles = useStyles();
  const router = useRouter();
  const [rows, setRows] = useState<SandboxRow[] | null>(null);
  const [includeStopped, setIncludeStopped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (stopped: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const query = stopped ? "?includeStopped=1" : "";
      const response = await fetch(`/api/sandboxes${query}`);
      if (!response.ok) {
        setError(await readError(response));
        setRows(null);
        return;
      }
      const data: unknown = await response.json();
      const sandboxes =
        typeof data === "object" &&
        data !== null &&
        "sandboxes" in data &&
        Array.isArray((data as { sandboxes: unknown }).sandboxes)
          ? ((data as { sandboxes: SandboxRow[] }).sandboxes)
          : null;
      if (!sandboxes) {
        setError("Resposta inválida ao listar sandboxes.");
        setRows(null);
        return;
      }
      setRows(sandboxes);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setRows(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(includeStopped);
  }, [includeStopped, load]);

  return (
    <div className={styles.stack}>
      <div className={styles.header}>
        <div>
          <Title3 as="h1" className={styles.title}>
            Sandboxes
          </Title3>
          <Body1 className={styles.empty}>
            Inventário do console. Abrir leva ao workbench (exec + arquivos).
          </Body1>
        </div>
        <div className={styles.actions}>
          <Button
            appearance="secondary"
            icon={<ArrowClockwiseRegular />}
            disabled={loading}
            onClick={() => void load(includeStopped)}
          >
            Atualizar
          </Button>
          <Button
            appearance="subtle"
            disabled={loading}
            onClick={() => setIncludeStopped((value) => !value)}
          >
            {includeStopped ? "Só em execução" : "Incluir paradas"}
          </Button>
          <Button appearance="primary" onClick={() => router.push("/sandboxes/new")}>
            Criar
          </Button>
        </div>
      </div>

      {error ? (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      ) : null}

      {loading && !rows ? <Spinner label="Carregando sandboxes…" /> : null}

      {!loading && rows && rows.length === 0 ? (
        <MessageBar intent="info" role="status">
          <MessageBarBody>
            Nenhuma sandbox {includeStopped ? "registrada" : "em execução"}. Crie
            uma ou abra por id.
          </MessageBarBody>
        </MessageBar>
      ) : null}

      {rows && rows.length > 0 ? (
        <section className={styles.list} aria-label="Lista de sandboxes">
          <Subtitle2 as="h2">
            {rows.length} {rows.length === 1 ? "entrada" : "entradas"}
          </Subtitle2>
          {rows.map((row) => (
            <div
              key={row.id}
              className={`${styles.row}${row.state === "stopped" ? ` ${styles.rowStopped}` : ""}`}
              role="link"
              tabIndex={0}
              onClick={() => router.push(`/sandboxes/${encodeURIComponent(row.id)}`)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  router.push(`/sandboxes/${encodeURIComponent(row.id)}`);
                }
              }}
            >
              <Body1 className={styles.id}>{row.id}</Body1>
              <Caption1 className={styles.meta}>
                {row.state}
                {" · "}
                criada {new Date(row.createdAt).toLocaleString("pt-BR")}
                {row.expiresAt
                  ? ` · expira ${new Date(row.expiresAt).toLocaleString("pt-BR")}`
                  : ""}
              </Caption1>
              <Button
                appearance="subtle"
                icon={<OpenRegular />}
                onClick={(event) => {
                  event.stopPropagation();
                  router.push(`/sandboxes/${encodeURIComponent(row.id)}`);
                }}
              >
                Abrir
              </Button>
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}
