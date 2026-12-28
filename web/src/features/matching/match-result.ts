import type { MatchDetail, MatchItemPublic, RequirementType, ScorePartPublic } from "@/shared/api";

export type {
  Classification,
  GapAnswer,
  ItemUncertainty,
  RequirementType,
  RequirementUncertainty,
} from "@/shared/api";

export type MatchItem = MatchItemPublic;

export type ScorePart = ScorePartPublic;

/** What the result shows, without what only the progress and the job's text need. */
export type MatchResult = Omit<
  MatchDetail,
  "job_id" | "job_description" | "status" | "execution" | "requirement_count"
>;

export type RequirementCorrection = { type: RequirementType } | { is_removed: boolean };
