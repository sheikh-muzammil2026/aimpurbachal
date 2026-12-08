"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function TopRouteProgressBarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname || ""}?${searchParams?.toString() || ""}`;

  const trackRef = useRef(null);
  const barRef = useRef(null);
  const isRunningRef = useRef(false);
  const progressRef = useRef(0);
  const trickleTimerRef = useRef(null);
  const finishTimerRef = useRef(null);
  const resetTimerRef = useRef(null);
  const safetyTimerRef = useRef(null);

  const clearTimers = () => {
    if (trickleTimerRef.current) {
      clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (finishTimerRef.current) {
      clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  };

  const applyBar = (widthPct, opacity) => {
    const track = trackRef.current;
    const bar = barRef.current;
    if (!track || !bar) return;
    track.style.opacity = String(opacity);
    bar.style.width = `${widthPct}%`;
  };

  const finishProgress = () => {
    if (!isRunningRef.current) return;
    isRunningRef.current = false;
    clearTimers();
    progressRef.current = 100;
    applyBar(100, 1);

    finishTimerRef.current = setTimeout(() => {
      applyBar(100, 0);
      resetTimerRef.current = setTimeout(() => {
        progressRef.current = 0;
        if (barRef.current) {
          barRef.current.style.transition = "none";
          barRef.current.style.width = "0%";
          // Force reflow so subsequent start animates cleanly from 0%
          void barRef.current.offsetWidth;
          barRef.current.style.transition = "";
        }
      }, 240);
    }, 180);
  };

  const startProgress = () => {
    clearTimers();
    isRunningRef.current = true;
    progressRef.current = 18;
    applyBar(18, 1);

    trickleTimerRef.current = setInterval(() => {
      const current = progressRef.current;
      if (current >= 88) return;
      const step = current < 50 ? 10 : current < 75 ? 4 : 1.5;
      progressRef.current = Math.min(88, current + step);
      applyBar(progressRef.current, 1);
    }, 220);

    // Safety timeout so the bar can never get stuck on aborted/blocked transitions
    safetyTimerRef.current = setTimeout(() => {
      finishProgress();
    }, 12000);
  };

  // Complete progress bar whenever the active route or query string settles
  useEffect(() => {
    finishProgress();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  // Listen for internal link clicks, popstate, and manual progress triggers
  useEffect(() => {
    const handleDocumentClick = (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!target || typeof target.closest !== "function") return;
      const anchor = target.closest("a[href]");
      if (!anchor) return;

      if (
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        anchor.getAttribute("rel")?.includes("external")
      ) {
        return;
      }

      const rawHref = anchor.getAttribute("href");
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:") ||
        rawHref.startsWith("javascript:")
      ) {
        return;
      }

      let targetUrl;
      try {
        targetUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (targetUrl.origin !== window.location.origin) {
        return;
      }

      const currentDest = `${window.location.pathname}${window.location.search}`;
      const nextDest = `${targetUrl.pathname}${targetUrl.search}`;
      if (currentDest === nextDest) {
        return;
      }

      startProgress();
    };

    const handlePopState = () => {
      startProgress();
    };

    const handleManualStart = () => {
      startProgress();
    };

    document.addEventListener("click", handleDocumentClick);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("route-progress-start", handleManualStart);

    return () => {
      document.removeEventListener("click", handleDocumentClick);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("route-progress-start", handleManualStart);
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      className="route-progress-track"
      style={{ opacity: 0 }}
    >
      <div
        ref={barRef}
        className="route-progress-bar"
        style={{ width: "0%" }}
      />
    </div>
  );
}

export default function TopRouteProgressBar() {
  return (
    <Suspense fallback={null}>
      <TopRouteProgressBarInner />
    </Suspense>
  );
}
