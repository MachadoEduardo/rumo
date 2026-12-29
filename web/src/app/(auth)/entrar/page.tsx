import type { Metadata } from "next";

import { SignInPage } from "@/features/auth/sign-in-page";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { publicPageMetadata } from "@/shared/lib/page-metadata";

export const metadata: Metadata = publicPageMetadata({
  path: "/entrar",
  ...(IS_DEMO_MODE
    ? {
        title: "Demonstração",
        description:
          "Entre sem cadastro em uma conta temporária, com currículo e vaga fictícios, e veja uma análise requisito por requisito.",
      }
    : {
        title: "Entrar",
        description:
          "Entre na sua conta do Rumo para ver seus currículos, as vagas que você cadastrou e o resultado de cada análise.",
      }),
});

export default function Page() {
  return <SignInPage />;
}
