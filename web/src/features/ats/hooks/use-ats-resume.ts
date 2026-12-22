import { useQuery } from "@tanstack/react-query";

import { atsResumeQueryKey, fetchAtsResume } from "../api";

export function useAtsResume(resumeId: string) {
  return useQuery({
    queryKey: atsResumeQueryKey(resumeId),
    queryFn: () => fetchAtsResume(resumeId),
    // Editing the data happens on another page, so a kept copy would come back out of date.
    gcTime: 0,
    // The data may have been edited in another tab.
    refetchOnWindowFocus: true,
  });
}
