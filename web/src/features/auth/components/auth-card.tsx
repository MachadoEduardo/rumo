import type { ReactNode } from "react";

import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";
import type { DumoState } from "@/shared/components/brand/dumo";

type AuthCardProps = {
  title: string;
  description: string;
  dumoState: DumoState;
  footer?: ReactNode;
  children: ReactNode;
};

export function AuthCard({ title, description, dumoState, footer, children }: AuthCardProps) {
  return (
    <div className="w-full max-w-sm">
      <div className="flex items-center gap-3">
        <AnimatedDumo state={dumoState} className="w-20 min-w-0 shrink-0" />
        <h1 className="text-2xl leading-8 font-extrabold md:text-3xl md:leading-10">{title}</h1>
      </div>
      <p className="mt-3 leading-6 text-pretty text-muted-foreground short:hidden">{description}</p>

      <div className="mt-6">{children}</div>

      {footer && <p className="mt-4 text-center text-muted-foreground">{footer}</p>}
    </div>
  );
}
