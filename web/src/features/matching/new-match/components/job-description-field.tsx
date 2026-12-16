import type { Ref } from "react";

import { describedByIds, FieldMessages } from "@/shared/components/text-field";
import { cn } from "@/shared/lib/utils";

import { counterText, isTooLong } from "../job-description";

const NAME = "job-description";
const HINT = "Copie o anúncio inteiro, com os requisitos. O cargo e a empresa saem do texto.";

type JobDescriptionFieldProps = {
  value: string;
  onChange: (text: string) => void;
  error: string | null;
  isReadOnly: boolean;
  ref?: Ref<HTMLTextAreaElement>;
};

export function JobDescriptionField({
  value,
  onChange,
  error,
  isReadOnly,
  ref,
}: JobDescriptionFieldProps) {
  const texts = { name: NAME, hint: HINT, error };
  const counter = counterText(value);

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={NAME}
        className="self-start font-heading text-xl leading-7 font-bold tracking-tight"
      >
        Descrição da vaga
      </label>
      <textarea
        ref={ref}
        id={NAME}
        name={NAME}
        value={value}
        readOnly={isReadOnly}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Cole o texto da vaga aqui"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedByIds(texts)}
        className="h-64 w-full resize-y rounded-xl border border-input bg-background px-4 py-3 text-base leading-6 transition-[border-color,box-shadow] duration-200 outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-danger aria-invalid:focus-visible:ring-danger/20 md:h-80"
      />
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
        <div className="min-w-0 flex-1 basis-52" aria-live="polite">
          <FieldMessages {...texts} />
        </div>
        {counter && (
          <p
            className={cn(
              "text-sm leading-5 tabular-nums",
              isTooLong(value) ? "font-medium text-danger" : "text-muted-foreground",
            )}
          >
            {counter}
          </p>
        )}
      </div>
    </div>
  );
}
