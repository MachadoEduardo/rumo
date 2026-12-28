import type { ScoreBand } from "@/shared/components/diagnosis/score-ring";

export type RequirementType = "required" | "preferred";

export type Classification = "meets" | "partial" | "missing" | "not_assessable";

export type GapAnswer = "has_not_listed" | "does_not_have" | "is_in_resume";

export type RequirementUncertainty = "job_quote_not_found";

export type ItemUncertainty = "resume_evidence_not_found" | "inconsistent_classification";

export type Evidence = {
  /** Where the quote is in the resume, in words the person recognizes. */
  source: string;
  quote: string;
};

export type MatchItem = {
  id: string;
  /** The requirement of the job, shared by all its analyses. */
  requirement_id: string;
  text: string;
  source_quote: string;
  type: RequirementType;
  min_experience_months: number | null;
  requirement_uncertain_reason: RequirementUncertainty | null;
  is_removed: boolean;
  classification: Classification;
  /** Null with a minimum time, where the sum explains the classification. */
  reason: string | null;
  evidence: Evidence[];
  experience_months: number | null;
  uncertain_reason: ItemUncertainty | null;
  gap_answer: GapAnswer | null;
  /** What the requirement is still worth in the score. */
  points: number;
};

export type ScorePart = { weight: number; earned: number; total: number };

export type MatchResult = {
  id: string;
  job: { title: string | null; company: string | null };
  resume_id: string;
  resume_title: string;
  created_at: string;
  score: number | null;
  /** Null exactly when the score is. */
  band: ScoreBand | null;
  previous_score: number | null;
  score_parts: Record<RequirementType, ScorePart>;
  has_resume_changed: boolean;
  /** The latest finished analysis of the same resume and job, when it is not this one. */
  newer_match_id: string | null;
  items: MatchItem[];
};

export type RequirementCorrection = { type: RequirementType } | { is_removed: boolean };
