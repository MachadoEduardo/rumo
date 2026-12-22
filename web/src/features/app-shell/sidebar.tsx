"use client";

import { PanelLeftClose } from "lucide-react";
import Link from "next/link";

import { AccountMenu } from "@/features/auth/components/account-menu";
import { LogoMark } from "@/shared/components/brand/logo";
import { DEFAULT_SIGNED_IN_PATH } from "@/shared/lib/safe-next-path";

import { MainNav } from "./main-nav";
import {
  collapseBeforePaint,
  keepSidebarCollapsed,
  useSidebarCollapsed,
} from "./sidebar-collapsed";
import { SidebarLabel, SidebarTooltip } from "./sidebar-text";

export function Sidebar() {
  const isCollapsed = useSidebarCollapsed();
  const toggleLabel = isCollapsed ? "Expandir menu" : "Recolher menu";

  return (
    <aside
      data-collapsed={isCollapsed || undefined}
      // The script below may have collapsed it before React starts.
      suppressHydrationWarning
      className="peer group/sidebar fixed inset-y-0 left-0 z-40 hidden w-62 flex-col border-r border-border bg-background px-3 py-4 transition-[width] duration-300 ease-out data-collapsed:w-18 lg:flex"
    >
      <script
        // React only warns about scripts it creates in the browser, where this one is not needed.
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: collapseBeforePaint }}
      />
      <Link
        href={DEFAULT_SIGNED_IN_PATH}
        className="mb-5 flex h-11 items-center gap-2 overflow-hidden rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        <LogoMark className="shrink-0" />
        <span
          aria-hidden="true"
          className="font-heading text-2xl font-extrabold tracking-tight transition-opacity duration-200 group-data-collapsed/sidebar:opacity-0"
        >
          Rumo
        </span>
        <span className="sr-only">Ir para o painel</span>
      </Link>

      <MainNav />

      <div className="mt-auto grid grid-cols-1 gap-1">
        <div className="group/item relative">
          <button
            type="button"
            onClick={() => keepSidebarCollapsed(!isCollapsed)}
            className="flex h-11 w-full items-center gap-3 overflow-hidden rounded-xl px-3.5 font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            <PanelLeftClose
              aria-hidden="true"
              strokeWidth={1.75}
              className="size-5 shrink-0 transition-transform duration-300 group-data-collapsed/sidebar:rotate-180"
            />
            <SidebarLabel>{toggleLabel}</SidebarLabel>
          </button>
          <SidebarTooltip>{toggleLabel}</SidebarTooltip>
        </div>
        <div className="group/item relative">
          <AccountMenu placement="sidebar" />
          <SidebarTooltip>Conta</SidebarTooltip>
        </div>
      </div>
    </aside>
  );
}
