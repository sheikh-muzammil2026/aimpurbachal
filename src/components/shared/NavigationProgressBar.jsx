"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function NavigationProgressBarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() || ""}`;

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const activeRef = useRef(false);
  const trickleTimerRef = useRef(null);
  const hideTimerRef = useRef(null);
  const safetyTimerRef = useRef(null);

  const clearTimers = useCallback(() => {
    if (trickleTimerRef.current) {
      clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const done = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    clearTimers();
    setProgress(100);
    hideTimerRef.current = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 220);
  }, [clearTimers]);

  const start = useCallback(() => {
    clearTimers();
    activeRef.current = true;
    setVisible(true);
    setProgress((prev) => (prev > 18 && prev < 85 ? prev : 22));

    trickleTimerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        const step = prev < 50 ? 12 : prev < 75 ? 6 : 2;
        return Math.min(90, prev + step);
      });
    }, 180);

    // Safety fallback so aborted or prevented navigations never stick
    safetyTimerRef.current = setTimeout(() => {
      done();
    }, 12000);
  }, [clearTimers, done]);

  // Complete progress bar as soon as Next.js commits the new route
  useEffect(() => {
    done();
  }, [routeKey, done]);

  // Start immediately (<16ms) on internal link clicks and browser history transitions
  useEffect(() => {
    const isNavigableInternalAnchor = (anchor) => {
      if (!anchor) return false;
      const hrefAttr = anchor.getAttribute("href");
      if (!hrefAttr || hrefAttr.startsWith("#")) return false;
      if (
        hrefAttr.startsWith("mailto:") ||
        hrefAttr.startsWith("tel:") ||
        hrefAttr.startsWith("javascript:")
      ) {
        return false;
      }
      if (anchor.target && anchor.target !== "_self") return false;
      if (anchor.hasAttribute("download")) return false;

      try {
        const targetUrl = new URL(anchor.href, window.location.href);
        const currentUrl = new URL(window.location.href);
        if (targetUrl.origin !== currentUrl.origin) return false;
        // Pure hash jump on the same pathname+search does not trigger a route load
        if (
          targetUrl.pathname === currentUrl.pathname &&
          targetUrl.search === currentUrl.search
        ) {
          return false;
        }
        return true;
      } catch {
        return false;
      }
    };

    const handleClick = (event) => {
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
      const anchor = event.target?.closest?.("a[href]");
      if (isNavigableInternalAnchor(anchor)) {
        start();
      }
    };

    const handlePopState = () => {
      start();
    };

    let mounted = true;
    let deferredStartTimer = null;

    const originalPushState = window.history.pushState.bind(window.history);
    window.history.pushState = function patchedPushState(state, unused, url) {
      if (url) {
        try {
          const nextUrl = new URL(String(url), window.location.href);
          const currentUrl = new URL(window.location.href);
          if (
            nextUrl.origin === currentUrl.origin &&
            (nextUrl.pathname !== currentUrl.pathname ||
              nextUrl.search !== currentUrl.search)
          ) {
            if (deferredStartTimer) clearTimeout(deferredStartTimer);
            deferredStartTimer = setTimeout(() => {
              deferredStartTimer = null;
              if (mounted) start();
            }, 0);
          }
        } catch {
          // Ignore malformed relative URLs
        }
      }
      return originalPushState(state, unused, url);
    };

    document.addEventListener("click", handleClick, false);
    window.addEventListener("popstate", handlePopState);

    return () => {
      mounted = false;
      if (deferredStartTimer) clearTimeout(deferredStartTimer);
      clearTimers();
      document.removeEventListener("click", handleClick, false);
      window.removeEventListener("popstate", handlePopState);
      window.history.pushState = originalPushState;
    };
  }, [start, clearTimers]);

  if (!visible && progress === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 z-[9999] h-[3px] pointer-events-none print:hidden"
    >
      <div
        className="h-full origin-left bg-gradient-to-r from-accent via-sky-400 to-amber-400 shadow-[0_0_10px_rgba(33,150,243,0.75)] transition-[transform,opacity] duration-200 ease-out"
        style={{
          transform: `scaleX(${Math.max(0.05, progress / 100)})`,
          opacity: visible ? 1 : 0,
        }}
      />
    </div>
  );
}

export default function NavigationProgressBar() {
  return (
    <Suspense fallback={null}>
      <NavigationProgressBarInner />
    </Suspense>
  );
}
