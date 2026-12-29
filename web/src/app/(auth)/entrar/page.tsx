import type { Metadata } from "next";

import { demoPageText } from "@/features/auth/demo-page-text";
import { SignInPage } from "@/features/auth/sign-in-page";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { publicPageMetadata } from "@/shared/lib/page-metadata";

export const metadata: Metadata = publicPageMetadata({
  path: "/entrar",
  ...(IS_DEMO_MODE
    ? demoPageText
    : {
        title: "Entrar",
        description:
          "Entre na sua conta do Rumo para ver seus currículos, as vagas que você cadastrou e o resultado de cada análise.",
      }),
});

export default function Page() {
  return <SignInPage />;
}
