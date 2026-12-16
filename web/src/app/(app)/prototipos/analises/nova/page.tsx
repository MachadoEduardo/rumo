import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NewMatchPrototype } from "@/features/matching/prototype/new-match-prototype";

export const metadata: Metadata = { title: "Protótipo: nova análise | Rumo" };

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <NewMatchPrototype />;
}
