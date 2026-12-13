import type { ReactNode } from "react";
import { AppShell } from "@/features/shell";

export default function ConsoleLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
