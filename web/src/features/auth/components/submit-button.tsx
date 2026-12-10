import { LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/shared/ui/button";

type SubmitButtonProps = {
  isPending: boolean;
  pendingLabel: string;
  children: ReactNode;
};

export function SubmitButton({ isPending, pendingLabel, children }: SubmitButtonProps) {
  return (
    <Button type="submit" size="lg" disabled={isPending} className="w-full">
      {isPending ? (
        <>
          <LoaderCircle aria-hidden="true" className="animate-spin" />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
