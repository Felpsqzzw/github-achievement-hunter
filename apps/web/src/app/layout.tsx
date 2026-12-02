import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "DevQuest", template: "%s · DevQuest" },
  description: "Acompanhe conquistas do GitHub com dados reais e critérios transparentes.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased font-sans">
        <header className="border-b border-line">
          <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <a href="/" className="font-semibold">
              DevQuest
            </a>
            <a
              href="https://github.com/Felpsqzzw/github-achievement-hunter"
              className="text-sm text-muted hover:text-ink"
            >
              Código-fonte
            </a>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
