const PARAM = "volta";

/** Sections with a page for each resume. Any other address is ignored. */
const RETURN_SECTIONS = ["/ats"];

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * The section to go back to after a review or an upload. It stays in the address, so it
 * survives a reload and a new sign-in.
 */
export function returnPathFrom(searchParams: SearchParams): string | null {
  const value = searchParams[PARAM];
  return typeof value === "string" && RETURN_SECTIONS.includes(value) ? value : null;
}

export function withReturnPath(href: string, returnPath: string | null): string {
  return returnPath ? `${href}?${new URLSearchParams({ [PARAM]: returnPath })}` : href;
}

/** The page of the resume in that section: "/ats" leads to "/ats/<id>". */
export function resumeReturnPath(returnPath: string | null, resumeId: string): string | null {
  return returnPath && `${returnPath}/${resumeId}`;
}

export function backLinkTo(returnHref: string | null): { href: string; label: string } {
  return returnHref
    ? { href: returnHref, label: "Voltar" }
    : { href: "/curriculos", label: "Meus currículos" };
}
