"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import siteConfig from "@/config/siteConfig";

const RELOAD_GUARD_KEY = siteConfig.storageKeys.lifecycleReloadKey;
const RELOAD_COOLDOWN_MS = 10_000;
const IDLE_REFRESH_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes idle on mobile

function isChunkOrActionSkewError(raw) {
  const msg = String(raw?.message || raw?.reason?.message || raw?.reason || raw || "");
  const name = String(raw?.name || raw?.reason?.name || "");
  return (
    name === "ChunkLoadError" ||
    msg.includes("reading 'call'") ||
    msg.includes('reading "call"') ||
    msg.includes("ChunkLoadError") ||
    msg.includes("Loading chunk") ||
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Importing a module script failed") ||
    msg.includes("Failed to find Server Action")
  );
}

function triggerGuardedReload() {
  if (typeof window === "undefined") return;
  try {
    const now = Date.now();
    const lastTs = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || 0);
    if (now - lastTs < RELOAD_COOLDOWN_MS) return;
    sessionStorage.setItem(RELOAD_GUARD_KEY, String(now));
    window.location.reload();
  } catch {
    window.location.reload();
  }
}

/**
 * Global client lifecycle guard:
 * 1. Recovers cleanly from mobile BFCache restores (`pageshow` with `event.persisted`).
 * 2. Refreshes dashboard route state when returning after extended mobile inactivity.
 * 3. Catches deployment-skew chunk / Server Action errors outside React render boundaries.
 * 4. Synchronizes cross-tab logout events immediately via hard navigation.
 */
export default function BrowserLifecycleGuard() {
  const router = useRouter();
  const pathname = usePathname();
  const hiddenAtRef = useRef(null);

  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted) {
        triggerGuardedReload();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAtRef.current = Date.now();
        return;
      }

      if (document.visibilityState === "visible" && hiddenAtRef.current) {
        const idleDuration = Date.now() - hiddenAtRef.current;
        hiddenAtRef.current = null;
        if (idleDuration >= IDLE_REFRESH_THRESHOLD_MS && pathname?.startsWith("/dashboard")) {
          router.refresh();
        }
      }
    };

    const handleWindowError = (event) => {
      if (isChunkOrActionSkewError(event?.error || event?.message)) {
        triggerGuardedReload();
      }
    };

    const handleUnhandledRejection = (event) => {
      if (isChunkOrActionSkewError(event?.reason)) {
        triggerGuardedReload();
      }
    };

    let channel;
    try {
      channel = new BroadcastChannel(siteConfig.storageKeys.authSyncChannel);
      channel.onmessage = (event) => {
        if (event.data?.type === "LOGOUT" && pathname?.startsWith("/dashboard")) {
          window.location.replace("/login?loggedOut=1");
        }
      };
    } catch (_) {}

    window.addEventListener("pageshow", handlePageShow);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("error", handleWindowError);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    return () => {
      if (channel) channel.close();
      window.removeEventListener("pageshow", handlePageShow);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("error", handleWindowError);
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
    };
  }, [pathname, router]);

  return null;
}
