import type { Metadata } from "next";

import { NotFoundPage } from "@/features/not-found/not-found-page";

export const metadata: Metadata = { title: "Página não encontrada | Rumo" };

export default function NotFound() {
  return <NotFoundPage />;
}
