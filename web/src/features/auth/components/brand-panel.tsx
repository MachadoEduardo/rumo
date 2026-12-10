import { ResultMockup } from "@/shared/components/diagnosis/result-mockup";

export function BrandPanel() {
  return (
    <aside
      aria-labelledby="brand-panel-title"
      className="relative hidden overflow-hidden bg-linear-to-br from-navy to-navy-gradient-end px-12 py-16 text-white lg:flex lg:flex-col lg:justify-center"
    >
      <div aria-hidden="true" className="bg-dots-inverse absolute inset-0" />

      <div className="relative mx-auto w-full max-w-md">
        <h2 id="brand-panel-title" className="text-3xl leading-10 font-extrabold">
          Cada requisito da vaga, com a evidência do seu currículo
        </h2>
        <p className="mt-4 text-lg leading-7 text-pretty text-white">
          Envie o currículo e a vaga. O diagnóstico mostra o que você atende, o que falta e de
          onde veio cada conclusão.
        </p>

        <ResultMockup showDumo={false} className="mt-12 text-foreground" />
      </div>
    </aside>
  );
}
