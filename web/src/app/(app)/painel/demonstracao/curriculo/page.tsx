import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ImportDemonstrationPage } from "@/features/resumes/import-demonstration-page";

export const metadata: Metadata = { title: "Demonstração da leitura do currículo | Rumo" };

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <ImportDemonstrationPage />;
}
