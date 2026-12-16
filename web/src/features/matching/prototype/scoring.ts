import type {
  Classification,
  MatchItem,
  MatchResult,
  RequirementType,
  ScorePart,
} from "../match-result";

export type SampleItem = Omit<MatchItem, "points"> & { previous_classification?: Classification };

export type Sample = Omit<MatchResult, "score" | "previous_score" | "score_parts" | "items"> & {
  items: SampleItem[];
};

const weights: Record<RequirementType, number> = { required: 1, preferred: 0.5 };
const values = { meets: 1, partial: 0.5, missing: 0 };

type Scored = { type: RequirementType; classification: Classification };

function partOf(items: Scored[], type: RequirementType): ScorePart {
  const part = { weight: weights[type], earned: 0, total: 0 };
  for (const item of items) {
    if (item.type !== type || item.classification === "not_assessable") continue;
    part.earned += weights[type] * values[item.classification];
    part.total += weights[type];
  }
  return part;
}

function partsOf(items: Scored[]) {
  return { required: partOf(items, "required"), preferred: partOf(items, "preferred") };
}

function scoreOf(items: Scored[]): number | null {
  const { required, preferred } = partsOf(items);
  const total = required.total + preferred.total;
  return total === 0 ? null : Math.round((100 * (required.earned + preferred.earned)) / total);
}

/** Does in the prototype what the API will do when the result is read. */
export function toResult(sample: Sample): MatchResult {
  const counted = sample.items.filter(({ is_removed }) => !is_removed);
  const score_parts = partsOf(counted);
  const total = score_parts.required.total + score_parts.preferred.total;
  const isNewAnalysis = sample.items.some((item) => item.previous_classification);

  return {
    ...sample,
    score: scoreOf(counted),
    previous_score: isNewAnalysis
      ? scoreOf(
          counted.map(({ type, classification, previous_classification }) => ({
            type,
            classification: previous_classification ?? classification,
          })),
        )
      : null,
    score_parts,
    items: sample.items.map((item) => ({
      ...item,
      points:
        item.is_removed || item.classification === "not_assessable"
          ? 0
          : (100 * weights[item.type] * (1 - values[item.classification])) / total,
    })),
  };
}
