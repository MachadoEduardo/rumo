import { ResultMockup } from "@/shared/components/diagnosis/result-mockup";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";

/**
 * The content is absolutely positioned so the panel never makes the page taller than the
 * screen: on short screens the card runs past the bottom edge and fades out.
 */
export function BrandPanel() {
  return (
    <aside
      aria-labelledby="brand-panel-title"
      className="relative hidden overflow-hidden bg-linear-to-br from-navy to-navy-gradient-end text-white lg:block"
    >
      <div aria-hidden="true" className="bg-dots-inverse absolute inset-0" />

      <div className="absolute inset-0 px-12 pt-14 mask-[linear-gradient(to_bottom,black_calc(100%-5rem),transparent)] short:pt-10">
        <div className="mx-auto w-full max-w-md">
          <h2
            id="brand-panel-title"
            className="text-3xl leading-10 font-extrabold short:text-2xl short:leading-8"
          >
            Cada requisito da vaga, com a evidência do {IS_DEMO_MODE ? "" : "seu "}currículo
          </h2>
          <p className="mt-4 text-lg leading-7 text-pretty text-white short:hidden">
            {IS_DEMO_MODE
              ? "O diagnóstico mostra o que o currículo de exemplo atende, o que falta e de onde veio cada conclusão."
              : "Envie o currículo e a vaga. O diagnóstico mostra o que você atende, o que falta e de onde veio cada conclusão."}
          </p>

          <ResultMockup showDumo={false} className="mt-10 text-foreground short:mt-6" />
        </div>
      </div>
    </aside>
  );
}
