import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

import { currentUserQueryKey, fetchCurrentUser } from "../api";

const subscribeToNothing = () => () => {};

function useIsHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}

/**
 * The header and the page hydrate separately and share this query. Whichever comes second
 * may already find the user in the cache, while the server's HTML still shows loading, so
 * the user only appears after hydration.
 */
export function useCurrentUser() {
  const isHydrated = useIsHydrated();
  const { data, isPending, error, refetch, isRefetching } = useQuery({
    queryKey: currentUserQueryKey,
    queryFn: fetchCurrentUser,
    staleTime: 5 * 60 * 1000,
    // The person may have signed out in another tab or device. Coming back to this one checks
    // the session again, so a resume does not stay on the screen.
    refetchOnWindowFocus: "always",
  });

  return {
    user: isHydrated ? data : undefined,
    isPending: !isHydrated || isPending,
    error: isHydrated ? error : null,
    refetch,
    isRefetching,
  };
}
