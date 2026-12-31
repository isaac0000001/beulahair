"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

type Phase = "idle" | "closing" | "opening";

export default function CurtainTransition() {
  const pathname = usePathname();
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("opening");
  const phaseRef = useRef<Phase>("opening");
  const nextPathRef = useRef<string | null>(null);

  useEffect(() => { phaseRef.current = phase; }, [phase]);

  useEffect(() => {
    if (phase !== "closing") return;
    const timer = window.setTimeout(() => {
      if (nextPathRef.current) router.push(nextPathRef.current);
    }, 360);
    return () => window.clearTimeout(timer);
  }, [phase, router]);

  useEffect(() => {
    if (phase !== "opening") return;
    const timer = window.setTimeout(() => {
      nextPathRef.current = null;
      setPhase("idle");
    }, 900);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phaseRef.current === "closing") setPhase("opening");
  }, [pathname]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
          phaseRef.current !== "idle") return;
      const target = event.target instanceof Element ? event.target : null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin ||
          (url.pathname === window.location.pathname && url.search === window.location.search)) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        event.preventDefault();
        router.push(url.pathname + url.search + url.hash);
        return;
      }
      event.preventDefault();
      nextPathRef.current = url.pathname + url.search + url.hash;
      setPhase("closing");
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return (
    <div className={`bh-page-transition ${phase === "idle" ? "" : phase === "closing" ? "is-closing" : "is-opening"}`}
      aria-hidden={phase === "idle"}>
      <div className="bh-page-transition__sheet">
        <span className="bh-page-transition__edge" />
        <span className="bh-page-transition__brand">BEULAHAIRS</span>
        <span className="bh-page-transition__tagline">BEAUTY IN EVERY DETAIL</span>
      </div>
    </div>
  );
}
