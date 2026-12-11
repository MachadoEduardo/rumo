import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DemonstrationPage } from "@/features/executions/demonstration-page";

export const metadata: Metadata = { title: "Demonstração da fila | Rumo" };

export default function Page() {
  // The API refuses the demo route in production too; this keeps the page from showing there.
  if (process.env.NODE_ENV === "production") notFound();
  return <DemonstrationPage />;
}
