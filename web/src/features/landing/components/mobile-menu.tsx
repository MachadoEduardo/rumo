import { Menu } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/shared/components/brand/logo";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { Button } from "@/shared/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/shared/ui/sheet";

import { SIGN_IN_HREF, SIGN_UP_HREF, SIGN_UP_LABEL, sectionLinks } from "../landing-links";

export function MobileMenu() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Abrir menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full max-w-xs gap-8 p-5">
        <div className="flex h-11 items-center">
          <Logo />
        </div>
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">Seções da página e acesso à conta</SheetDescription>

        <nav aria-label="Seções">
          <ul className="flex flex-col gap-1">
            {sectionLinks.map((link) => (
              <li key={link.href}>
                <SheetClose asChild>
                  <a
                    href={link.href}
                    className="flex h-12 items-center rounded-xl px-3 text-lg font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
                  >
                    {link.label}
                  </a>
                </SheetClose>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto flex flex-col gap-3">
          {!IS_DEMO_MODE && (
            <Button variant="outline" asChild>
              <Link href={SIGN_IN_HREF}>Entrar</Link>
            </Button>
          )}
          <Button asChild>
            <Link href={SIGN_UP_HREF}>{SIGN_UP_LABEL}</Link>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
