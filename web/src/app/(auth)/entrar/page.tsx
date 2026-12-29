import type { Metadata } from "next";

import { SignInPage } from "@/features/auth/sign-in-page";
import { publicPageMetadata } from "@/shared/lib/page-metadata";

export const metadata: Metadata = publicPageMetadata({
  path: "/entrar",
  title: "Entrar",
  description:
    "Entre na sua conta do Rumo para ver seus currículos, as vagas que você cadastrou e o resultado de cada análise.",
});

export default function Page() {
  return <SignInPage />;
}
