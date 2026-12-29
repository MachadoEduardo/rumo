import type { Metadata } from "next";

import { AppShell } from "@/features/app-shell/app-shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function Layout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
