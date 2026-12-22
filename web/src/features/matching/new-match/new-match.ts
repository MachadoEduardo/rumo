export type SavedJob = {
  id: string;
  title: string | null;
  company: string | null;
  description: string;
};

export type NewMatch = { resumeId: string; description: string };
