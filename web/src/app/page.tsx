import { ArrowRight } from "lucide-react";

import { Button } from "@/shared/ui/button";

export default function HomePage() {
  return (
    <main className="bg-dots flex flex-1 items-center justify-center px-6 py-24">
      <div className="flex max-w-2xl flex-col items-center gap-6 text-center">
        <h1 className="text-4xl font-extrabold md:text-5xl">Do currículo à evolução profissional.</h1>
        <p className="text-lg text-muted-foreground">
          A landing page do Rumo está sendo construída. Esta página confirma o tema, as fontes e
          os componentes base.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button>
            Analisar meu currículo
            <ArrowRight />
          </Button>
          <Button variant="outline">Entrar</Button>
        </div>
      </div>
    </main>
  );
}
