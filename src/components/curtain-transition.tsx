"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function CurtainTransition() {
  const pathname = usePathname();
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "closing" | "opening">("idle");

  useEffect(() => {
    if (phase === "closing") {
      const timer = window.setTimeout(() => router.push((window as any).__bhNextPath || "/"), 230);
      return () => window.clearTimeout(timer);
    }
    if (phase === "opening") {
      const timer = window.setTimeout(() => setPhase("idle"), 760);
      return () => window.clearTimeout(timer);
    }
  }, [phase, pathname, router]);

  useEffect(() => {
    if (phase !== "idle") {
      setPhase("opening");
    }
  // pathname changes after router.push; this intentionally runs on route changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname && url.search === window.location.search || anchor.hash && url.pathname === window.location.pathname) return;
      event.preventDefault();
      (window as any).__bhNextPath = url.pathname + url.search + url.hash;
      setPhase("closing");
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return <div className={`bh-curtain ${phase === "idle" ? "" : phase === "closing" ? "is-closing" : "is-opening"}`} aria-hidden={phase === "idle"}>
    <div className="bh-curtain-panel" />
    <div className="bh-curtain-panel" />
    <span className="bh-curtain-mark">BEULAHAIRS</span>
  </div>;
}
