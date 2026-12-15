import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/shared/lib/utils";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

type FieldTexts = { name: string; hint?: string; error?: ReactNode };

export type FormFieldProps = Omit<ComponentProps<"input">, "id"> &
  FieldTexts & {
    label: string;
  };

export function describedByIds({ name, hint, error }: FieldTexts) {
  const ids = [hint && !error && `${name}-hint`, error && `${name}-error`].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

export function FieldMessages({ name, hint, error }: FieldTexts) {
  return (
    <>
      {hint && !error && (
        <p id={`${name}-hint`} className="text-sm leading-5 text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} className="text-sm leading-5 font-medium text-danger">
          {error}
        </p>
      )}
    </>
  );
}

export function TextField({ name, label, hint, error, className, ...inputProps }: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedByIds({ name, hint, error })}
        {...inputProps}
      />
      <FieldMessages name={name} hint={hint} error={error} />
    </div>
  );
}
