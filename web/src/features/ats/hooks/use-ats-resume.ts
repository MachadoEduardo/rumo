import { useQuery } from "@tanstack/react-query";

import { atsResumeQueryKey, fetchAtsResume } from "../api";

export function useAtsResume(resumeId: string) {
  return useQuery({
    queryKey: atsResumeQueryKey(resumeId),
    queryFn: () => fetchAtsResume(resumeId),
    // The data may have been edited in another tab.
    refetchOnWindowFocus: true,
  });
}
