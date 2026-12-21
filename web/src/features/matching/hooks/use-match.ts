import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { resumesQueryKey } from "@/features/resumes/api";

import {
  answerGap,
  correctRequirement,
  createMatch,
  fetchMatch,
  type MatchDetail,
  matchQueryKey,
  type MatchRequest,
  retryMatch,
} from "../api";
import type { GapAnswer, MatchItem, RequirementCorrection } from "../match-result";

export function useMatch(matchId: string) {
  return useQuery({ queryKey: matchQueryKey(matchId), queryFn: () => fetchMatch(matchId) });
}

/** Creates the analysis and leaves it ready for its page to open. */
export function useStartMatch() {
  const queryClient = useQueryClient();

  return async (request: MatchRequest): Promise<MatchDetail> => {
    const match = await createMatch(request);
    queryClient.setQueryData(matchQueryKey(match.id), match);
    void queryClient.invalidateQueries({ queryKey: resumesQueryKey });
    return match;
  };
}

export function useRetryMatch(matchId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => retryMatch(matchId),
    onSuccess: (match) => queryClient.setQueryData(matchQueryKey(matchId), match),
  });
}

function changeKey(matchId: string) {
  return ["matches", "change", matchId] as const;
}

/** Changes of the same analysis are saved one at a time, in the order they were made. */
function changeOptions(matchId: string) {
  return { mutationKey: changeKey(matchId), scope: { id: `match-${matchId}` } };
}

/** While another change waits, an earlier answer would hide it. */
function isLastChange(queryClient: QueryClient, matchId: string): boolean {
  return queryClient.isMutating({ mutationKey: changeKey(matchId) }) === 1;
}

function keepSaved(queryClient: QueryClient, match: MatchDetail) {
  if (isLastChange(queryClient, match.id)) {
    queryClient.setQueryData(matchQueryKey(match.id), match);
  }
}

function refetchAfterFailure(queryClient: QueryClient, matchId: string) {
  if (isLastChange(queryClient, matchId)) {
    void queryClient.invalidateQueries({ queryKey: matchQueryKey(matchId) });
  }
}

export function useAnswerGap(matchId: string) {
  const queryClient = useQueryClient();

  function show(itemId: string, gap_answer: GapAnswer | null) {
    queryClient.setQueryData<MatchDetail>(
      matchQueryKey(matchId),
      (match) =>
        match && {
          ...match,
          items: match.items.map((item) => (item.id === itemId ? { ...item, gap_answer } : item)),
        },
    );
  }

  return useMutation({
    ...changeOptions(matchId),
    mutationFn: ({ item, answer }: { item: MatchItem; answer: GapAnswer | null }) =>
      answerGap(matchId, item.id, answer),
    // The answer shows at once, and the previous one comes back if it is not saved.
    onMutate: async ({ item, answer }) => {
      await queryClient.cancelQueries({ queryKey: matchQueryKey(matchId) });
      show(item.id, answer);
    },
    onSuccess: (match) => keepSaved(queryClient, match),
    onError: (_, { item }) => {
      show(item.id, item.gap_answer);
      refetchAfterFailure(queryClient, matchId);
    },
  });
}

export function useCorrectRequirement({ id: matchId, job_id }: MatchDetail) {
  const queryClient = useQueryClient();

  return useMutation({
    ...changeOptions(matchId),
    mutationFn: async (change: { item: MatchItem; correction: RequirementCorrection }) => {
      await correctRequirement(job_id, change.item.requirement_id, change.correction);
      // The correction belongs to the job. The new score comes with the analysis.
      return fetchMatch(matchId);
    },
    onSuccess: (match) => keepSaved(queryClient, match),
    onError: () => refetchAfterFailure(queryClient, matchId),
  });
}
