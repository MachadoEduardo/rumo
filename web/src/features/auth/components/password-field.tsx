"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import { describedByIds, FieldMessages, type FormFieldProps } from "@/shared/components/text-field";
import { cn } from "@/shared/lib/utils";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

export function PasswordField({
  name,
  label,
  hint,
  error,
  className,
  ...inputProps
}: FormFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={name}>{label}</Label>
      <div className="relative">
        <Input
          id={name}
          name={name}
          type={isVisible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedByIds({ name, hint, error })}
          className="pr-13"
          {...inputProps}
        />
        <button
          type="button"
          onClick={() => setIsVisible((visible) => !visible)}
          aria-pressed={isVisible}
          aria-label="Mostrar senha"
          className="absolute inset-y-0.5 right-0.5 inline-flex w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          {isVisible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </div>
      <FieldMessages name={name} hint={hint} error={error} />
    </div>
  );
}
