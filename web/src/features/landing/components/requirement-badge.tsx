import { CircleCheck, CircleDot, CircleX, type LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/utils";

export type RequirementStatus = "met" | "partial" | "missing";

const statusStyles: Record<RequirementStatus, { label: string; icon: LucideIcon; className: string }> =
  {
    met: { label: "Atende", icon: CircleCheck, className: "bg-success-bg text-success" },
    partial: { label: "Parcial", icon: CircleDot, className: "bg-warning-bg text-warning" },
    missing: { label: "Não atende", icon: CircleX, className: "bg-danger-bg text-danger" },
  };

type RequirementBadgeProps = {
  status: RequirementStatus;
};

export function RequirementBadge({ status }: RequirementBadgeProps) {
  const { label, icon: Icon, className } = statusStyles[status];

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full py-1 pr-2.5 pl-2 text-xs font-semibold",
        className,
      )}
    >
      <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
      {label}
    </span>
  );
}
