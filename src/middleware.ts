import { NextRequest, NextResponse } from "next/server";
import { isAdminPath } from "@/lib/site-language";

const languages = ["en", "es", "fr", "de", "it", "pt", "nl"] as const;
type Language = (typeof languages)[number];

const publicExactPaths = new Set(["/", "/shop", "/about", "/services", "/appointments", "/contact", "/faq"]);

function isPublicPath(path: string) {
  return publicExactPaths.has(path) || path.startsWith("/products/");
}

function localePath(language: Language, pathname: string) {
  return `/${language}${pathname === "/" ? "" : pathname}`;
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const firstSegment = pathname.split("/")[1];

  if (languages.includes(firstSegment as Language)) {
    const language = firstSegment as Language;
    const rewrittenPath = pathname.slice(language.length + 1) || "/";
    // Locale-prefixed customer flows (cart, checkout, orders and account) must
    // keep their locale. Only the admin area remains intentionally unprefixed.
    if (isAdminPath(rewrittenPath)) {
      return NextResponse.redirect(new URL(rewrittenPath + request.nextUrl.search, request.url), 308);
    }

    if (language === "es") {
      const response = NextResponse.redirect(new URL(rewrittenPath + request.nextUrl.search, request.url), 308);
      response.cookies.set("beulahairs_language", "es", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: request.nextUrl.protocol === "https:", httpOnly: false });
      return response;
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-beulahairs-locale", language);
    requestHeaders.set("x-beulahairs-path", rewrittenPath);
    const response = NextResponse.rewrite(new URL(rewrittenPath + request.nextUrl.search, request.url), { request: { headers: requestHeaders } });
    response.cookies.set("beulahairs_language", language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: request.nextUrl.protocol === "https:", httpOnly: false });
    return response;
  }

  if (isPublicPath(pathname)) {
    const saved = request.cookies.get("beulahairs_language")?.value;
    if (saved && languages.includes(saved as Language)) {
      if (saved === "es") {
        const requestHeaders = new Headers(request.headers);
        requestHeaders.set("x-beulahairs-locale", "es");
        requestHeaders.set("x-beulahairs-path", pathname);
        return NextResponse.next({ request: { headers: requestHeaders } });
      }
      return NextResponse.redirect(new URL(localePath(saved as Language, pathname) + request.nextUrl.search, request.url), 307);
    }
  }

  const requestHeaders = new Headers(request.headers);
  const savedLanguage = request.cookies.get("beulahairs_language")?.value;
  const requestLocale: Language = languages.includes(savedLanguage as Language) ? savedLanguage as Language : "es";
  requestHeaders.set("x-beulahairs-locale", requestLocale);
  requestHeaders.set("x-beulahairs-path", pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
