import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ju-Jail",
  description: "Console Ju-Jail autenticado via Cloudflare Access.",
  icons: {
    icon: [{ url: "/brand/ju-jail-mark.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
