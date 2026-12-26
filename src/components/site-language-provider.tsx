"use client";

import { createContext, useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";

export const SITE_LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "nl"] as const;
export type SiteLanguage = (typeof SITE_LANGUAGES)[number];
type LanguageContextValue = { language: SiteLanguage; changeLanguage: (next: SiteLanguage) => void };
export const SiteLanguageContext = createContext<LanguageContextValue | null>(null);

export function isSiteLanguage(value: unknown): value is SiteLanguage {
  return typeof value === "string" && SITE_LANGUAGES.includes(value as SiteLanguage);
}

export default function SiteLanguageProvider({ initialLanguage, children }: { initialLanguage: SiteLanguage; children: ReactNode }) {
  const [language, setLanguage] = useState<SiteLanguage>(initialLanguage);

  useEffect(() => {
    const firstSegment = window.location.pathname.split("/")[1];
    const pathLanguage = isSiteLanguage(firstSegment) ? firstSegment : null;
    const saved = window.localStorage.getItem("beulahairs_language");
    const next = pathLanguage || (isSiteLanguage(saved) ? saved : initialLanguage);
    setLanguage(next);
    document.documentElement.lang = ({ en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", it: "it-IT", pt: "pt-PT", nl: "nl-NL" } as const)[next];
  }, [initialLanguage]);

  const changeLanguage = useCallback((next: SiteLanguage) => {
    if (!isSiteLanguage(next)) return;
    window.localStorage.setItem("beulahairs_language", next);
    document.cookie = `beulahairs_language=${next}; Path=/; Max-Age=31536000; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
    setLanguage(next);
    document.documentElement.lang = ({ en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", it: "it-IT", pt: "pt-PT", nl: "nl-NL" } as const)[next];
    const parts = window.location.pathname.split("/").filter(Boolean);
    if (isSiteLanguage(parts[0])) parts.shift();
    const target = next === "es" ? (`/${parts.join("/")}` || "/") : `/${next}${parts.length ? `/${parts.join("/")}` : ""}`;
    window.location.assign(target + window.location.search);
  }, []);

  return <SiteLanguageContext.Provider value={{ language, changeLanguage }}>{children}</SiteLanguageContext.Provider>;
}
