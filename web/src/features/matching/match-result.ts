export type RequirementType = "required" | "preferred";

export type Classification = "meets" | "partial" | "missing" | "not_assessable";

export type GapAnswer = "has_not_listed" | "does_not_have" | "is_in_resume";

export type Evidence = {
  /** Where the quote is in the resume, in words the person recognizes. */
  source: string;
  quote: string;
};

export type MatchItem = {
  id: string;
  text: string;
  source_quote: string;
  type: RequirementType;
  min_experience_months: number | null;
  is_requirement_uncertain: boolean;
  is_removed: boolean;
  classification: Classification;
  reason: string;
  evidence: Evidence[];
  experience_months: number | null;
  is_uncertain: boolean;
  gap_answer: GapAnswer | null;
  /** What the requirement is still worth in the score. */
  points: number;
};

export type ScorePart = { earned: number; total: number };

export type MatchResult = {
  id: string;
  job: { title: string | null; company: string | null };
  resume_title: string;
  created_at: string;
  score: number | null;
  previous_score: number | null;
  score_parts: Record<RequirementType, ScorePart>;
  has_resume_changed: boolean;
  items: MatchItem[];
};

export type RequirementCorrection = { type: RequirementType } | { is_removed: boolean };
