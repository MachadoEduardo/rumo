import type { Metadata } from "next";

import { SignUpPage } from "@/features/auth/sign-up-page";
import { publicPageMetadata } from "@/shared/lib/page-metadata";

export const metadata: Metadata = publicPageMetadata({
  path: "/cadastro",
  title: "Criar conta",
  description:
    "Crie sua conta no Rumo, envie um currículo em PDF ou DOCX e veja o quanto ele atende à vaga, requisito por requisito.",
});

export default function Page() {
  return <SignUpPage />;
}
