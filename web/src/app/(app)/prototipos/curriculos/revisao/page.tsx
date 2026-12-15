import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ReviewPrototype } from "@/features/resumes/prototype/review-prototype";

export const metadata: Metadata = { title: "Protótipo: revisão do currículo | Rumo" };

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <ReviewPrototype />;
}
