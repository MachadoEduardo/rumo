import Link from "next/link";
import type { ReactNode } from "react";

import { AccountMenu } from "@/features/auth/components/account-menu";
import { Logo } from "@/shared/components/brand/logo";
import { DEFAULT_SIGNED_IN_PATH } from "@/shared/lib/safe-next-path";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <a
          href="#conteudo"
          className="sr-only rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
        >
          Pular para o conteúdo
        </a>
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-6 px-5 md:px-8">
          <Link
            href={DEFAULT_SIGNED_IN_PATH}
            className="flex h-11 items-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            <Logo />
            <span className="sr-only">Ir para o painel</span>
          </Link>
          <AccountMenu />
        </div>
      </header>

      <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 md:px-8 md:py-12">
        {children}
      </main>
    </>
  );
}
