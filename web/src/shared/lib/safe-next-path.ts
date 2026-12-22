export const DEFAULT_SIGNED_IN_PATH = "/painel";

const ANY_ORIGIN = "http://internal.invalid";

/**
 * Only paths of this site are accepted, so a crafted link cannot send someone to another one. The value is resolved the way a browser does it, because "/..//site.com"
 * only becomes "//site.com", an address on another site, after that.
 */
export function internalPath(value: string | null | undefined): string | null {
  if (!value?.startsWith("/") || !URL.canParse(value, ANY_ORIGIN)) return null;
  const { origin, pathname, search, hash } = new URL(value, ANY_ORIGIN);
  if (origin !== ANY_ORIGIN || pathname.startsWith("//")) return null;
  return pathname + search + hash;
}

export function safeNextPath(value: string | null | undefined): string {
  return internalPath(value) ?? DEFAULT_SIGNED_IN_PATH;
}

export function signInPathFor(currentPath: string): string {
  return `/entrar?next=${encodeURIComponent(currentPath)}`;
}
