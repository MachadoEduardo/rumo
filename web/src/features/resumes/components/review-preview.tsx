import {
  Award,
  BriefcaseBusiness,
  FolderCode,
  GraduationCap,
  Languages,
  type LucideIcon,
  Sparkles,
  TextQuote,
  UserRound,
} from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { Skeleton } from "@/shared/ui/skeleton";

type PreviewSection = { title: string; Icon: LucideIcon; lineWidths: string[] };

const sections: PreviewSection[] = [
  { title: "Dados pessoais", Icon: UserRound, lineWidths: ["w-2/5", "w-3/5"] },
  { title: "Resumo", Icon: TextQuote, lineWidths: ["w-full", "w-4/5"] },
  { title: "Experiências", Icon: BriefcaseBusiness, lineWidths: ["w-1/2", "w-full", "w-11/12"] },
  { title: "Projetos", Icon: FolderCode, lineWidths: ["w-2/5", "w-full"] },
  { title: "Formação", Icon: GraduationCap, lineWidths: ["w-3/5", "w-2/5"] },
  { title: "Competências", Icon: Sparkles, lineWidths: ["w-full", "w-2/3"] },
  { title: "Idiomas", Icon: Languages, lineWidths: ["w-1/3"] },
  { title: "Certificações", Icon: Award, lineWidths: ["w-1/2"] },
];

/** The review sections without any content: nothing is known until the import ends. */
export function ReviewPreview({ isReading }: { isReading: boolean }) {
  return (
    <div aria-hidden="true">
      <p className="font-heading text-lg leading-6 font-bold">O que você vai conferir</p>
      <div className="mt-4 grid gap-3">
        {sections.map(({ title, Icon, lineWidths }) => (
          <div key={title} className="rounded-2xl border border-border bg-card p-5">
            <p className="flex items-center gap-2 font-semibold">
              <Icon className="size-5 text-brand-600" strokeWidth={1.75} />
              {title}
            </p>
            <div className="mt-3 space-y-2">
              {lineWidths.map((width) => (
                <Skeleton key={width} className={cn("h-4", width, !isReading && "animate-none")} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
