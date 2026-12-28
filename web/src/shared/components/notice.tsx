import { CircleAlert, CircleCheck, type LucideIcon, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

const tones = {
  danger: { DefaultIcon: CircleAlert, colors: "bg-danger-bg text-danger" },
  warning: { DefaultIcon: TriangleAlert, colors: "bg-warning-bg text-warning" },
  success: { DefaultIcon: CircleCheck, colors: "bg-success-bg text-success" },
};

const sizes = {
  default: { box: "rounded-xl px-4 py-3 leading-6", icon: "mt-0.5" },
  sm: { box: "rounded-lg px-3 py-2 text-sm leading-5", icon: "" },
};

export type NoticeProps = {
  tone: keyof typeof tones;
  size?: keyof typeof sizes;
  /** Replaces the icon of the tone. */
  icon?: LucideIcon;
  /** Only for a message that appears after the page has loaded. */
  role?: "alert" | "status";
  className?: string;
  children: ReactNode;
};

export function Notice({ tone, size = "default", icon, role, className, children }: NoticeProps) {
  const { DefaultIcon, colors } = tones[tone];
  const Icon = icon ?? DefaultIcon;

  return (
    <div
      role={role}
      className={cn("flex items-start gap-2 font-medium", colors, sizes[size].box, className)}
    >
      <Icon
        aria-hidden="true"
        className={cn("size-5 shrink-0", sizes[size].icon)}
        strokeWidth={1.75}
      />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
