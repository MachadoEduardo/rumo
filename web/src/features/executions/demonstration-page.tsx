"use client";

import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, CircleX, Loader2, RotateCw, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";
import {
  activeExecutionQueryKey,
  type Execution,
  executionQueryKey,
  fetchActiveExecution,
  fetchExecution,
  isExecutionActive,
} from "@/shared/executions/api";
import { ExecutionTracker } from "@/shared/executions/components/execution-tracker";
import { useNow } from "@/shared/executions/hooks/use-now";
import { isApiError } from "@/shared/lib/api-client";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import { type DemoOutcome, startDemoExecution } from "./api";
import { demonstrationCopy } from "./demonstration-copy";

const scenarios = [
  { outcome: "success", label: "Simular sucesso", Icon: CircleCheck },
  { outcome: "fail_once", label: "Simular falha temporária", Icon: TriangleAlert },
  { outcome: "fail", label: "Simular falha definitiva", Icon: CircleX },
] as const satisfies readonly { outcome: DemoOutcome; label: string; Icon: unknown }[];

const WORKER_HINT_AFTER_MS = 5000;

function outcomeOf(execution: Execution): DemoOutcome {
  return execution.flow_type.replace("demo.", "") as DemoOutcome;
}

function WorkerHint({ execution }: { execution: Execution }) {
  const now = useNow(true, 1000);
  if (now - Date.parse(execution.created_at) < WORKER_HINT_AFTER_MS) return null;

  return (
    <p className="mt-4 rounded-xl bg-muted p-4 text-sm leading-6 text-muted-foreground">
      Nenhum worker pegou essa análise ainda. Confira se ele está rodando:{" "}
      <code className="rounded bg-card px-1.5 py-0.5 font-mono text-foreground">
        uv run python -m app.worker
      </code>
    </p>
  );
}

function EmptyProgress() {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border px-5 py-10 text-center">
      <AnimatedDumo className="w-20" />
      <p className="max-w-xs leading-6 text-muted-foreground">
        Escolha um cenário acima para ver as etapas chegando do worker.
      </p>
    </div>
  );
}

export function DemonstrationPage() {
  const queryClient = useQueryClient();
  const activeQuery = useQuery({
    queryKey: activeExecutionQueryKey,
    queryFn: fetchActiveExecution,
  });
  const [startedId, setStartedId] = useState<string | null>(null);
  const executionId = startedId ?? activeQuery.data?.id ?? null;
  // Same cache entry the tracker's stream keeps current.
  const { data: lastSnapshot, error: executionError } = useQuery({
    queryKey: executionQueryKey(executionId ?? "none"),
    queryFn: executionId ? () => fetchExecution(executionId) : skipToken,
    staleTime: Infinity,
  });
  // A deleted execution keeps its last snapshot in the cache; it must not block new ones.
  const execution = isApiError(executionError, "execution_not_found") ? undefined : lastSnapshot;

  const start = useMutation({
    mutationFn: startDemoExecution,
    onSuccess: (started) => {
      queryClient.setQueryData(executionQueryKey(started.id), started);
      setStartedId(started.id);
    },
    onError: async (error) => {
      if (isApiError(error, "not_authenticated")) return;
      toast.error(error.message);
      if (isApiError(error, "execution_in_progress")) {
        const { data: active } = await activeQuery.refetch();
        if (active) setStartedId(active.id);
      }
    },
  });

  const isBusy = start.isPending || (execution !== undefined && isExecutionActive(execution));

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl leading-10 font-extrabold">Demonstração da fila</h1>
      <p className="mt-2 leading-6 text-pretty text-muted-foreground">
        Dispare uma análise simulada e acompanhe cada etapa chegando do worker em tempo real. Esta
        página só existe em desenvolvimento.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {scenarios.map(({ outcome, label, Icon }) => {
          const isStarting = start.isPending && start.variables === outcome;
          return (
            <Button
              key={outcome}
              variant="outline"
              disabled={isBusy}
              onClick={() => start.mutate(outcome)}
              className="h-auto min-h-12 whitespace-normal"
            >
              {isStarting ? (
                <Loader2 aria-hidden="true" className="animate-spin" />
              ) : (
                <Icon aria-hidden="true" />
              )}
              {label}
            </Button>
          );
        })}
      </div>
      {isBusy && !start.isPending && (
        <p className="mt-2 text-sm leading-5 text-muted-foreground">
          Uma análise por vez: os cenários voltam quando esta terminar.
        </p>
      )}

      <div className="mt-8">
        {activeQuery.isPending && !executionId ? (
          <Skeleton className="h-72 w-full rounded-2xl" />
        ) : activeQuery.isError && !executionId ? (
          <div role="alert" className="rounded-2xl border border-border bg-card p-5">
            <p className="leading-6">Não foi possível verificar se há uma análise em andamento.</p>
            <Button
              variant="outline"
              onClick={() => void activeQuery.refetch()}
              className="mt-4 w-full sm:w-auto"
            >
              <RotateCw aria-hidden="true" />
              Tentar de novo
            </Button>
          </div>
        ) : executionId ? (
          <>
            <ExecutionTracker
              key={executionId}
              executionId={executionId}
              copy={demonstrationCopy}
              onRetry={execution ? () => start.mutate(outcomeOf(execution)) : undefined}
              isRetrying={start.isPending}
            />
            {execution?.status === "pending" && <WorkerHint execution={execution} />}
          </>
        ) : (
          <EmptyProgress />
        )}
      </div>
    </div>
  );
}
