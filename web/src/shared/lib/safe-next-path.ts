export const DEFAULT_SIGNED_IN_PATH = "/painel";

const ANY_ORIGIN = "http://internal.invalid";

/**
 * Only internal paths are accepted, so a crafted "?next=" link cannot send someone to
 * another site. The value is resolved the way a browser does it, because "/..//site.com"
 * only becomes "//site.com", an address on another site, after that.
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value?.startsWith("/") || !URL.canParse(value, ANY_ORIGIN)) return DEFAULT_SIGNED_IN_PATH;
  const { origin, pathname, search, hash } = new URL(value, ANY_ORIGIN);
  if (origin !== ANY_ORIGIN || pathname.startsWith("//")) return DEFAULT_SIGNED_IN_PATH;
  return pathname + search + hash;
}

export function signInPathFor(currentPath: string): string {
  return `/entrar?next=${encodeURIComponent(currentPath)}`;
}
