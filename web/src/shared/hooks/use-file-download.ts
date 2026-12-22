import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { type DownloadedFile, isSessionExpired } from "@/shared/lib/api-client";
import { saveFile } from "@/shared/lib/save-file";

/** `mutationKey` identifies the file, so a second click on it while it downloads is ignored. */
export function useFileDownload(mutationKey: string[], fetchFile: () => Promise<DownloadedFile>) {
  const queryClient = useQueryClient();
  const downloading = useMutation({
    mutationKey,
    mutationFn: fetchFile,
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

  // Not `downloading.isPending`, which forgets the download when the person leaves and comes back.
  const isDownloading = useIsMutating({ mutationKey }) > 0;

  function download() {
    // `isDownloading` only changes on the next render, too late for a double click.
    if (queryClient.isMutating({ mutationKey }) === 0) downloading.mutate();
  }

  return { download, isDownloading };
}
