import { AppShell } from "@/features/app-shell/app-shell";

export default function Layout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
