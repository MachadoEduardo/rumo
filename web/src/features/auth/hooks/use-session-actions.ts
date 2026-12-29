import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { safeNextPath } from "@/shared/lib/safe-next-path";

import {
  currentUserQueryKey,
  signIn,
  signOut,
  signOutEverywhere,
  signUp,
  startDemo,
  type User,
} from "../api";
import { leaveSignedOutMessage } from "@/shared/lib/signed-out-message";

function nextPathFromUrl(): string {
  return safeNextPath(new URLSearchParams(window.location.search).get("next"));
}

function useStartSession() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return (user: User) => {
    queryClient.setQueryData(currentUserQueryKey, user);
    router.replace(nextPathFromUrl());
  };
}

export function useSignIn() {
  return useMutation({ mutationFn: signIn, onSuccess: useStartSession() });
}

export function useSignUp() {
  return useMutation({ mutationFn: signUp, onSuccess: useStartSession() });
}

export function useStartDemo() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: startDemo,
    onSuccess: ({ user, match_id }) => {
      // What is stored may belong to an expired account.
      queryClient.removeQueries();
      queryClient.setQueryData(currentUserQueryKey, user);
      // Not the "next" address: it may belong to an expired account, which no longer exists.
      router.replace(`/analises/${match_id}`);
    },
  });
}

function useEndSession(endSession: () => Promise<void>, message: string) {
  return useMutation({
    mutationFn: endSession,
    onSuccess: () => {
      leaveSignedOutMessage(message);
      // A full load clears the query cache and keeps no protected page in the router cache.
      // Clearing the cache first would refetch /me, get a 401 and race this navigation.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    },
  });
}

export function useSignOut() {
  const { mutate, isPending } = useEndSession(signOut, "Você saiu da conta");

  function start() {
    const toastId = toast.loading("Saindo da conta...");
    mutate(undefined, { onError: (error) => toast.error(error.message, { id: toastId }) });
  }

  return { signOut: start, isPending };
}

export function useSignOutEverywhere() {
  return useEndSession(signOutEverywhere, "Você saiu de todos os dispositivos");
}
