export const SITE_LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "nl"] as const;

export type SiteLanguage = (typeof SITE_LANGUAGES)[number];

export function isSiteLanguage(value: unknown): value is SiteLanguage {
  return typeof value === "string" && SITE_LANGUAGES.includes(value as SiteLanguage);
}

/** Build the canonical path for a locale, removing any existing locale prefix. */
export function localizedPath(language: SiteLanguage, pathname: string): string {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length > 0 && isSiteLanguage(parts[0])) parts.shift();

  const suffix = parts.length > 0 ? `/${parts.join("/")}` : "/";
  return language === "es" ? suffix : `/${language}${suffix === "/" ? "" : suffix}`;
}

/** Admin pages intentionally remain unprefixed; customer journeys keep their locale. */
export function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}
