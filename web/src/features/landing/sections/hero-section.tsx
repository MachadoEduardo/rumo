import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { Button } from "@/shared/ui/button";

import { Container } from "../components/container";
import { ProofCard } from "../components/hero/proof-card";
import { SIGN_UP_HREF, SIGN_UP_LABEL } from "../landing-links";

export function HeroSection() {
  return (
    <section aria-labelledby="hero-title" className="bg-dots overflow-hidden">
      <Container className="grid items-center gap-12 pt-12 pb-16 md:pt-20 md:pb-24 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div className="flex flex-col items-start gap-6">
          <h1
            id="hero-title"
            className="text-4xl leading-11 font-extrabold md:text-5xl md:leading-14"
          >
            Veja o quanto seu currículo atende à vaga, requisito por requisito
          </h1>
          <p className="max-w-xl text-lg leading-7 text-muted-foreground">
            {IS_DEMO_MODE
              ? "Abra a demonstração sem cadastro, com currículo e vaga fictícios. "
              : "Envie seu currículo e cole a descrição da vaga. "}
            Para cada requisito, o Rumo mostra o trecho do currículo que comprova ou avisa o que
            está faltando.
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button size="lg" asChild>
              <Link href={SIGN_UP_HREF} data-hero-cta>
                {SIGN_UP_LABEL}
                <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="hidden sm:inline-flex">
              <a href="#demonstracao">Ver um exemplo</a>
            </Button>
          </div>
        </div>

        <ProofCard />
      </Container>
    </section>
  );
}
