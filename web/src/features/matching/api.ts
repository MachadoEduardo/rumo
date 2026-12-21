import type { Execution } from "@/shared/executions/api";
import { apiRequest, isApiError } from "@/shared/lib/api-client";

import type { GapAnswer, MatchResult, RequirementCorrection } from "./match-result";
import type { JobDetail, JobNames, JobSummary, MatchStatus, MatchSummary } from "./match-summary";

export type MatchDetail = MatchResult & {
  job_id: string;
  job_description: string;
  resume_id: string;
  status: MatchStatus;
  /** Null when the queue refused the last try. */
  execution: Execution | null;
  /** Known as soon as the job is read, while there are still no items. */
  requirement_count: number;
};

export type MatchRequest = { resume_id: string } & (
  { job_description: string } | { job_id: string }
);

export function matchQueryKey(matchId: string) {
  return ["matches", "detail", matchId] as const;
}

export function jobQueryKey(jobId: string) {
  return ["jobs", "detail", jobId] as const;
}

export const jobListQueryKey = ["jobs", "list"] as const;

export function jobPageQueryKey(jobId: string) {
  return ["jobs", "page", jobId] as const;
}

export const recentMatchesQueryKey = ["matches", "recent"] as const;

type MatchFilters = { job_id?: string; status?: MatchStatus; limit?: number };

export function fetchMatches(filters: MatchFilters): Promise<MatchSummary[]> {
  const query = new URLSearchParams(
    Object.entries(filters).map(([name, value]) => [name, String(value)]),
  );
  return apiRequest<MatchSummary[]>(`/matches?${query}`);
}

export function fetchMatch(matchId: string): Promise<MatchDetail> {
  return apiRequest<MatchDetail>(`/matches/${encodeURIComponent(matchId)}`);
}

export function createMatch(request: MatchRequest): Promise<MatchDetail> {
  return apiRequest<MatchDetail>("/matches", { method: "POST", body: request });
}

export function retryMatch(matchId: string): Promise<MatchDetail> {
  return apiRequest<MatchDetail>(`/matches/${encodeURIComponent(matchId)}/retries`, {
    method: "POST",
  });
}

export function answerGap(
  matchId: string,
  itemId: string,
  answer: GapAnswer | null,
): Promise<MatchDetail> {
  return apiRequest<MatchDetail>(`/matches/${matchId}/items/${itemId}/answer`, {
    method: "PUT",
    body: { answer },
  });
}

export function correctRequirement(
  jobId: string,
  requirementId: string,
  correction: RequirementCorrection,
): Promise<void> {
  return apiRequest<void>(`/jobs/${jobId}/requirements/${requirementId}`, {
    method: "PATCH",
    body: "type" in correction ? correction : { removed: correction.is_removed },
  });
}

type Job = Omit<JobDetail, "matches">;

export function fetchJobs(): Promise<JobSummary[]> {
  return apiRequest<JobSummary[]>("/jobs");
}

export function fetchJob(jobId: string): Promise<Job> {
  return apiRequest<Job>(`/jobs/${encodeURIComponent(jobId)}`);
}

export function updateJob(jobId: string, names: JobNames): Promise<Job> {
  return apiRequest<Job>(`/jobs/${encodeURIComponent(jobId)}`, { method: "PATCH", body: names });
}

/** Already deleted in another tab: the person got what they asked for. */
export async function deleteJob(jobId: string): Promise<void> {
  try {
    await apiRequest<void>(`/jobs/${encodeURIComponent(jobId)}`, { method: "DELETE" });
  } catch (error) {
    if (!isApiError(error, "job_not_found")) throw error;
  }
}
