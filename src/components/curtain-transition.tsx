"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

type Phase = "idle" | "closing" | "opening";

/**
 * A lightweight route transition for the public storefront.
 * It leaves Next.js client navigation intact and never intercepts external,
 * modified, download, hash-only, API, or admin navigation.
 */
export default function CurtainTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("idle");
  const pendingPath = useRef<string | null>(null);
  const previousPath = useRef(pathname);
  const transitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;

    if (pendingPath.current) {
      pendingPath.current = null;
      if (transitionTimer.current) clearTimeout(transitionTimer.current);
      if (fallbackTimer.current) clearTimeout(fallbackTimer.current);
      setPhase("opening");
      transitionTimer.current = setTimeout(() => setPhase("idle"), 760);
    }
  }, [pathname]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download") || anchor.dataset.noCurtain !== undefined) return;

      let destination: URL;
      try {
        destination = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (destination.origin !== window.location.origin) return;
      if (destination.pathname === window.location.pathname) return;
      if (destination.pathname.startsWith("/api/") || destination.pathname.startsWith("/admin/")) return;

      event.preventDefault();
      if (pendingPath.current) return;
      pendingPath.current = destination.pathname;
      setPhase("closing");

      transitionTimer.current = setTimeout(() => {
        router.push(destination.pathname + destination.search + destination.hash);
      }, 520);

      fallbackTimer.current = setTimeout(() => {
        if (pendingPath.current) {
          pendingPath.current = null;
          setPhase("idle");
        }
      }, 2400);
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      if (transitionTimer.current) clearTimeout(transitionTimer.current);
      if (fallbackTimer.current) clearTimeout(fallbackTimer.current);
    };
  }, [router]);

  return (
    <div className={`curtain-transition curtain-${phase}`} aria-hidden="true">
      <div className="curtain-panel curtain-left" />
      <div className="curtain-panel curtain-right" />
      <div className="curtain-seam" />
    </div>
  );
}
