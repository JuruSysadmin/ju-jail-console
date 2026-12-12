"use client";

import {
  Body1,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  makeStyles,
  Title3,
  tokens,
} from "@fluentui/react-components";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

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

export function OpenSandboxForm({ disabled }: { disabled?: boolean }) {
  const styles = useStyles();
  const router = useRouter();
  const [id, setId] = useState("");

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = id.trim();
    if (!trimmed || disabled) return;
    router.push(`/sandboxes/${encodeURIComponent(trimmed)}`);
  }

  return (
    <Card className={styles.card}>
      <CardHeader
        header={<Title3 as="h2">Abrir</Title3>}
        description={
          <Body1>
            Reanexa pelo <code>id</code> de uma sandbox ainda viva no Runtime.
          </Body1>
        }
      />
      <form className={styles.form} onSubmit={onSubmit}>
        <Field label="Sandbox id" required>
          <Input
            value={id}
            required
            disabled={disabled}
            onChange={(_, data) => setId(data.value)}
          />
        </Field>
        <Button type="submit" appearance="secondary" disabled={disabled || !id.trim()}>
          Abrir sandbox
        </Button>
      </form>
    </Card>
  );
}
