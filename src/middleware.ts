import { NextRequest, NextResponse } from "next/server";

const languages = ["en", "es", "fr", "de", "it", "pt", "nl"] as const;
type Language = (typeof languages)[number];

const publicExactPaths = new Set(["/", "/shop", "/about", "/services", "/appointments", "/contact", "/faq"]);
const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isPublicPath(path: string) {
  return publicExactPaths.has(path) || path.startsWith("/products/");
}

function localePath(language: Language, pathname: string) {
  return `/${language}${pathname === "/" ? "" : pathname}`;
}

function rejectCrossOriginMutation(request: NextRequest) {
  if (!unsafeMethods.has(request.method.toUpperCase())) return null;

  // Fetch Metadata catches cross-site browser requests even if Origin is absent.
  if (request.headers.get("sec-fetch-site")?.toLowerCase() === "cross-site") {
    return NextResponse.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
  }

  // Stripe authenticates its webhook with the Stripe-Signature HMAC instead.
  // All other browser-originated mutations must match this exact site origin.
  if (request.nextUrl.pathname !== "/api/payments/stripe/webhook") {
    const origin = request.headers.get("origin");
    if (origin) {
      try {
        if (new URL(origin).origin !== request.nextUrl.origin) {
          return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
        }
      } catch {
        return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
      }
    }
  }

  return null;
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // API routes do not participate in locale rewriting. Cookie-authenticated
  // state changes receive a same-origin / Fetch Metadata CSRF check.
  if (pathname.startsWith("/api/")) {
    return rejectCrossOriginMutation(request) ?? NextResponse.next();
  }

  const firstSegment = pathname.split("/")[1];

  if (languages.includes(firstSegment as Language)) {
    const language = firstSegment as Language;
    const rewrittenPath = pathname.slice(language.length + 1) || "/";
    if (!isPublicPath(rewrittenPath)) {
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
  requestHeaders.set("x-beulahairs-locale", "es");
  requestHeaders.set("x-beulahairs-path", pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: [
    "/api/:path*",
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
