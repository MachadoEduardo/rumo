import type { DumoState } from "@/shared/components/brand/dumo";
import { isApiError } from "@/shared/lib/api-client";

type MutationLike = {
  isPending: boolean;
  isSuccess: boolean;
  error: unknown;
};

/** Dumo mirrors the form: it works while sending, celebrates on success and reacts to errors. */
export function dumoStateFor(mutation: MutationLike, rejectedCode: string): DumoState {
  if (mutation.isPending) return "processing";
  if (mutation.isSuccess) return "success";
  if (isApiError(mutation.error, rejectedCode)) return "uncertain";
  if (mutation.error) return "error";
  return "idle";
}
