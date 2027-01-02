"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

type Phase = "idle" | "closing" | "opening";
const BLIND_COUNT = 12;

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
    }, 850);
    return () => window.clearTimeout(timer);
  }, [phase, router]);

  useEffect(() => {
    if (phase !== "opening") return;
    const timer = window.setTimeout(() => {
      nextPathRef.current = null;
      setPhase("idle");
    }, 1050);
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
      phaseRef.current = "closing";
      setPhase("closing");
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return (
    <div className={`bh-blinds-transition ${phase === "idle" ? "is-idle" : phase === "closing" ? "is-closing" : "is-opening"}`}
      aria-hidden="true">
      <div className="bh-blinds-frame">
        <div className="bh-blinds-wordmark">BEULAHAIRS</div>
        <div className="bh-blinds-tagline">BEAUTY IN EVERY DETAIL</div>
        {Array.from({ length: BLIND_COUNT }, (_, index) => (
          <span
            key={index}
            className="bh-blinds-slat"
            style={{ "--slat-index": index } as React.CSSProperties}
          />
        ))}
      </div>
      <style jsx global>{`
        .bh-blinds-transition {
          position: fixed;
          z-index: 9999;
          inset: 0;
          overflow: hidden;
          pointer-events: none;
          perspective: 1500px;
          perspective-origin: 50% 50%;
          opacity: 1;
          visibility: visible;
          transition: opacity 180ms ease, visibility 0s linear 180ms;
        }
        .bh-blinds-transition.is-idle {
          opacity: 0;
          visibility: hidden;
        }
        .bh-blinds-frame {
          position: absolute;
          inset: 0;
          transform-style: preserve-3d;
          background: #eff7e5;
        }
        .bh-blinds-wordmark,
        .bh-blinds-tagline {
          position: absolute;
          z-index: 2;
          left: 50%;
          color: #314a25;
          pointer-events: none;
          transform: translate(-50%, -50%);
          white-space: nowrap;
          text-shadow: 0 2px 16px rgba(255,255,255,.45);
        }
        .bh-blinds-wordmark {
          top: 46%;
          font: clamp(24px, 4vw, 48px) Georgia, serif;
          letter-spacing: .28em;
        }
        .bh-blinds-tagline {
          top: 54%;
          font: 9px Arial, sans-serif;
          letter-spacing: .34em;
        }
        .bh-blinds-slat {
          position: absolute;
          z-index: 1;
          left: -1%;
          width: 102%;
          top: calc(var(--slat-index) * 8.333333%);
          height: 8.5%;
          transform-origin: 50% 0%;
          transform: rotateX(0deg) translateZ(0);
          backface-visibility: hidden;
          background: linear-gradient(180deg, #f8fbed 0%, #e3f0d2 48%, #c9ec8b 100%);
          border-bottom: 1px solid rgba(76,105,49,.24);
          box-shadow: 0 5px 13px rgba(38,59,28,.10), inset 0 1px 0 rgba(255,255,255,.9);
          transition: transform 620ms cubic-bezier(.2,.72,.2,1);
          transition-delay: calc((11 - var(--slat-index)) * 12ms);
        }
        .bh-blinds-slat:nth-of-type(even) {
          background: linear-gradient(180deg, #e9f4dc 0%, #d9edc1 50%, #b9df82 100%);
        }
        .bh-blinds-transition.is-opening .bh-blinds-slat {
          transform: rotateX(-92deg) translateZ(-8px);
          transition-delay: calc(var(--slat-index) * 24ms);
        }
        .bh-blinds-transition.is-closing .bh-blinds-slat {
          transform: rotateX(0deg) translateZ(0);
          transition-delay: calc((11 - var(--slat-index)) * 18ms);
        }
        .bh-blinds-transition.is-opening .bh-blinds-wordmark,
        .bh-blinds-transition.is-opening .bh-blinds-tagline {
          opacity: 0;
          transition: opacity 260ms ease;
          transition-delay: 300ms;
        }
        .bh-blinds-transition.is-closing .bh-blinds-wordmark,
        .bh-blinds-transition.is-closing .bh-blinds-tagline {
          opacity: 1;
          transition: opacity 180ms ease;
        }
        .bh-blinds-transition.is-idle .bh-blinds-wordmark,
        .bh-blinds-transition.is-idle .bh-blinds-tagline { opacity: 0; }
        @media (prefers-reduced-motion: reduce) {
          .bh-blinds-transition { display: none !important; }
        }
      `}</style>
    </div>
  );
}
