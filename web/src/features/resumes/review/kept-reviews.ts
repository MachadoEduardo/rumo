import type { ReviewDraft } from "./review-draft";

/** What is needed to continue a review from where the person left it. */
export type KeptReview = { draft: ReviewDraft; savedDraft: ReviewDraft; addedItems: number };

// Only in memory: it is personal data. The full page load that ends a session clears it.
const keptReviews = new Map<string, KeptReview>();

export function keepReview(resumeId: string, review: KeptReview): void {
  keptReviews.set(resumeId, review);
}

export function keptReviewOf(resumeId: string): KeptReview | undefined {
  return keptReviews.get(resumeId);
}

export function forgetReview(resumeId: string): void {
  keptReviews.delete(resumeId);
}
