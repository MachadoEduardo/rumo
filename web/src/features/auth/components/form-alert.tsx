import type { ReactNode } from "react";

import { Notice } from "@/shared/components/notice";

export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <Notice tone="danger" size="sm" role="alert" className="gap-3 rounded-xl px-4 py-3">
      {children}
    </Notice>
  );
}
