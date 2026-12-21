import type { Execution } from "@/shared/executions/api";
import { apiRequest } from "@/shared/lib/api-client";

import type { GapAnswer, MatchResult, RequirementCorrection } from "./match-result";
import type { MatchStatus } from "./match-summary";
import type { SavedJob } from "./new-match/new-match";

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

export function fetchJob(jobId: string): Promise<SavedJob> {
  return apiRequest<SavedJob>(`/jobs/${encodeURIComponent(jobId)}`);
}

export function deleteJob(jobId: string): Promise<void> {
  return apiRequest<void>(`/jobs/${encodeURIComponent(jobId)}`, { method: "DELETE" });
}
