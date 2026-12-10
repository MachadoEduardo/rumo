export const DEFAULT_SIGNED_IN_PATH = "/painel";

/**
 * Only internal paths are accepted, so a crafted "?next=" link cannot send someone
 * to another site after they sign in.
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/")) return DEFAULT_SIGNED_IN_PATH;
  if (value.startsWith("//") || value.startsWith("/\\")) return DEFAULT_SIGNED_IN_PATH;
  if (/[\u0000-\u001f\u007f]/.test(value)) return DEFAULT_SIGNED_IN_PATH;
  return value;
}

export function signInPathFor(currentPath: string): string {
  return `/entrar?next=${encodeURIComponent(currentPath)}`;
}
