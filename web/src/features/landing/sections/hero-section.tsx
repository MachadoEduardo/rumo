import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/shared/ui/button";

import { Container } from "../components/container";
import { ResultMockup } from "@/shared/components/diagnosis/result-mockup";
import { SIGN_UP_HREF } from "../landing-links";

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
            Envie seu currículo e cole a descrição da vaga. Para cada requisito, o Rumo mostra o
            trecho do currículo que comprova ou avisa o que está faltando.
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button size="lg" asChild>
              <Link href={SIGN_UP_HREF}>
                Analisar meu currículo
                <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href="#como-funciona">Ver como funciona</a>
            </Button>
          </div>
        </div>

        <ResultMockup className="mt-12 lg:mt-0" />
      </Container>
    </section>
  );
}
