import { RotateCw } from "lucide-react";
import type { Ref } from "react";

import { LoadingButton } from "./loading-button";

type RetryButtonProps = {
  onRetry: () => void;
  isRetrying: boolean;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

export function RetryButton({ onRetry, isRetrying, className, ref }: RetryButtonProps) {
  return (
    <LoadingButton
      ref={ref}
      isPending={isRetrying}
      icon={<RotateCw aria-hidden="true" />}
      pendingIcon={
        <RotateCw aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
      }
      onClick={onRetry}
      className={className}
    >
      Tentar de novo
    </LoadingButton>
  );
}
