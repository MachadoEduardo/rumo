"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";

import { isApiError, isSessionExpired } from "@/shared/lib/api-client";
import { leaveSignedOutMessage } from "@/shared/lib/signed-out-message";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { signInPathFor } from "@/shared/lib/safe-next-path";
import { Toaster } from "@/shared/ui/sonner";

/**
 * The cookie may still exist after the token stops being valid (expired, or revoked by
 * "sair de todos os dispositivos"). Clearing it first keeps the sign-in page from
 * redirecting back here in a loop.
 */
async function endExpiredSession() {
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
  leaveSignedOutMessage(
    IS_DEMO_MODE
      ? "Sua sessão terminou. Abra a demonstração de novo."
      : "Sua sessão terminou. Entre de novo para continuar.",
  );
  const currentPath = window.location.pathname + window.location.search;
  window.location.assign(signInPathFor(currentPath));
}

function handleError(error: unknown) {
  if (isSessionExpired(error)) {
    void endExpiredSession();
  }
}

function createQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => !isApiError(error) && failureCount < 2,
        refetchOnWindowFocus: false,
      },
    },
  });
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
      <Toaster />
    </QueryClientProvider>
  );
}
