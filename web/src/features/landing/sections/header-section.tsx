import Link from "next/link";

import { Logo, LogoMark } from "@/shared/components/brand/logo";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { Button } from "@/shared/ui/button";

import { Container } from "../components/container";
import { HeaderCta } from "../components/header-cta";
import { MobileMenu } from "../components/mobile-menu";
import { SIGN_IN_HREF, sectionLinks } from "../landing-links";

const focusRing = "focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none";

export function HeaderSection() {
  return (
    <header className="group/header sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <a
        href="#conteudo"
        className="sr-only rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>

      <Container className="flex h-16 items-center justify-between gap-2 sm:gap-4 xl:gap-6">
        <Link
          href="/"
          aria-label="Rumo"
          className={`flex h-11 items-center rounded-lg ${focusRing}`}
        >
          {/* On phones the name does not fit next to the button. */}
          <LogoMark className="hidden max-sm:group-has-data-phone-cta/header:block" />
          <Logo className="max-sm:group-has-data-phone-cta/header:hidden" />
        </Link>

        <nav aria-label="Seções" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {sectionLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={`inline-flex h-11 items-center rounded-full px-2 font-medium whitespace-nowrap text-muted-foreground xl:px-4 transition-colors hover:bg-muted hover:text-foreground ${focusRing}`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          {!IS_DEMO_MODE && (
            <Button variant="ghost" asChild className="hidden lg:inline-flex">
              <Link href={SIGN_IN_HREF}>Entrar</Link>
            </Button>
          )}
          <HeaderCta />
          <div className="lg:hidden">
            <MobileMenu />
          </div>
        </div>
      </Container>
    </header>
  );
}
