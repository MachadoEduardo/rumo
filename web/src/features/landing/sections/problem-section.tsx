import { Container } from "../components/container";

const problems = [
  {
    title: "O que destacar",
    description:
      "As experiências que a vaga pede estão no seu currículo, mas ficam escondidas entre outras informações.",
  },
  {
    title: "Quanto você atende à vaga",
    description:
      "A descrição lista muitos requisitos, e não fica claro quais você já cumpre e quais faltam.",
  },
  {
    title: "O que desenvolver",
    description:
      "Sem saber o que falta, fica difícil escolher qual curso ou projeto merece o seu tempo.",
  },
] as const;

export function ProblemSection() {
  return (
    <section aria-labelledby="problem-title" className="py-16 md:py-24">
      <Container>
        <div className="bg-dots-inverse rounded-3xl bg-navy px-6 py-12 text-white md:px-14 md:py-16">
          <h2
            id="problem-title"
            className="max-w-2xl text-3xl leading-10 font-extrabold md:text-4xl md:leading-12"
          >
            Quando o currículo não passa, ninguém explica o motivo
          </h2>

          <ol className="mt-10 grid gap-8 md:mt-14 md:grid-cols-3 md:gap-10">
            {problems.map((problem, index) => (
              <li key={problem.title} className="border-t border-white/15 pt-6">
                <span
                  aria-hidden="true"
                  className="font-heading text-4xl font-extrabold text-brand-200"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 text-xl leading-7 font-bold">{problem.title}</h3>
                <p className="mt-2 leading-6 text-brand-200">{problem.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}
