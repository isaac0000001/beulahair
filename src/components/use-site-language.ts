"use client";

import { useContext } from "react";
import { SiteLanguageContext, type SiteLanguage } from "./site-language-provider";

export const SITE_LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "nl"] as const;
export type { SiteLanguage };\nexport type SiteLocale = SiteLanguage;

export function isSiteLanguage(value: unknown): value is SiteLanguage {
  return typeof value === "string" && SITE_LANGUAGES.includes(value as SiteLanguage);
}

export function useSiteLanguage(_initial: SiteLanguage = "es") {
  const context = useContext(SiteLanguageContext);
  if (!context) throw new Error("useSiteLanguage must be used inside SiteLanguageProvider.");
  return [context.language, context.changeLanguage] as const;
}
