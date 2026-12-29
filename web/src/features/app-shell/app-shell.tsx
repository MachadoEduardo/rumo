import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/shared/components/brand/logo";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { DEFAULT_SIGNED_IN_PATH } from "@/shared/lib/safe-next-path";

import { AccountMenu } from "./account-menu";
import { MobileMenu } from "./mobile-menu";
import { Sidebar } from "./sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>

      <Sidebar />

      {/* The padding matches the two widths of the sidebar. */}
      <div className="flex flex-1 flex-col transition-[padding] duration-300 ease-out lg:pl-62 lg:peer-data-collapsed:pl-18">
        <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md lg:hidden">
          <div className="flex h-16 items-center gap-2 px-5 md:px-8">
            <Link
              href={DEFAULT_SIGNED_IN_PATH}
              className="mr-auto flex h-11 items-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <Logo />
              <span className="sr-only">Ir para o painel</span>
            </Link>
            <MobileMenu />
            <AccountMenu placement="header" />
          </div>
        </header>

        {IS_DEMO_MODE && (
          <p className="border-b border-border bg-brand-50 px-5 py-2 text-center text-sm leading-5 text-pretty text-brand-800 md:px-8">
            Demonstração com currículo e vaga fictícios. A conta vale por 24 horas e depois é
            apagada.
          </p>
        )}

        <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 md:px-8 md:py-12">
          {children}
        </main>
      </div>
    </>
  );
}
