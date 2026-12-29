import type { Metadata } from "next";

import { SignUpPage } from "@/features/auth/sign-up-page";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { publicPageMetadata } from "@/shared/lib/page-metadata";

export const metadata: Metadata = publicPageMetadata({
  path: "/cadastro",
  ...(IS_DEMO_MODE
    ? {
        title: "Demonstração",
        description:
          "Entre sem cadastro em uma conta temporária, com currículo e vaga fictícios, e veja uma análise requisito por requisito.",
      }
    : {
        title: "Criar conta",
        description:
          "Crie sua conta no Rumo, envie um currículo em PDF ou DOCX e veja o quanto ele atende à vaga, requisito por requisito.",
      }),
});

export default function Page() {
  return <SignUpPage />;
}
