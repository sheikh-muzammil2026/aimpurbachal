"use client";

import { authClient } from "@/lib/auth-client";
import siteConfig from "@/config/siteConfig";

const PRESERVED_LOCAL_KEYS = new Set(["theme", "lang", "language"]);

let logoutInFlight = false;

/**
 * Performs a complete, loop-free logout:
 * 1. Awaits server-side `/api/auth/logout` (deletes MongoDB session & expires all auth cookies).
 * 2. Calls Better Auth client `signOut()` to flush in-memory client session store.
 * 3. Clears auth-related client storage & notifies sibling tabs via BroadcastChannel.
 * 4. Hard-redirects via `window.location.replace('/login?loggedOut=1')` to wipe Next.js Router Cache.
 */
export async function performHardLogout() {
  if (typeof window === "undefined") return;
  if (logoutInFlight) return;
  logoutInFlight = true;

  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
      },
    }).catch(() => {});

    try {
      await authClient.signOut({
        fetchOptions: {
          credentials: "include",
        },
      });
    } catch (_) {}

    // Clear auth/session storage while preserving theme & language preferences
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (key && !PRESERVED_LOCAL_KEYS.has(key)) {
          keysToRemove.push(key);
        }
      }
      for (const k of keysToRemove) {
        localStorage.removeItem(k);
      }
    } catch (_) {}

    try {
      sessionStorage.clear();
    } catch (_) {}

    // Notify other open tabs immediately
    try {
      const channel = new BroadcastChannel(siteConfig.storageKeys.authSyncChannel);
      channel.postMessage({ type: "LOGOUT" });
      channel.close();
    } catch (_) {}
  } finally {
    window.location.replace("/login?loggedOut=1");
  }
}
