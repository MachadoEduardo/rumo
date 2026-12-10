import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";

export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl bg-danger-bg px-4 py-3 text-sm leading-5 font-medium text-danger"
    >
      <CircleAlert aria-hidden="true" className="mt-px size-5 shrink-0" />
      <p>{children}</p>
    </div>
  );
}
