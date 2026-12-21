import { CodeXml } from "lucide-react";

import { Container } from "../components/container";
import { REPOSITORY_HREF, sectionLinks } from "../landing-links";

const linkClass =
  "inline-flex min-h-11 items-center gap-2 rounded-md text-brand-200 transition-colors hover:text-white focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none";

const technologies = "Next.js, FastAPI, PostgreSQL, Redis e SeaweedFS";

export function FooterSection() {
  return (
    <footer className="overflow-hidden bg-navy text-white">
      <Container className="grid gap-10 border-t border-white/15 py-12 md:grid-cols-[2fr_1fr_1fr]">
        <p className="max-w-sm leading-6 text-brand-200">
          Projeto de portfólio sobre análise de currículos com agentes de IA. Os exemplos desta
          página usam dados fictícios.
        </p>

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
          <p className="mt-3 text-sm leading-5 text-brand-200">Feito com {technologies}.</p>
        </div>
      </Container>

      <Container className="flex flex-col gap-1 text-sm text-brand-200 sm:flex-row sm:justify-between">
        <p>Do currículo à evolução profissional.</p>
        <p>Rumo, 2026</p>
      </Container>

      <p
        aria-hidden="true"
        className="mt-6 text-center font-heading text-[min(34vw,18rem)] leading-none font-extrabold tracking-tight text-white/10 select-none"
      >
        Rumo
      </p>
    </footer>
  );
}
