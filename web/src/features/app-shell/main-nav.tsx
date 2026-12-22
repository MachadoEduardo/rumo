"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { cn } from "@/shared/lib/utils";

import { currentLinkIndex, navLinks } from "./nav-links";
import { SidebarLabel, SidebarTooltip } from "./sidebar-text";

type MainNavProps = { onNavigate?: () => void };

function NavList({ currentIndex, onNavigate }: MainNavProps & { currentIndex: number }) {
  return (
    <nav aria-label="Principal">
      <ul className="relative grid grid-cols-1 gap-1">
        <li
          aria-hidden="true"
          // One link (2.75rem) plus the gap (0.25rem) for each step.
          style={{ transform: `translateY(${Math.max(currentIndex, 0) * 3}rem)` }}
          className={cn(
            "absolute inset-x-0 top-0 h-11 rounded-xl bg-brand-50 transition-[transform,opacity] duration-300 ease-out",
            currentIndex < 0 && "opacity-0",
          )}
        />
        {navLinks.map(({ href, label, icon: Icon }, index) => (
          <li key={href} className="group/item relative">
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={index === currentIndex ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-3 overflow-hidden rounded-xl px-3.5 font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                index === currentIndex
                  ? "text-brand-700"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
              <SidebarLabel>{label}</SidebarLabel>
            </Link>
            <SidebarTooltip>{label}</SidebarTooltip>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function CurrentNavList(props: MainNavProps) {
  return <NavList {...props} currentIndex={currentLinkIndex(usePathname())} />;
}

export function MainNav(props: MainNavProps) {
  return (
    <Suspense fallback={<NavList {...props} currentIndex={-1} />}>
      <CurrentNavList {...props} />
    </Suspense>
  );
}
