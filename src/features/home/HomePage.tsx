"use client";

import {
  Body1,
  Caption1,
  makeStyles,
  MessageBar,
  MessageBarBody,
  Spinner,
  Subtitle2,
  Title1,
  tokens,
} from "@fluentui/react-components";
import { ShieldLockRegular, ShieldTaskRegular } from "@fluentui/react-icons";
import { useEffect, useState } from "react";

type AuthStatus = {
  identity: { issuer: string; subject: string; email?: string };
  membership: {
    team: string;
    role: string;
    principal: string;
  } | null;
};

const useStyles = makeStyles({
  page: {
    display: "grid",
    gap: tokens.spacingVerticalXXL,
    animationName: {
      from: { opacity: 0, transform: "translateY(0.5rem)" },
      to: { opacity: 1, transform: "translateY(0)" },
    },
    animationDuration: "420ms",
    animationTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
    animationFillMode: "both",
    "@media (prefers-reduced-motion: reduce)": {
      animationName: "none",
      animationDuration: "0.01ms",
    },
  },
  hero: {
    display: "grid",
    gap: tokens.spacingVerticalM,
    paddingBlockEnd: tokens.spacingVerticalL,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  brandRow: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
  brandIcon: {
    fontSize: "1.75rem",
    color: tokens.colorBrandForeground1,
  },
  brand: {
    margin: 0,
    letterSpacing: "-0.02em",
  },
  lead: {
    maxWidth: "36rem",
    color: tokens.colorNeutralForeground2,
  },
  section: {
    display: "grid",
    gap: tokens.spacingVerticalM,
  },
  sectionTitle: {
    margin: 0,
  },
  sessionGrid: {
    display: "grid",
    gap: tokens.spacingVerticalM,
    gridTemplateColumns: "1fr",
    "@media (min-width: 640px)": {
      gridTemplateColumns: "1fr 1fr",
    },
  },
  field: {
    display: "grid",
    gap: tokens.spacingVerticalXXS,
    padding: tokens.spacingVerticalM,
    backgroundColor: tokens.colorNeutralBackground1,
    borderLeft: `3px solid ${tokens.colorBrandStroke1}`,
  },
  label: {
    color: tokens.colorNeutralForeground3,
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    fontSize: tokens.fontSizeBase100,
  },
  value: {
    fontSize: tokens.fontSizeBase300,
    overflowWrap: "anywhere",
  },
  statusRow: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
});

export function HomePage() {
  const styles = useStyles();
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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
        setStatus(data as AuthStatus);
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
      <MessageBar intent="error" role="alert">
        <MessageBarBody>{error}</MessageBarBody>
      </MessageBar>
    );
  }

  if (!status) return null;

  const email = status.identity.email;
  const membership = status.membership;

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.brandRow}>
          <ShieldLockRegular className={styles.brandIcon} aria-hidden />
          <Title1 as="h1" className={styles.brand}>
            Ju-Jail
          </Title1>
        </div>
        <Body1 className={styles.lead}>
          Console operacional para sandboxes isoladas.
        </Body1>
      </header>

      <section className={styles.section} aria-labelledby="account-heading">
        <Subtitle2 as="h2" id="account-heading" className={styles.sectionTitle}>
          Conta
        </Subtitle2>

        <div className={styles.statusRow}>
          <ShieldTaskRegular />
          {membership ? (
            <Body1>
              Equipe <strong>{membership.team}</strong> · {membership.role}
            </Body1>
          ) : (
            <MessageBar intent="warning" role="status">
              <MessageBarBody>
                Sem vínculo ativo. Peça cadastro no diretório da equipe.
              </MessageBarBody>
            </MessageBar>
          )}
        </div>

        {email ? (
          <div className={styles.sessionGrid}>
            <div className={styles.field}>
              <Caption1 className={styles.label}>Usuário</Caption1>
              <Body1 className={styles.value}>{email}</Body1>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
