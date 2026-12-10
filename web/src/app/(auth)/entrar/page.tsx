import type { Metadata } from "next";

import { SignInPage } from "@/features/auth/sign-in-page";

export const metadata: Metadata = { title: "Entrar | Rumo" };

export default function Page() {
  return <SignInPage />;
}
