import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";

import { RetryButton } from "./retry-button";

type LoadErrorProps = { title: string; onRetry: () => void; isRetrying: boolean };

export function LoadError({ title, onRetry, isRetrying }: LoadErrorProps) {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-6 py-12 text-center"
    >
      <AnimatedDumo state="error" className="w-28" />
      <div>
        <h1 className="text-2xl leading-8 font-bold">{title}</h1>
        <p className="mt-2 leading-6 text-muted-foreground">
          A conexão com o servidor falhou. Seus dados continuam salvos.
        </p>
      </div>
      <RetryButton onRetry={onRetry} isRetrying={isRetrying} className="w-full sm:w-auto" />
    </div>
  );
}
