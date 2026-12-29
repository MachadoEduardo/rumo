import { GuidedEmptyState } from "@/shared/components/guided-empty-state/guided-empty-state";
import { DEFAULT_SIGNED_IN_PATH } from "@/shared/lib/safe-next-path";

/** Takes the place of a page the demo keeps closed, reached by typing its address. */
export function DemoClosed({ title, description }: { title: string; description: string }) {
  return (
    <>
      <h1 className="sr-only">Fechado na demonstração</h1>
      <GuidedEmptyState
        title={title}
        description={description}
        action={{ label: "Ir para o painel", href: DEFAULT_SIGNED_IN_PATH }}
      />
    </>
  );
}
