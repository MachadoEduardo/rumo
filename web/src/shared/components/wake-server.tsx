"use client";

import { useEffect } from "react";

let hasCalled = false;

/** The free server sleeps when idle: calling it early shortens the wait at the demo button. */
export function WakeServer() {
  useEffect(() => {
    if (hasCalled) return;
    hasCalled = true;
    void fetch("/api/health").catch(() => undefined);
  }, []);

  return null;
}
