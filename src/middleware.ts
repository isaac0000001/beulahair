import { NextRequest, NextResponse } from "next/server";

const languages = ["en", "es", "fr", "de", "it", "pt", "nl"] as const;
type Language = (typeof languages)[number];

const publicExactPaths = new Set([
  "/", "/shop", "/about", "/services", "/appointments", "/contact", "/faq",
]);

function isPublicPath(path: string) {
  return publicExactPaths.has(path) || path.startsWith("/products/");
}

function localePath(language: Language, pathname: string) {
  const suffix = pathname === "/" ? "" : pathname;
  return `/${language}${suffix}`;
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const firstSegment = pathname.split("/")[1];

  if (languages.includes(firstSegment as Language)) {
    const language = firstSegment as Language;
    const rewrittenPath = pathname.slice(language.length + 1) || "/";
    if (!isPublicPath(rewrittenPath)) {
      return NextResponse.redirect(new URL(rewrittenPath, request.url), 308);
    }

    if (language === "es") {\n      const response = NextResponse.redirect(new URL(rewrittenPath + request.nextUrl.search, request.url), 308);\n      response.cookies.set("beulahairs_language", "es", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: request.nextUrl.protocol === "https:", httpOnly: false });\n      return response;\n    }\n\n    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-beulahairs-locale", language);
    const response = NextResponse.rewrite(
      new URL(rewrittenPath + request.nextUrl.search, request.url),
      { request: { headers: requestHeaders } },
    );
    response.cookies.set("beulahairs_language", language, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      httpOnly: false,
    });
    return response;
  }

  if (isPublicPath(pathname)) {
    const saved = request.cookies.get("beulahairs_language")?.value;
    if (languages.includes(saved as Language)) {
      return NextResponse.redirect(
        new URL(localePath(saved as Language, pathname) + request.nextUrl.search, request.url),
        307,
      );
    }
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-beulahairs-locale", "es");
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
