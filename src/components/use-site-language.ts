"use client";

import { useEffect, useState } from "react";

export const SITE_LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "nl"] as const;
export type SiteLanguage = (typeof SITE_LANGUAGES)[number];

const htmlLanguage: Record<SiteLanguage, string> = {
  en: "en-GB",
  es: "es-ES",
  fr: "fr-FR",
  de: "de-DE",
  it: "it-IT",
  pt: "pt-PT",
  nl: "nl-NL",
};

export function isSiteLanguage(value: unknown): value is SiteLanguage {
  return typeof value === "string" && SITE_LANGUAGES.includes(value as SiteLanguage);
}

export function useSiteLanguage(initial: SiteLanguage = "es") {
  const [language, setLanguage] = useState<SiteLanguage>(initial);

  useEffect(() => {
    const applyLanguage = (next: SiteLanguage) => {
      setLanguage(next);
      document.documentElement.lang = htmlLanguage[next];
    };

    const saved = window.localStorage.getItem("beulahairs_language");
    if (isSiteLanguage(saved)) applyLanguage(saved);
    else document.documentElement.lang = htmlLanguage[initial];

    const sync = (event: Event) => {
      const next = (event as CustomEvent<unknown>).detail;
      if (isSiteLanguage(next)) applyLanguage(next);
    };

    window.addEventListener("beulahairs-language-change", sync);
    return () => window.removeEventListener("beulahairs-language-change", sync);
  }, [initial]);

  function changeLanguage(next: SiteLanguage) {
    if (!isSiteLanguage(next)) return;
    window.localStorage.setItem("beulahairs_language", next);
    setLanguage(next);
    document.documentElement.lang = htmlLanguage[next];
    window.dispatchEvent(new CustomEvent("beulahairs-language-change", { detail: next }));
  }

  return [language, changeLanguage] as const;
}
