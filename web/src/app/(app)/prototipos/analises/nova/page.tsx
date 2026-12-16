import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { NewMatchPrototype } from "@/features/matching/prototype/new-match-prototype";

export const metadata: Metadata = { title: "Protótipo: nova análise | Rumo" };

type SearchParams = PageProps<"/prototipos/analises/nova">["searchParams"];

async function Prototype({ searchParams }: { searchParams: SearchParams }) {
  return <NewMatchPrototype fromJob={"vaga" in (await searchParams)} />;
}

export default function Page({ searchParams }: PageProps<"/prototipos/analises/nova">) {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <Prototype searchParams={searchParams} />
    </Suspense>
  );
}
