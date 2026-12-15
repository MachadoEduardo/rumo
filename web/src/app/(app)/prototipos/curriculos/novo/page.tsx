import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { UploadPrototype } from "@/features/resumes/prototype/upload-prototype";

export const metadata: Metadata = { title: "Protótipo: envio do currículo | Rumo" };

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <UploadPrototype />;
}
