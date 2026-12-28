import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { isApiError } from "@/shared/lib/api-client";

import {
  confirmResumeContent,
  deleteResume,
  fetchResume,
  fetchResumes,
  importResumeAgain,
  type ResumeDetail,
  resumeListQueryKey,
  resumeQueryKey,
  resumesQueryKey,
  uploadResume,
} from "../api";
import type { ResumeContent } from "../resume-content";
import { forgetReview } from "../review/kept-reviews";

const IMPORTING_REFRESH_MS = 3000;

export function useResumes() {
  return useQuery({
    queryKey: resumeListQueryKey,
    queryFn: fetchResumes,
    refetchInterval: ({ state }) =>
      state.data?.some(({ status }) => status === "importing") ? IMPORTING_REFRESH_MS : false,
  });
}

export function useResume(resumeId: string) {
  return useQuery({
    queryKey: resumeQueryKey(resumeId),
    queryFn: () => fetchResume(resumeId),
    // The import is followed by its execution; a refetch here would change screens by surprise.
    refetchOnReconnect: false,
  });
}

function useKeepResume() {
  const queryClient = useQueryClient();

  return (resume: ResumeDetail) => {
    queryClient.setQueryData(resumeQueryKey(resume.id), resume);
    void queryClient.invalidateQueries({ queryKey: resumeListQueryKey });
  };
}

export function useUploadResume() {
  return useMutation({ mutationFn: uploadResume, onSuccess: useKeepResume() });
}

export function useImportResumeAgain(resumeId: string) {
  return useMutation({
    mutationFn: () => importResumeAgain(resumeId),
    onSuccess: useKeepResume(),
  });
}

export function useConfirmResume(resumeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (content: ResumeContent) => confirmResumeContent(resumeId, content),
    // Here and not in the page, because the person may leave before the answer arrives.
    onSuccess: (resume) => {
      forgetReview(resumeId);
      queryClient.setQueryData(resumeQueryKey(resumeId), resume);
      // Every page made from this data, because one of them may already be open.
      void queryClient.invalidateQueries({ queryKey: resumesQueryKey });
    },
  });
}

export function useDeleteResume() {
  const queryClient = useQueryClient();

  return useMutation({
    // Already deleted in another tab: the person got what they asked for.
    mutationFn: (resumeId: string) =>
      deleteResume(resumeId).catch((error: unknown) => {
        if (!isApiError(error, "resume_not_found")) throw error;
      }),
    onSuccess: (_, resumeId) => {
      forgetReview(resumeId);
      queryClient.removeQueries({ queryKey: resumeQueryKey(resumeId) });
      return queryClient.invalidateQueries({ queryKey: resumesQueryKey });
    },
  });
}
