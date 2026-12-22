import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { isSessionExpired } from "@/shared/lib/api-client";

import { type AtsFileFormat, downloadAtsFile } from "../api";
import { saveFile } from "../save-file";

export function useDownloadAtsFile(resumeId: string, format: AtsFileFormat) {
  const queryClient = useQueryClient();
  const mutationKey = ["download-ats-file", resumeId, format];
  const downloading = useMutation({
    mutationKey,
    mutationFn: () => downloadAtsFile(resumeId, format),
    // By default, being offline would pause the download in silence instead of failing.
    networkMode: "always",
    // Here and not in the button, because the person may leave before the file arrives.
    onSuccess: (file) => {
      saveFile(file);
      toast.success("Arquivo baixado.");
    },
    onError: (error) => {
      if (!isSessionExpired(error)) toast.error(error.message);
    },
  });

  function download() {
    // `isPending` only changes on the next render, too late for a double click.
    if (queryClient.isMutating({ mutationKey }) === 0) downloading.mutate();
  }

  return { download, isDownloading: downloading.isPending };
}
