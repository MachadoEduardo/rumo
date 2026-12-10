import { CircleCheck, CircleDot, CircleX, type LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/utils";

export type RequirementStatus = "met" | "partial" | "missing";

type StatusStyle = {
  label: string;
  icon: LucideIcon;
  text: string;
  background: string;
  solid: string;
};

export const requirementStatusStyles: Record<RequirementStatus, StatusStyle> = {
  met: {
    label: "Atende",
    icon: CircleCheck,
    text: "text-success",
    background: "bg-success-bg",
    solid: "bg-success",
  },
  partial: {
    label: "Parcial",
    icon: CircleDot,
    text: "text-warning",
    background: "bg-warning-bg",
    solid: "bg-warning",
  },
  missing: {
    label: "Não atende",
    icon: CircleX,
    text: "text-danger",
    background: "bg-danger-bg",
    solid: "bg-danger",
  },
};

type RequirementBadgeProps = {
  status: RequirementStatus;
};

export function RequirementBadge({ status }: RequirementBadgeProps) {
  const { label, icon: Icon, text, background } = requirementStatusStyles[status];

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full py-1 pr-2.5 pl-2 text-xs font-semibold",
        text,
        background,
      )}
    >
      <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
      {label}
    </span>
  );
}
