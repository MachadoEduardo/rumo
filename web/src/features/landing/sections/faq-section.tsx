import { ChevronDown } from "lucide-react";

import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";

import { Container } from "../components/container";

const questions = [
  {
    question: "A nota é a minha chance de contratação?",
    answer:
      "A nota mede quanto do que a vaga pede aparece no seu currículo. Ela não leva em conta os outros candidatos, a entrevista nem os critérios internos da empresa.",
  },
  {
    question: "E se o Rumo ler algo errado no meu currículo?",
    answer: IS_DEMO_MODE
      ? "Depois da leitura, a pessoa confere experiências, formação e competências e corrige o que precisar. Na demonstração, os dados do currículo de exemplo já vêm conferidos e a edição fica fechada."
      : "Depois da leitura, você confere experiências, formação e competências e corrige o que precisar. A análise da vaga usa os dados que você confirmou.",
  },
  {
    question: "Quais arquivos posso enviar?",
    answer: IS_DEMO_MODE
      ? "Nenhum na demonstração: o currículo e a vaga já vêm prontos e são fictícios. O Rumo completo lê PDF ou DOCX de até 5 MB, com no máximo 5 páginas no PDF."
      : "PDF ou DOCX de até 5 MB, com no máximo 5 páginas no PDF. Um currículo escaneado como imagem não funciona, porque o Rumo lê o texto do arquivo.",
  },
  {
    question: IS_DEMO_MODE
      ? "Preciso enviar algum dado meu?"
      : "O que acontece com o meu currículo?",
    answer: IS_DEMO_MODE
      ? "Não. A demonstração não pede cadastro nem currículo. A conta temporária usa dados fictícios, vale por 24 horas e depois é apagada. As respostas da IA foram gravadas antes, então nada é enviado ao modelo durante a visita."
      : "O arquivo fica na sua conta e você pode excluí-lo. Para organizar os dados, o texto é enviado ao Gemini, modelo de IA do Google, em um plano gratuito que permite ao Google usar esse conteúdo em treinamento. Por isso, nesta fase do projeto, use um currículo fictício ou sem dados pessoais.",
  },
];

export function FaqSection() {
  return (
    <section
      id="perguntas"
      aria-labelledby="faq-title"
      className="scroll-mt-16 border-t border-border bg-surface py-16 md:py-24"
    >
      <Container className="grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <h2 id="faq-title" className="text-2xl leading-8 font-extrabold md:text-3xl md:leading-10">
          Perguntas frequentes
        </h2>

        <div className="divide-y divide-border rounded-2xl border border-border bg-card">
          {questions.map(({ question, answer }) => (
            <details
              key={question}
              name="perguntas"
              className="group details-content:grid details-content:grid-rows-[0fr] details-content:opacity-0 details-content:transition-[grid-template-rows,opacity,content-visibility] details-content:transition-discrete details-content:duration-200 details-content:ease-out open:details-content:grid-rows-[1fr] open:details-content:opacity-100 open:details-content:duration-250 motion-reduce:details-content:transition-none"
            >
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-semibold focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                <h3 className="font-sans text-base leading-6 tracking-normal">{question}</h3>
                <ChevronDown
                  aria-hidden="true"
                  className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-open:rotate-180 group-open:duration-250"
                />
              </summary>
              <div className="min-h-0 overflow-hidden">
                <p className="max-w-prose px-5 pb-5 leading-6 text-pretty text-muted-foreground">
                  {answer}
                </p>
              </div>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}
