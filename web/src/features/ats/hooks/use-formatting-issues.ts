import { useQuery } from "@tanstack/react-query";

import { fetchFormattingIssues, formattingIssuesQueryKey } from "../api";

export function useFormattingIssues(resumeId: string) {
  return useQuery({
    queryKey: formattingIssuesQueryKey(resumeId),
    queryFn: () => fetchFormattingIssues(resumeId),
    // The uploaded file never changes.
    staleTime: Infinity,
  });
}
