import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { JobsPrototype } from "@/features/matching/prototype/jobs-prototype";

export const metadata: Metadata = { title: "Protótipo: vagas | Rumo" };

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <JobsPrototype />;
}
