import { useSyncExternalStore } from "react";

const KEY = "rumo.sidebar-collapsed";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSidebarCollapsed(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(KEY) === "true",
    () => false,
  );
}

export function keepSidebarCollapsed(isCollapsed: boolean): void {
  window.localStorage.setItem(KEY, String(isCollapsed));
  listeners.forEach((listener) => listener());
}

/** Runs while the browser reads the HTML, as a child of the sidebar. */
export const collapseBeforePaint = `if(localStorage.getItem("${KEY}")==="true")document.currentScript.parentElement.dataset.collapsed="true"`;
