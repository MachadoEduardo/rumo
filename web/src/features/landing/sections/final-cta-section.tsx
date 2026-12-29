import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { Button } from "@/shared/ui/button";

import { Container } from "../components/container";
import { FlightTrail } from "../components/final-cta/flight-trail";
import { SIGN_UP_HREF, SIGN_UP_LABEL } from "../landing-links";

export function FinalCtaSection() {
  return (
    <section
      aria-labelledby="final-cta-title"
      className="relative overflow-hidden bg-linear-to-b from-navy-gradient-end to-navy py-16 text-white md:py-24"
    >
      <div aria-hidden="true" className="bg-dots-inverse absolute inset-0" />
      <Container>
        <div className="relative">
          <FlightTrail />

          <div className="relative max-w-xl py-4">
            <h2
              id="final-cta-title"
              className="text-3xl leading-10 font-extrabold md:text-4xl md:leading-12"
            >
              {IS_DEMO_MODE
                ? "Veja uma análise do começo ao fim"
                : "Saiba onde seu currículo está antes de se candidatar"}
            </h2>
            <p className="mt-4 text-lg leading-7 text-pretty text-white">
              {IS_DEMO_MODE
                ? "Abra a demonstração e veja cada requisito de uma vaga de exemplo com a sua evidência."
                : "Envie o currículo, cole a vaga e veja cada requisito com a sua evidência."}
            </p>
            <Button size="lg" variant="inverse" asChild className="mt-8 w-full sm:w-auto">
              <Link href={SIGN_UP_HREF} data-final-cta>
                {SIGN_UP_LABEL}
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
