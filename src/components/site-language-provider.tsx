"use client";

import { createContext, useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { isSiteLanguage, localizedPath, SITE_LANGUAGES } from "@/lib/site-language";
import type { SiteLanguage } from "@/lib/site-language";
export { isSiteLanguage, localizedPath, SITE_LANGUAGES };
export type { SiteLanguage };

type LanguageContextValue = { language: SiteLanguage; changeLanguage: (next: SiteLanguage) => void };
export const SiteLanguageContext = createContext<LanguageContextValue | null>(null);

const htmlLanguages: Record<SiteLanguage, string> = {
  en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", it: "it-IT", pt: "pt-PT", nl: "nl-NL",
};

function persistLanguage(language: SiteLanguage) {
  window.localStorage.setItem("beulahairs_language", language);
  document.cookie = `beulahairs_language=${language}; Path=/; Max-Age=31536000; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
}

export default function SiteLanguageProvider({ initialLanguage, children }: { initialLanguage: SiteLanguage; children: ReactNode }) {
  const [language, setLanguage] = useState<SiteLanguage>(initialLanguage);

  useEffect(() => {
    const pathname = window.location.pathname;
    const firstSegment = pathname.split("/").filter(Boolean)[0];
    const pathLanguage = isSiteLanguage(firstSegment) ? firstSegment : null;
    const cookieExists = document.cookie.split(";").some((part) => part.trim().startsWith("beulahairs_language="));
    const saved = window.localStorage.getItem("beulahairs_language");

    // Migrate preferences created by the earlier localStorage-only selector.
    // Once a cookie exists, the server-selected locale is authoritative.
    if (!pathLanguage && !cookieExists && isSiteLanguage(saved) && saved !== initialLanguage) {
      persistLanguage(saved);
      window.location.replace(localizedPath(saved, pathname) + window.location.search + window.location.hash);
      return;
    }

    const next = pathLanguage || initialLanguage;
    persistLanguage(next);
    setLanguage(next);
    document.documentElement.lang = htmlLanguages[next];
  }, [initialLanguage]);

  const changeLanguage = useCallback((next: SiteLanguage) => {
    if (!isSiteLanguage(next)) return;
    persistLanguage(next);
    setLanguage(next);
    document.documentElement.lang = htmlLanguages[next];
    const target = localizedPath(next, window.location.pathname);
    void fetch("/api/auth/preferences", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ preferredLanguage: next }) })
      .catch(() => { /* Guests keep the local preference. */ })
      .finally(() => window.location.assign(target + window.location.search + window.location.hash));
  }, []);

  return <SiteLanguageContext.Provider value={{ language, changeLanguage }}>{children}</SiteLanguageContext.Provider>;
}
