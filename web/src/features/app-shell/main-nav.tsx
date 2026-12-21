"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/shared/lib/utils";

const links = [
  { href: "/painel", label: "Painel" },
  { href: "/curriculos", label: "Currículos" },
  { href: "/vagas", label: "Vagas" },
];

export function MainNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Principal" className="flex items-center sm:gap-1">
      {links.map(({ href, label }) => {
        const isCurrent = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "flex h-11 items-center rounded-full px-2 font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:px-4",
              isCurrent
                ? "bg-brand-50 text-brand-700"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
