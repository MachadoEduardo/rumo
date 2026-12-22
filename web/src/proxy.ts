import { NextResponse, type NextRequest } from "next/server";

import { safeNextPath, signInPathFor } from "@/shared/lib/safe-next-path";

const SESSION_COOKIE_NAME = "rumo_session";
const SIGNED_OUT_ONLY_PATHS = ["/entrar", "/cadastro"];

/**
 * A fast check for the cookie's presence only. The API validates the token on every
 * request; this just avoids rendering a page that would immediately bounce.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = request.cookies.has(SESSION_COOKIE_NAME);
  const isSignedOutOnlyPath = SIGNED_OUT_ONLY_PATHS.includes(pathname);

  if (isSignedOutOnlyPath && hasSession) {
    const next = safeNextPath(request.nextUrl.searchParams.get("next"));
    return NextResponse.redirect(new URL(next, request.url));
  }

  if (!isSignedOutOnlyPath && !hasSession) {
    return NextResponse.redirect(new URL(signInPathFor(pathname + search), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/entrar",
    "/cadastro",
    "/painel/:path*",
    "/curriculos/:path*",
    "/vagas/:path*",
    "/analises/:path*",
    "/ats/:path*",
  ],
};
