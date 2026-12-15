import { Container } from "../components/container";

const problems = [
  {
    title: "O que destacar",
    description: "O que a vaga pede está no currículo, perdido entre outras informações.",
  },
  {
    title: "Quanto você atende à vaga",
    description: "A lista de requisitos é longa, e não fica claro quais você já cumpre.",
  },
  {
    title: "O que desenvolver",
    description: "Sem saber o que falta, fica difícil escolher um curso ou projeto.",
  },
] as const;

export function ProblemSection() {
  return (
    <section aria-labelledby="problem-title" className="py-16 md:py-24">
      <Container>
        <div className="bg-dots-inverse rounded-3xl bg-navy px-6 py-10 text-white md:px-14 md:py-12">
          <h2
            id="problem-title"
            className="max-w-2xl text-3xl leading-10 font-extrabold md:text-4xl md:leading-12"
          >
            Quando o currículo não passa, ninguém explica o motivo
          </h2>

          <ul className="mt-8 grid gap-6 md:grid-cols-3 md:gap-10">
            {problems.map((problem) => (
              <li key={problem.title} className="border-t border-white/15 pt-5">
                <h3 className="text-xl leading-7 font-bold">{problem.title}</h3>
                <p className="mt-1 leading-6 text-pretty text-brand-200">{problem.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
