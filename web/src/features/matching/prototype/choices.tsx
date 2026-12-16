import { Button } from "@/shared/ui/button";

type Choice<Option> = { title: string; options: Option[]; current: Option | null };

export function Choices<Option extends { label: string }>({
  title,
  options,
  current,
  onChoose,
}: Choice<Option> & { onChoose: (option: Option) => void }) {
  return (
    <>
      <h2 className="mt-4 font-sans text-sm leading-5 font-semibold">{title}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => (
          <Button
            key={option.label}
            variant={option === current ? "default" : "outline"}
            aria-pressed={option === current}
            onClick={() => onChoose(option)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </>
  );
}
