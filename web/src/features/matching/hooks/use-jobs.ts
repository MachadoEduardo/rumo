import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { resumesQueryKey } from "@/features/resumes/api";

import {
  deleteJob,
  fetchJob,
  fetchJobs,
  fetchMatches,
  jobListQueryKey,
  jobPageQueryKey,
  recentMatchesQueryKey,
  updateJob,
} from "../api";
import type { JobDetail, JobNames, MatchOutcome } from "../match-summary";

const ANALYZING_REFRESH_MS = 3000;
const RECENT_MATCHES = 5;

/** Refreshes the page by itself only while there is an analysis to wait for. */
function refreshWhileAnalyzing(outcomes: (MatchOutcome | null)[] | undefined): number | false {
  return outcomes?.some((outcome) => outcome?.status === "analyzing")
    ? ANALYZING_REFRESH_MS
    : false;
}

export function useJobs() {
  return useQuery({
    queryKey: jobListQueryKey,
    queryFn: fetchJobs,
    refetchInterval: ({ state }) =>
      refreshWhileAnalyzing(state.data?.map(({ latest_match }) => latest_match)),
  });
}

/** The job with its analyses, which the API answers apart. */
export function useJobPage(jobId: string) {
  return useQuery({
    queryKey: jobPageQueryKey(jobId),
    queryFn: async (): Promise<JobDetail> => {
      const [job, matches] = await Promise.all([fetchJob(jobId), fetchMatches({ job_id: jobId })]);
      return { ...job, matches };
    },
    refetchInterval: ({ state }) => refreshWhileAnalyzing(state.data?.matches),
  });
}

/** The running analysis and the latest finished ones, together so one never misses the other. */
export function useRecentMatches() {
  return useQuery({
    queryKey: recentMatchesQueryKey,
    queryFn: async () => {
      const [analyzing, done] = await Promise.all([
        fetchMatches({ status: "analyzing" }),
        fetchMatches({ status: "done", limit: RECENT_MATCHES }),
      ]);
      return [...analyzing, ...done];
    },
    refetchInterval: ({ state }) => refreshWhileAnalyzing(state.data),
  });
}

export function useRenameJob(jobId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (names: JobNames) => updateJob(jobId, names),
    onSuccess: ({ title, company }) =>
      queryClient.setQueryData<JobDetail>(
        jobPageQueryKey(jobId),
        (job) => job && { ...job, title, company },
      ),
  });
}

export function useDeleteJob(jobId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => deleteJob(jobId),
    // Not the page of the job, still open, which would look for it again and not find it.
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: jobListQueryKey });
      void queryClient.invalidateQueries({ queryKey: resumesQueryKey });
    },
  });
}
