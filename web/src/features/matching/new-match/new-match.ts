export type ResumeOption = { id: string; title: string; confirmed_at: string };

/** What keeps the person from choosing a resume, when none is confirmed. */
export type ResumeObstacle = "none-sent" | "to-review" | "importing" | "import-failed";

export type SavedJob = {
  id: string;
  title: string | null;
  company: string | null;
  description: string;
};

export type NewMatch = { resumeId: string; description: string };
