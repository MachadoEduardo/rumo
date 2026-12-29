import { Upload } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import type { ResumeOption } from "@/features/resumes/resume-choice";
import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { formatDay } from "@/shared/lib/format-day";
import { Button } from "@/shared/ui/button";

const VISIBLE_COUNT = 3;

type ResumePickerProps = {
  resumes: ResumeOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  unconfirmedCount: number;
  resumesHref: string;
  onSendAnother: () => void;
};

export function ResumePicker({
  resumes,
  selectedId,
  onSelect,
  unconfirmedCount,
  resumesHref,
  onSendAnother,
}: ResumePickerProps) {
  const [showsAll, setShowsAll] = useState(resumes.length <= VISIBLE_COUNT);
  const visible = showsAll ? resumes : resumes.slice(0, VISIBLE_COUNT);

  return (
    <fieldset>
      <legend className="font-heading text-xl leading-7 font-bold tracking-tight">Currículo</legend>
      <div className="mt-3 grid gap-2">
        {visible.map(({ id, title, confirmed_at }) => (
          <label
            key={id}
            className="flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border border-input bg-card px-4 py-3 transition-colors hover:bg-brand-50/60 has-checked:border-primary has-checked:bg-brand-50 has-focus-visible:ring-3 has-focus-visible:ring-ring/40"
          >
            <input
              type="radio"
              name="resume"
              value={id}
              checked={id === selectedId}
              onChange={() => onSelect(id)}
              className="size-5 shrink-0 accent-primary outline-none"
            />
            <span className="min-w-0">
              <span className="line-clamp-2 leading-6 font-semibold [overflow-wrap:anywhere]">
                {title}
              </span>
              <span className="block text-sm leading-5 text-muted-foreground">
                Confirmado em {formatDay(confirmed_at)}
              </span>
            </span>
          </label>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-x-2">
        {!showsAll && (
          <Button type="button" variant="ghost" onClick={() => setShowsAll(true)} className="px-4">
            Mostrar mais {resumes.length - VISIBLE_COUNT}
          </Button>
        )}
        {!IS_DEMO_MODE && (
          <Button
            type="button"
            variant="ghost"
            onClick={onSendAnother}
            className="px-4 text-brand-700"
          >
            <Upload aria-hidden="true" />
            Enviar outro currículo
          </Button>
        )}
      </div>

      {unconfirmedCount > 0 && (
        <div className="flex flex-wrap items-center gap-x-2 px-4 text-sm leading-5 text-muted-foreground">
          <p>
            {unconfirmedCount === 1
              ? "Falta conferir os dados de 1 currículo."
              : `Falta conferir os dados de ${unconfirmedCount} currículos.`}
          </p>
          <Link
            href={resumesHref}
            className="inline-flex min-h-11 items-center rounded-md font-medium text-brand-700 underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            Ver currículos
          </Link>
        </div>
      )}
    </fieldset>
  );
}
