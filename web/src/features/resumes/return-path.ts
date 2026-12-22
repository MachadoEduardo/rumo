import { internalPath } from "@/shared/lib/safe-next-path";

const PARAM = "volta";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * The section to go back to after a review or an upload, such as "/ats". It stays in the
 * address, so it survives a reload and a new sign-in.
 */
export function returnPathFrom(searchParams: SearchParams): string | null {
  const value = searchParams[PARAM];
  return typeof value === "string" ? internalPath(value) : null;
}

export function withReturnPath(href: string, returnPath: string | null): string {
  return returnPath ? `${href}?${new URLSearchParams({ [PARAM]: returnPath })}` : href;
}

/** The page of the resume in that section: "/ats" leads to "/ats/<id>". */
export function resumeReturnPath(returnPath: string | null, resumeId: string): string | null {
  // Checked again because "/" joined with the id would be an address on another site.
  return returnPath && internalPath(`${returnPath}/${resumeId}`);
}
