import type { ReactNode } from "react";

import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";
import type { DumoState } from "@/shared/components/brand/dumo";

type AuthCardProps = {
  title: string;
  description: string;
  dumoState: DumoState;
  footer: ReactNode;
  children: ReactNode;
};

export function AuthCard({ title, description, dumoState, footer, children }: AuthCardProps) {
  return (
    <div className="w-full max-w-sm">
      <div className="flex h-20 items-end">
        <AnimatedDumo state={dumoState} className="w-24 min-w-0" />
      </div>
      <h1 className="mt-4 text-3xl leading-10 font-extrabold">{title}</h1>
      <p className="mt-2 leading-6 text-pretty text-muted-foreground">{description}</p>

      <div className="mt-8">{children}</div>

      <p className="mt-8 text-center text-muted-foreground">{footer}</p>
    </div>
  );
}
