import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";

import { Container } from "../components/container";
import { AnalysisRoute } from "../components/how-it-works/analysis-route";
import { DiagnosisIllustration } from "../components/how-it-works/diagnosis-illustration";
import { JobDescriptionIllustration } from "../components/how-it-works/job-description-illustration";
import { ResumeReviewIllustration } from "../components/how-it-works/resume-review-illustration";
import { ResumeUploadIllustration } from "../components/how-it-works/resume-upload-illustration";

const steps = [
  {
    title: "Envie seu currículo",
    description:
      "Arquivo em PDF ou DOCX. O Rumo lê suas experiências e lista as competências que encontrar.",
    Illustration: ResumeUploadIllustration,
  },
  {
    title: "Confira o que foi lido",
    description:
      "Você revisa os dados e corrige o que estiver errado. A análise usa a versão que você confirmar.",
    Illustration: ResumeReviewIllustration,
  },
  {
    title: "Cole a descrição da vaga",
    description: "O Rumo separa os requisitos da vaga em obrigatórios e diferenciais.",
    Illustration: JobDescriptionIllustration,
  },
  {
    title: "Veja o diagnóstico",
    description:
      "Cada requisito vem com a classificação e o trecho do currículo que a justifica. A nota é calculada a partir dessas classificações.",
    Illustration: DiagnosisIllustration,
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="como-funciona"
      aria-labelledby="how-it-works-title"
      className="scroll-mt-16 pt-4 md:pt-8"
    >
      <Container>
        <h2
          id="how-it-works-title"
          className="max-w-2xl text-3xl leading-10 font-extrabold md:text-4xl md:leading-12"
        >
          Do currículo ao diagnóstico em quatro passos
        </h2>
        {IS_DEMO_MODE && (
          <p className="mt-3 max-w-2xl leading-6 text-muted-foreground">
            Os passos descrevem o Rumo completo. Na demonstração, o currículo já vem conferido e a
            vaga já vem colada.
          </p>
        )}

        <ol className="mt-6 grid grid-cols-1 md:mt-14 md:grid-cols-2 md:gap-6">
          {steps.map(({ title, description, Illustration }, index) => (
            <li
              key={title}
              className="flex flex-col gap-5 border-t border-border py-4 md:rounded-2xl md:border md:bg-card md:p-5"
            >
              <div className="hidden md:block">
                <Illustration />
              </div>
              <div className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent font-heading font-bold text-accent-foreground"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-xl leading-7 font-bold">{title}</h3>
                  <p className="mt-1 leading-6 text-muted-foreground">{description}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <AnalysisRoute />
      </Container>
    </section>
  );
}
