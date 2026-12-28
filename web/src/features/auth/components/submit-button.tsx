import type { ReactNode } from "react";

import { LoadingButton } from "@/shared/components/loading-button";

type SubmitButtonProps = {
  isPending: boolean;
  pendingLabel: string;
  children: ReactNode;
};

export function SubmitButton({ isPending, pendingLabel, children }: SubmitButtonProps) {
  return (
    <LoadingButton type="submit" size="lg" isPending={isPending} className="w-full">
      {isPending ? pendingLabel : children}
    </LoadingButton>
  );
}
