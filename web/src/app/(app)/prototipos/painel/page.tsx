import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DashboardPrototype } from "@/features/matching/prototype/dashboard-prototype";

export const metadata: Metadata = { title: "Protótipo: painel | Rumo" };

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DashboardPrototype />;
}
