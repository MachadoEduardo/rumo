"use client";

import { Tabs } from "radix-ui";

import { DemoBoard } from "./demo-board";
import { demoJobs } from "./demo-data";

export function JobSwitcher() {
  return (
    <Tabs.Root defaultValue={demoJobs[0].id} className="flex flex-col items-center gap-10">
      <Tabs.List
        aria-label="Vaga usada na comparação"
        className="inline-flex rounded-full border border-border bg-card p-1 shadow-sm"
      >
        {demoJobs.map((job) => (
          <Tabs.Trigger
            key={job.id}
            value={job.id}
            className="h-11 rounded-full px-4 text-sm font-semibold text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none data-[state=active]:bg-primary data-[state=active]:text-primary-foreground sm:px-5 sm:text-base"
          >
            {job.title}
          </Tabs.Trigger>
        ))}
      </Tabs.List>

      {demoJobs.map((job) => (
        <Tabs.Content key={job.id} value={job.id} className="w-full focus-visible:outline-none">
          <DemoBoard job={job} />
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
