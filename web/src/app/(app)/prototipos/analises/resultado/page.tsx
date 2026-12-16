import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ResultPrototype } from "@/features/matching/prototype/result-prototype";

export const metadata: Metadata = { title: "Protótipo: resultado da análise | Rumo" };

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <ResultPrototype />;
}
