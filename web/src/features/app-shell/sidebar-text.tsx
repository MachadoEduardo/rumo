import type { ReactNode } from "react";

/** Stays in the page when the sidebar is collapsed, so the icon keeps its name. */
export function SidebarLabel({ children }: { children: ReactNode }) {
  return (
    <span className="truncate transition-opacity duration-200 group-data-collapsed/sidebar:opacity-0">
      {children}
    </span>
  );
}

/** Needs a parent with "group/item relative". */
export function SidebarTooltip({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-full z-10 ml-3 hidden -translate-y-1/2 rounded-lg bg-foreground px-2.5 py-1 text-sm leading-5 whitespace-nowrap text-background opacity-0 transition-opacity duration-150 group-hover/item:opacity-100 group-has-focus-visible/item:opacity-100 group-data-collapsed/sidebar:block"
    >
      {children}
    </span>
  );
}
