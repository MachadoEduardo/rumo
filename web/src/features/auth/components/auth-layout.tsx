import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/shared/components/brand/logo";

import { BrandPanel } from "./brand-panel";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-2">
      <div className="flex flex-col px-5 py-3 md:px-8">
        <Link
          href="/"
          className="flex h-11 w-fit items-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <Logo />
          <span className="sr-only">Voltar para a página inicial</span>
        </Link>

        <main className="flex flex-1 items-center justify-center py-6 short:py-3">{children}</main>
      </div>

      <BrandPanel />
    </div>
  );
}
