import { CircleAlert, CircleCheck, CircleX, LoaderCircle, type LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/utils";

import type { ResumeStatus } from "../api";
import { resumeStatusLabels } from "../resume-status";

const statusStyles: Record<ResumeStatus, { Icon: LucideIcon; color: string }> = {
  importing: { Icon: LoaderCircle, color: "text-brand-700" },
  import_failed: { Icon: CircleX, color: "text-danger" },
  ready_for_review: { Icon: CircleAlert, color: "text-warning" },
  confirmed: { Icon: CircleCheck, color: "text-success" },
};

export function ResumeStatusText({ status }: { status: ResumeStatus }) {
  const { Icon, color } = statusStyles[status];

  return (
    <p className={cn("flex items-center gap-1.5 leading-5 font-medium", color)}>
      <Icon
        aria-hidden="true"
        strokeWidth={1.75}
        className={cn(
          "size-5 shrink-0",
          status === "importing" && "animate-spin motion-reduce:animate-none",
        )}
      />
      {resumeStatusLabels[status]}
    </p>
  );
}
