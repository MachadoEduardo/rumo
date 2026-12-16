import type { ReactNode } from "react";

type ResultNoticeProps = { title: string; description: string; children: ReactNode };

export function ResultNotice({ title, description, children }: ResultNoticeProps) {
  return (
    <section
      aria-labelledby="notice-title"
      className="mt-6 flex flex-col gap-4 rounded-2xl border border-brand-200 bg-brand-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div>
        <h2 id="notice-title" className="text-lg leading-6 font-bold">
          {title}
        </h2>
        <p className="mt-1 leading-6 text-pretty">{description}</p>
      </div>
      {children}
    </section>
  );
}
