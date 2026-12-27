"use client";

import { useEffect, useState } from "react";

/**
 * A restrained, one-time window-blind reveal for the first visit in a tab.
 * It is decorative only, never blocks navigation after the short intro,
 * and respects the visitor's reduced-motion preference.
 */
export default function SiteBlindsIntro() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const storageKey = "beulahairs-blinds-intro-seen";
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) return;

    try {
      if (window.sessionStorage.getItem(storageKey) === "1") return;
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      // Storage may be unavailable; the animation can still run for this visit.
    }

    setVisible(true);
    const timeout = window.setTimeout(() => setVisible(false), 1650);
    return () => window.clearTimeout(timeout);
  }, []);

  if (!visible) return null;

  return (
    <div className="bh-blinds-intro" aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => (
        <span className="bh-blinds-intro__slat" key={index} />
      ))}
    </div>
  );
}
