import { CodeXml } from "lucide-react";

import { Logo } from "@/shared/components/brand/logo";

import { Container } from "../components/container";
import { REPOSITORY_HREF, sectionLinks } from "../landing-links";

const linkClass =
  "inline-flex min-h-11 items-center gap-2 rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none";

const technologies = "Next.js, FastAPI, PostgreSQL, Redis e SeaweedFS";

export function FooterSection() {
  return (
    <footer className="border-t border-border bg-surface">
      <Container className="grid gap-10 py-12 md:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 leading-6 text-muted-foreground">
            Projeto de portfólio sobre análise de currículos com agentes de IA. Os exemplos desta
            página usam dados fictícios.
          </p>
        </div>

        <nav aria-label="Seções do rodapé">
          <p className="font-semibold">Página</p>
          <ul className="mt-2">
            {sectionLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href} className={linkClass}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="font-semibold">Projeto</p>
          <ul className="mt-2">
            <li>
              <a href={REPOSITORY_HREF} target="_blank" rel="noreferrer" className={linkClass}>
                <CodeXml className="size-5" strokeWidth={1.75} aria-hidden="true" />
                Código no GitHub
                <span className="sr-only">(abre em nova aba)</span>
              </a>
            </li>
          </ul>
          <p className="mt-3 text-sm leading-5 text-muted-foreground">Feito com {technologies}.</p>
        </div>
      </Container>

      <div className="border-t border-border">
        <Container className="flex flex-col gap-1 py-6 text-sm text-muted-foreground sm:flex-row sm:justify-between">
          <p>Do currículo à evolução profissional.</p>
          <p>Rumo, 2026</p>
        </Container>
      </div>
    </footer>
  );
}
