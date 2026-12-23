"use client";

import { useEffect, useState } from "react";

export function useSiteLanguage(initial: "en" | "es" = "es") {
  const [language, setLanguage] = useState<"en" | "es">(initial);
  useEffect(() => {
    const saved = window.localStorage.getItem("beulahairs_language");
    if (saved === "en" || saved === "es") setLanguage(saved);
    const sync = (event: Event) => {
      const next = (event as CustomEvent).detail;
      if (next === "en" || next === "es") setLanguage(next);
    };
    window.addEventListener("beulahairs-language-change", sync);
    return () => window.removeEventListener("beulahairs-language-change", sync);
  }, []);
  function changeLanguage(next: "en" | "es") {
    window.localStorage.setItem("beulahairs_language", next);
    setLanguage(next);
    window.dispatchEvent(new CustomEvent("beulahairs-language-change", { detail: next }));
  }
  return [language, changeLanguage] as const;
}
