import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/shared/ui/button";

import { Container } from "../components/container";
import { FlightTrail } from "../components/final-cta/flight-trail";
import { SIGN_UP_HREF } from "../landing-links";

export function FinalCtaSection() {
  return (
    <section aria-labelledby="final-cta-title" className="pb-16 md:pb-24">
      <Container>
        <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-navy to-navy-gradient-end px-6 py-14 text-white md:px-14 md:py-20">
          <div aria-hidden="true" className="bg-dots-inverse absolute inset-0" />
          <FlightTrail />

          <div className="relative max-w-xl">
            <h2
              id="final-cta-title"
              className="text-3xl leading-10 font-extrabold md:text-4xl md:leading-12"
            >
              Saiba onde seu currículo está antes de se candidatar
            </h2>
            <p className="mt-4 text-lg leading-7 text-pretty text-white">
              Envie o currículo, cole a vaga e veja cada requisito com a sua evidência.
            </p>
            <Button size="lg" variant="inverse" asChild className="mt-8 w-full sm:w-auto">
              <Link href={SIGN_UP_HREF}>
                Analisar meu currículo
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
