"use client";

import { makeStyles, tokens } from "@fluentui/react-components";
import type { ReactNode } from "react";
import { AppSidebar } from "./AppSidebar";

const useStyles = makeStyles({
  shell: {
    display: "grid",
    gridTemplateColumns: "auto minmax(0, 1fr)",
    minHeight: "100dvh",
    backgroundColor: tokens.colorNeutralBackground2,
  },
  content: {
    minWidth: 0,
    width: "100%",
    maxWidth: "100%",
    overflowX: "hidden",
    paddingInline: tokens.spacingHorizontalXL,
    paddingBlock: tokens.spacingVerticalXL,
    boxSizing: "border-box",
  },
  main: {
    width: "100%",
    maxWidth: "100%",
    minWidth: 0,
    display: "grid",
    gap: tokens.spacingVerticalL,
  },
});

export function AppShell({
  children,
}: {
  readonly children: ReactNode;
}) {
  const styles = useStyles();

  return (
    <div className={styles.shell}>
      <AppSidebar />
      <div className={styles.content}>
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
