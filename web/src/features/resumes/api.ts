import type { Execution } from "@/shared/executions/api";
import { apiDownload, apiRequest, type DownloadedFile } from "@/shared/lib/api-client";

import type { ResumeContent } from "./resume-content";

export type ResumeStatus = "importing" | "import_failed" | "ready_for_review" | "confirmed";

export type ResumeSummary = {
  id: string;
  title: string;
  file_type: "pdf" | "docx";
  created_at: string;
  status: ResumeStatus;
  confirmed_at: string | null;
  match_count: number;
};

export type ResumeDetail = ResumeSummary & {
  execution: Execution | null;
  extraction: ResumeContent | null;
  confirmed_content: ResumeContent | null;
};

/** Also the prefix of every resume's key, so invalidating it refreshes the list and the pages. */
export const resumesQueryKey = ["resumes"] as const;

export function resumeQueryKey(resumeId: string) {
  return ["resumes", "detail", resumeId] as const;
}

export const resumeListQueryKey = ["resumes", "list"] as const;

export function fetchResumes(): Promise<ResumeSummary[]> {
  return apiRequest<ResumeSummary[]>("/resumes");
}

export function fetchResume(resumeId: string): Promise<ResumeDetail> {
  return apiRequest<ResumeDetail>(`/resumes/${encodeURIComponent(resumeId)}`);
}

export function downloadUploadedFile(resumeId: string): Promise<DownloadedFile> {
  return apiDownload(`/resumes/${encodeURIComponent(resumeId)}/file`);
}

export function uploadResume(file: File): Promise<ResumeDetail> {
  const body = new FormData();
  body.append("file", file);
  return apiRequest<ResumeDetail>("/resumes", { method: "POST", body });
}

export function importResumeAgain(resumeId: string): Promise<ResumeDetail> {
  return apiRequest<ResumeDetail>(`/resumes/${resumeId}/imports`, { method: "POST" });
}

export function confirmResumeContent(
  resumeId: string,
  content: ResumeContent,
): Promise<ResumeDetail> {
  return apiRequest<ResumeDetail>(`/resumes/${resumeId}/confirmed-content`, {
    method: "PUT",
    body: content,
  });
}

export function deleteResume(resumeId: string): Promise<void> {
  return apiRequest<void>(`/resumes/${resumeId}`, { method: "DELETE" });
}
