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
  Spinner,
  Textarea,
  Title3,
  tokens,
} from "@fluentui/react-components";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

type SandboxSnapshot = {
  id: string;
  state: string;
  expiresAt?: string;
};

type ExecResult = {
  exitCode: number;
  stdoutUtf8: string;
  stderrUtf8: string;
};

const useStyles = makeStyles({
  stack: {
    display: "grid",
    gap: tokens.spacingVerticalL,
  },
  card: {
    display: "grid",
    gap: tokens.spacingVerticalM,
  },
  form: {
    display: "grid",
    gap: tokens.spacingVerticalM,
  },
  row: {
    display: "flex",
    flexWrap: "wrap",
    gap: tokens.spacingHorizontalS,
  },
  code: {
    margin: 0,
    padding: tokens.spacingVerticalM,
    backgroundColor: tokens.colorNeutralBackground3,
    borderRadius: tokens.borderRadiusMedium,
    overflowX: "auto",
    whiteSpace: "pre-wrap",
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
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

export function SandboxWorkbench({ id }: { id: string }) {
  const styles = useStyles();
  const router = useRouter();
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [sandbox, setSandbox] = useState<SandboxSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [executable, setExecutable] = useState("/bin/sh");
  const [argsText, setArgsText] = useState("-c\necho hello from guest");
  const [execResult, setExecResult] = useState<ExecResult | null>(null);

  const [filePath, setFilePath] = useState("notes.txt");
  const [fileContents, setFileContents] = useState("conteúdo de teste\n");
  const [fileReadback, setFileReadback] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    const response = await fetch(`/api/sandboxes/${encodeURIComponent(id)}`);
    if (!response.ok) {
      setError(await readError(response));
      setSandbox(null);
      return;
    }
    const data: unknown = await response.json();
    const next =
      typeof data === "object" &&
      data !== null &&
      "sandbox" in data &&
      typeof (data as { sandbox: unknown }).sandbox === "object"
        ? ((data as { sandbox: SandboxSnapshot }).sandbox)
        : null;
    if (!next?.id) {
      setError("Resposta inválida ao inspecionar sandbox.");
      return;
    }
    setSandbox(next);
  }, [id]);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        await refresh();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        setLoading(false);
      }
    })();
  }, [refresh]);

  async function onExec(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setExecResult(null);
    try {
      const args = argsText
        .split("\n")
        .map((line) => line.trimEnd())
        .filter((line, index, all) => !(line === "" && index === all.length - 1));
      const response = await fetch(
        `/api/sandboxes/${encodeURIComponent(id)}/exec`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ executable, args }),
        },
      );
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setError(await readError(response));
        return;
      }
      const result =
        typeof data === "object" &&
        data !== null &&
        "result" in data &&
        typeof (data as { result: unknown }).result === "object"
          ? ((data as { result: ExecResult }).result)
          : null;
      if (!result) {
        setError("Resposta inválida do exec.");
        return;
      }
      setExecResult(result);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  async function onWrite(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/sandboxes/${encodeURIComponent(id)}/files`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            path: filePath,
            contents: fileContents,
            encoding: "utf8",
          }),
        },
      );
      if (!response.ok) {
        setError(await readError(response));
        return;
      }
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  async function onRead() {
    setBusy(true);
    setError(null);
    setFileReadback(null);
    try {
      const url = new URL(
        `/api/sandboxes/${encodeURIComponent(id)}/files`,
        window.location.origin,
      );
      url.searchParams.set("path", filePath);
      url.searchParams.set("encoding", "utf8");
      const response = await fetch(url);
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setError(await readError(response));
        return;
      }
      const contents =
        typeof data === "object" &&
        data !== null &&
        "file" in data &&
        typeof (data as { file?: { contents?: unknown } }).file?.contents ===
          "string"
          ? (data as { file: { contents: string } }).file.contents
          : null;
      if (contents === null) {
        setError("Resposta inválida da leitura.");
        return;
      }
      setFileReadback(contents);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  async function onUpload(file: File | null) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const url = new URL(
        `/api/sandboxes/${encodeURIComponent(id)}/upload`,
        window.location.origin,
      );
      url.searchParams.set("path", filePath || file.name);
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: file,
      });
      if (!response.ok) {
        setError(await readError(response));
        return;
      }
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  async function onDownload() {
    setBusy(true);
    setError(null);
    try {
      const url = new URL(
        `/api/sandboxes/${encodeURIComponent(id)}/download`,
        window.location.origin,
      );
      url.searchParams.set("path", filePath);
      const response = await fetch(url);
      if (!response.ok) {
        setError(await readError(response));
        return;
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filePath.split("/").pop() || "download";
      anchor.click();
      URL.revokeObjectURL(objectUrl);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  async function onStop() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/sandboxes/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setError(await readError(response));
        return;
      }
      router.push("/sandboxes/new");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <Spinner label="Carregando sandbox…" />;
  }

  return (
    <div className={styles.stack}>
      <Card className={styles.card}>
        <CardHeader
          header={<Title3 as="h2">Sandbox</Title3>}
          description={
            <Body1>
              {sandbox
                ? `${sandbox.state}${sandbox.expiresAt ? ` · expira ${new Date(sandbox.expiresAt).toLocaleString("pt-BR")}` : ""}`
                : "Não encontrada"}
            </Body1>
          }
        />
        <Caption1>id</Caption1>
        <pre className={styles.code}>
          <code>{id}</code>
        </pre>
        <div className={styles.row}>
          <Button appearance="secondary" disabled={busy} onClick={() => void refresh()}>
            Atualizar
          </Button>
          <Button appearance="primary" disabled={busy || !sandbox} onClick={() => void onStop()}>
            Encerrar
          </Button>
        </div>
      </Card>

      {error ? (
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      ) : null}

      <Card className={styles.card}>
        <CardHeader header={<Title3 as="h3">Executar</Title3>} />
        <form className={styles.form} onSubmit={(event) => void onExec(event)}>
          <Field label="Executável" required>
            <Input
              value={executable}
              disabled={busy || !sandbox}
              onChange={(_, data) => setExecutable(data.value)}
            />
          </Field>
          <Field label="Args (uma por linha)" hint="Ex.: -c e o script na linha seguinte">
            <Textarea
              value={argsText}
              disabled={busy || !sandbox}
              rows={4}
              onChange={(_, data) => setArgsText(data.value)}
            />
          </Field>
          <Button type="submit" appearance="primary" disabled={busy || !sandbox}>
            Rodar
          </Button>
        </form>
        {execResult ? (
          <div>
            <Caption1>exit {execResult.exitCode}</Caption1>
            <pre className={styles.code}>
              <code>{execResult.stdoutUtf8 || "(stdout vazio)"}</code>
            </pre>
            {execResult.stderrUtf8 ? (
              <pre className={styles.code}>
                <code>{execResult.stderrUtf8}</code>
              </pre>
            ) : null}
          </div>
        ) : null}
      </Card>

      <Card className={styles.card}>
        <CardHeader
          header={<Title3 as="h3">Arquivos</Title3>}
          description={<Body1>Paths relativos ao workspace do guest.</Body1>}
        />
        <form className={styles.form} onSubmit={(event) => void onWrite(event)}>
          <Field label="Path" required>
            <Input
              value={filePath}
              disabled={busy || !sandbox}
              onChange={(_, data) => setFilePath(data.value)}
            />
          </Field>
          <Field label="Conteúdo (utf8)">
            <Textarea
              value={fileContents}
              disabled={busy || !sandbox}
              rows={5}
              onChange={(_, data) => setFileContents(data.value)}
            />
          </Field>
          <div className={styles.row}>
            <Button type="submit" appearance="primary" disabled={busy || !sandbox}>
              Escrever
            </Button>
            <Button
              type="button"
              appearance="secondary"
              disabled={busy || !sandbox}
              onClick={() => void onRead()}
            >
              Ler
            </Button>
            <Button
              type="button"
              appearance="secondary"
              disabled={busy || !sandbox}
              onClick={() => void onDownload()}
            >
              Download
            </Button>
            <Button
              type="button"
              appearance="secondary"
              disabled={busy || !sandbox}
              onClick={() => uploadInputRef.current?.click()}
            >
              Upload
            </Button>
            <input
              ref={uploadInputRef}
              type="file"
              hidden
              disabled={busy || !sandbox}
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                event.target.value = "";
                void onUpload(file);
              }}
            />
          </div>
        </form>
        {fileReadback !== null ? (
          <pre className={styles.code}>
            <code>{fileReadback}</code>
          </pre>
        ) : null}
      </Card>
    </div>
  );
}
