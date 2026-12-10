import { Container } from "../components/container";
import { JobSwitcher } from "../components/demonstration/job-switcher";

export function DemonstrationSection() {
  return (
    <section
      id="demonstracao"
      aria-labelledby="demonstration-title"
      className="bg-dots scroll-mt-16 overflow-hidden border-y border-border bg-surface py-16 md:py-24"
    >
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <h2
            id="demonstration-title"
            className="text-3xl leading-10 font-extrabold md:text-4xl md:leading-12"
          >
            Cada conclusão mostra de onde veio
          </h2>
          <p className="mt-4 text-lg leading-7 text-muted-foreground">
            O mesmo currículo avaliado para duas vagas. Os números no currículo ligam cada trecho à
            conclusão que ele sustenta.
          </p>
        </div>

        <div className="mt-10 md:mt-12">
          <JobSwitcher />
        </div>
      </Container>
    </section>
  );
}
