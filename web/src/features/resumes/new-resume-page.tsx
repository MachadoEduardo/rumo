"use client";

import { usePathname, useRouter } from "next/navigation";

import { useUploadResume } from "./hooks/use-resumes";
import { withReturnPath } from "./return-path";
import { rememberSentResume } from "./sent-resume";
import { UploadPage } from "./upload-page";

export function NewResumePage({ returnPath }: { returnPath: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const uploading = useUploadResume();

  async function upload(file: File) {
    const resume = await uploading.mutateAsync(file);
    // Whoever left during the upload finds the resume in the list.
    if (window.location.pathname !== pathname) return;
    rememberSentResume(resume.id);
    // Going back from the resume should not land on an upload that is already done.
    router.replace(withReturnPath(`/curriculos/${resume.id}`, returnPath));
  }

  return (
    <UploadPage
      upload={upload}
      back={
        returnPath
          ? { href: returnPath, label: "Voltar" }
          : { href: "/curriculos", label: "Meus currículos" }
      }
    />
  );
}
