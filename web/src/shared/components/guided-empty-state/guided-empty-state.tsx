import Link from "next/link";
import type { ReactNode } from "react";

import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";
import type { DumoState } from "@/shared/components/brand/dumo";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { DemoLoop } from "./demo-loop";

type EmptyStateAction = { label: string } & ({ href: string } | { onClick: () => void });

type GuidedEmptyStateProps = {
  title: string;
  description: string;
  action: EmptyStateAction;
  dumoState?: DumoState;
  demo?: ReactNode;
  demoIntervalMs?: number;
  className?: string;
};

function ActionButton({ action }: { action: EmptyStateAction }) {
  if ("href" in action) {
    return (
      <Button asChild className="w-full sm:w-auto">
        <Link href={action.href}>{action.label}</Link>
      </Button>
    );
  }

  return (
    <Button onClick={action.onClick} className="w-full sm:w-auto">
      {action.label}
    </Button>
  );
}

export function GuidedEmptyState({
  title,
  description,
  action,
  dumoState = "idle",
  demo,
  demoIntervalMs,
  className,
}: GuidedEmptyStateProps) {
  return (
    <section
      className={cn(
        "mx-auto flex w-full max-w-md flex-col items-center gap-6 px-5 py-12 text-center",
        className,
      )}
    >
      <AnimatedDumo state={dumoState} className="w-28" />

      <div>
        <h2 className="text-2xl leading-8 font-bold">{title}</h2>
        <p className="mt-2 leading-6 text-pretty text-muted-foreground">{description}</p>
      </div>

      {demo && <DemoLoop intervalMs={demoIntervalMs}>{demo}</DemoLoop>}

      <ActionButton action={action} />
    </section>
  );
}
