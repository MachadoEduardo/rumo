"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";

import { WakeServer } from "@/shared/components/wake-server";

import { useStartDemo } from "../hooks/use-session-actions";
import { AuthCard } from "./auth-card";
import { dumoStateFor } from "./auth-form-status";
import { FormAlert } from "./form-alert";
import { SubmitButton } from "./submit-button";

const SLOW_START_MS = 5000;

const facts = [
  "Você entra sem cadastro, em uma conta temporária.",
  "O currículo e a vaga são fictícios.",
  "A conta vale por 24 horas e depois é apagada.",
  "Na demonstração, não dá para enviar o seu próprio currículo.",
];

function useIsSlow(isWaiting: boolean): boolean {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!isWaiting) return;
    const timer = setTimeout(() => setIsSlow(true), SLOW_START_MS);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [isWaiting]);

  return isSlow;
}

export function DemoEntryCard() {
  const startDemo = useStartDemo();
  const isOpening = startDemo.isPending || startDemo.isSuccess;
  const isSlow = useIsSlow(startDemo.isPending);
  // The second click of a double click arrives before the button shows that it is waiting.
  const isSending = useRef(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (isSending.current) return;
    isSending.current = true;
    startDemo.mutate(undefined, { onError: () => (isSending.current = false) });
  }

  return (
    <AuthCard
      title="Demonstração do Rumo"
      description="Veja uma análise passar pelas etapas e confira o resultado."
      dumoState={dumoStateFor(startDemo, "demo_full")}
    >
      <WakeServer />
      <form onSubmit={submit} className="flex flex-col gap-4">
        <ul className="list-disc space-y-2 pl-5 leading-6 text-pretty marker:text-brand-500">
          {facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>

        {startDemo.error && <FormAlert>{startDemo.error.message}</FormAlert>}

        <SubmitButton isPending={isOpening} pendingLabel="Abrindo a demonstração...">
          Abrir demonstração
        </SubmitButton>

        {/* Always there, so screen readers announce the text when it arrives. */}
        <p aria-live="polite" className="text-sm leading-5 text-pretty text-muted-foreground">
          {isSlow &&
            "O servidor gratuito estava parado e está ligando. Isso pode levar cerca de um minuto."}
        </p>
      </form>
    </AuthCard>
  );
}
