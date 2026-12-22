import { resumesQueryKey } from "@/features/resumes/api";
import { apiDownload, apiRequest, type DownloadedFile } from "@/shared/lib/api-client";

export const ATS_PATH = "/ats";

export type AtsFileFormat = "docx" | "pdf";

/** What some screening systems read out of order in the uploaded file. */
export type FormattingIssue = "tables" | "columns" | "text_boxes";

export type ContactField = "name" | "phone" | "email";

/** Always drawn in the same order: title with period, subtitle, bullets and paragraphs. */
export type AtsEntry = {
  title: string | null;
  subtitle: string | null;
  period: string | null;
  bullets: string[];
  paragraphs: string[];
};

export type AtsSection = { title: string; entries: AtsEntry[] };

export type AtsResume = {
  name: string | null;
  contact: string[];
  sections: AtsSection[];
  missing_contact: ContactField[];
};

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
  const report = await apiRequest<{ issues: FormattingIssue[] }>(path);
  return report.issues;
}

export function downloadAtsFile(resumeId: string, format: AtsFileFormat): Promise<DownloadedFile> {
  return apiDownload(`/resumes/${encodeURIComponent(resumeId)}/ats/file?format=${format}`);
}
