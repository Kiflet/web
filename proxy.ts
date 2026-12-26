import { NextResponse, type NextRequest } from "next/server";

import { tiles } from "@/lib/map/tiles";
import { securityHeaders } from "@/lib/security";
import {
  isLanguage,
  LANGUAGE_COOKIE,
  LANGUAGE_HEADER,
  PATH_HEADER,
} from "@/lib/i18n/language";

const YEAR = 60 * 60 * 24 * 365;

// Before every page: the security headers, with a new nonce for its scripts,
// and the language asked for with ?lang=.
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // Without a session there is nothing to ask the API for.
  if (/^\/(app|platform)(\/|$)/.test(pathname) && !request.cookies.has("session")) {
    const next = new URLSearchParams({ next: pathname + search });
    return NextResponse.redirect(new URL(`/login?${next}`, request.url));
  }

  const nonce = btoa(crypto.randomUUID());
  const headers = securityHeaders(nonce, {
    development: process.env.NODE_ENV === "development",
    tiles: tiles().url,
  });

  const forwarded = new Headers(request.headers);
  // Next.js reads the nonce for its own scripts from this header.
  forwarded.set("Content-Security-Policy", headers["Content-Security-Policy"]);
  forwarded.set("x-nonce", nonce);

  // Only this app sets these: ones sent by the browser are dropped.
  forwarded.set(PATH_HEADER, pathname + search);
  forwarded.delete(LANGUAGE_HEADER);
  const asked = request.nextUrl.searchParams.get("lang");
  const language = isLanguage(asked) ? asked : undefined;
  if (language) forwarded.set(LANGUAGE_HEADER, language);

  const response = NextResponse.next({ request: { headers: forwarded } });
  for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
  if (language) {
    response.cookies.set(LANGUAGE_COOKIE, language, {
      maxAge: YEAR,
      path: "/",
      sameSite: "lax",
    });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|healthz|icon.svg).*)"],
};
