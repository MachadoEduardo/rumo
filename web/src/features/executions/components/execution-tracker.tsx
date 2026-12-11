"use client";

import { RotateCw } from "lucide-react";

import { isApiError } from "@/shared/lib/api-client";
import { Button } from "@/shared/ui/button";

import { useExecutionStream } from "../hooks/use-execution-stream";
import { ExecutionProgress, ExecutionProgressSkeleton } from "./execution-progress";

type ExecutionTrackerProps = {
  executionId: string;
  onRetry?: () => void;
  isRetrying?: boolean;
};

/** Follows one execution live. Render with key={executionId}. */
export function ExecutionTracker({ executionId, onRetry, isRetrying }: ExecutionTrackerProps) {
  const { query, connection, reconnect } = useExecutionStream(executionId);

  const notFound = isApiError(query.error, "execution_not_found");

  if (query.data && !notFound) {
    return (
      <ExecutionProgress
        execution={query.data}
        connection={connection}
        onReconnect={reconnect}
        onRetry={onRetry}
        isRetrying={isRetrying}
      />
    );
  }
  if (query.isPending) return <ExecutionProgressSkeleton />;

  return (
    <div role="alert" className="rounded-2xl border border-border bg-card p-5 md:p-6">
      <h2 className="text-xl leading-7 font-bold">
        {notFound ? "Essa análise não existe mais" : "Não foi possível carregar o andamento"}
      </h2>
      <p className="mt-1 leading-6 text-muted-foreground">
        {notFound ? "Ela pode ter sido apagada." : "A conexão com o servidor falhou."}
      </p>
      {!notFound && (
        <Button
          variant="outline"
          onClick={() => void query.refetch()}
          className="mt-4 w-full sm:w-auto"
        >
          <RotateCw aria-hidden="true" />
          Tentar de novo
        </Button>
      )}
    </div>
  );
}
