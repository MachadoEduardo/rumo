import { resumesQueryKey } from "@/features/resumes/api";
import type { AtsEntry, AtsResume, FormattingReport } from "@/shared/api";
import { apiDownload, apiRequest, type DownloadedFile } from "@/shared/lib/api-client";

export const ATS_PATH = "/ats";

export type AtsFileFormat = "docx" | "pdf";

/** What some screening systems read out of order in the uploaded file. */
export type FormattingIssue = FormattingReport["issues"][number];

export type ContactField = AtsResume["missing_contact"][number];

export type { AtsEntry, AtsResume };

export function atsResumeQueryKey(resumeId: string) {
  return [...resumesQueryKey, "ats", resumeId] as const;
}

export function fetchAtsResume(resumeId: string): Promise<AtsResume> {
  return apiRequest<AtsResume>(`/resumes/${encodeURIComponent(resumeId)}/ats`);
}

export function formattingIssuesQueryKey(resumeId: string) {
  return [...resumesQueryKey, "formatting", resumeId] as const;
}

export async function fetchFormattingIssues(resumeId: string): Promise<FormattingIssue[]> {
  const path = `/resumes/${encodeURIComponent(resumeId)}/formatting`;
  const report = await apiRequest<FormattingReport>(path);
  return report.issues;
}

export function downloadAtsFile(resumeId: string, format: AtsFileFormat): Promise<DownloadedFile> {
  return apiDownload(`/resumes/${encodeURIComponent(resumeId)}/ats/file?format=${format}`);
}
