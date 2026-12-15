import Link from "next/link";

import { AnimatedDumo } from "@/shared/components/brand/animated-dumo";
import { Button } from "@/shared/ui/button";

export function NotFoundPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 px-5 py-12 text-center">
      <AnimatedDumo state="uncertain" className="w-32" />
      <div>
        <h1 className="text-3xl leading-10 font-extrabold">Página não encontrada</h1>
        <p className="mt-2 leading-6 text-muted-foreground">
          O endereço pode estar errado ou a página pode ter sido removida.
        </p>
      </div>
      <Button asChild className="w-full sm:w-auto">
        <Link href="/">Ir para o início</Link>
      </Button>
    </main>
  );
}
