import { ChevronDown } from "lucide-react";
import type { UseFormRegisterReturn } from "react-hook-form";

import { describedByIds, FieldMessages, TextField } from "@/shared/components/text-field";
import { cn } from "@/shared/lib/utils";
import { Label } from "@/shared/ui/label";

import type { Field } from "../section-definitions";

const controlStyles =
  "w-full rounded-xl border border-input bg-background px-4 text-base transition-[border-color,box-shadow] duration-200 outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-danger";

type FormFieldProps = {
  field: Field;
  registration: UseFormRegisterReturn;
  error?: string;
  isDisabled?: boolean;
};

export function FormField({ field, registration, error, isDisabled }: FormFieldProps) {
  const { name, label, kind = "text", placeholder, hint, options, isHalf, inputMode } = field;
  const width = isHalf ? "col-span-1" : "col-span-2";

  if (kind === "checkbox") {
    return (
      <label className={cn("flex min-h-11 cursor-pointer items-center gap-3 font-medium", width)}>
        <input type="checkbox" className="size-5 accent-primary" {...registration} />
        {label}
      </label>
    );
  }

  if (kind === "text") {
    return (
      <TextField
        label={label}
        placeholder={isDisabled ? undefined : placeholder}
        hint={hint}
        error={isDisabled ? undefined : error}
        inputMode={inputMode}
        autoComplete="off"
        className={width}
        {...registration}
        disabled={isDisabled}
      />
    );
  }

  const description = {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedByIds({ name, hint, error }),
  };
  return (
    <div className={cn("flex flex-col gap-1.5", width)}>
      <Label htmlFor={name}>{label}</Label>
      {kind === "long" ? (
        <textarea
          id={name}
          placeholder={placeholder}
          className={cn(controlStyles, "field-sizing-content max-h-72 min-h-32 py-3 leading-6")}
          {...description}
          {...registration}
        />
      ) : (
        <div className="relative">
          <select
            id={name}
            className={cn(controlStyles, "h-11 appearance-none pr-11 md:h-12")}
            {...description}
            {...registration}
          >
            {options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-4 my-auto size-5 text-muted-foreground"
          />
        </div>
      )}
      <FieldMessages name={name} hint={hint} error={error} />
    </div>
  );
}
