"use client";

import { useEffect, useState } from "react";

export const SITE_LOCALES = ["en", "es", "fr", "de", "it", "pt", "nl"] as const;
export type SiteLocale = (typeof SITE_LOCALES)[number];

export const LOCALE_LABELS: Record<SiteLocale, string> = {
  en: "English", es: "Español", fr: "Français", de: "Deutsch",
  it: "Italiano", pt: "Português", nl: "Nederlands",
};

export function isSiteLocale(value: unknown): value is SiteLocale {
  return typeof value === "string" && (SITE_LOCALES as readonly string[]).includes(value);
}

export function useSiteLanguage(initial: SiteLocale = "es") {
  const [language, setLanguage] = useState<SiteLocale>(initial);

  useEffect(() => {
    const saved = window.localStorage.getItem("beulahairs_language");
    if (isSiteLocale(saved)) setLanguage(saved);
    const sync = (event: Event) => {
      const next = (event as CustomEvent<unknown>).detail;
      if (isSiteLocale(next)) setLanguage(next);
    };
    window.addEventListener("beulahairs-language-change", sync);
    return () => window.removeEventListener("beulahairs-language-change", sync);
  }, []);

  function changeLanguage(next: SiteLocale) {
    if (!isSiteLocale(next)) return;
    window.localStorage.setItem("beulahairs_language", next);
    document.documentElement.lang = next;
    setLanguage(next);
    window.dispatchEvent(new CustomEvent("beulahairs-language-change", { detail: next }));\n    void fetch("/api/auth/preferences", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ preferredLanguage: next }) }).catch(() => { /* Guest language remains saved locally. */ });
  }

  return [language, changeLanguage] as const;
}
