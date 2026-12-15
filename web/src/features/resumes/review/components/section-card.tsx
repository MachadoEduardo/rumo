import { type LucideIcon, Plus } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/shared/ui/button";

type SectionCardProps = {
  id: string;
  title: string;
  Icon: LucideIcon;
  add?: { label: string; onClick: () => void };
  children: ReactNode;
};

export function SectionCard({ id, title, Icon, add, children }: SectionCardProps) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className="rounded-2xl border border-border bg-card p-4 sm:p-6"
    >
      <h2
        id={`${id}-title`}
        tabIndex={-1}
        className="flex scroll-mt-24 items-center gap-2 text-xl leading-7 font-bold outline-none"
      >
        <Icon aria-hidden="true" className="size-5 text-brand-600" strokeWidth={1.75} />
        {title}
      </h2>
      {children}
      {add && (
        <Button variant="outline" onClick={add.onClick} className="mt-4 w-full sm:w-auto">
          <Plus aria-hidden="true" />
          {add.label}
        </Button>
      )}
    </section>
  );
}
