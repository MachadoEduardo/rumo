import { Briefcase, FileCheck, FileText, LayoutDashboard, type LucideIcon } from "lucide-react";

export const navLinks: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/painel", label: "Painel", icon: LayoutDashboard },
  { href: "/curriculos", label: "Currículos", icon: FileText },
  { href: "/vagas", label: "Vagas", icon: Briefcase },
  { href: "/ats", label: "Currículo ATS", icon: FileCheck },
];

/** -1 when the page belongs to none of the links. */
export function currentLinkIndex(pathname: string): number {
  return navLinks.findIndex(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
}
