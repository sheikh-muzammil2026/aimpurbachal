"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { parseProfileSyncStorageEvent } from "@/lib/profileSync";

const DashboardUserContext = createContext({
  user: null,
});

/**
 * Tier B Session/User Context hydrated once in dashboard/layout.js
 * and kept live across navigations via cross-tab PROFILE_UPDATED broadcasts.
 */
export function DashboardUserProvider({ initialUser = null, children }) {
  const baseKey = `${initialUser?.email || ""}|${initialUser?.image || ""}|${initialUser?.name || ""}|${initialUser?.role || ""}`;
  const [optimisticPatch, setOptimisticPatch] = useState(null);

  useEffect(() => {
    const applyPatch = (payload) => {
      if (!payload || payload.type !== "PROFILE_UPDATED") return;
      const currentEmail = String(initialUser?.email || "").trim().toLowerCase();
      if (payload.email && currentEmail && payload.email !== currentEmail) {
        return;
      }
      setOptimisticPatch((prev) => ({
        ...(prev && prev.baseKey === baseKey ? prev : {}),
        baseKey,
        ...(payload.image !== undefined ? { image: payload.image } : {}),
        ...(payload.name !== undefined ? { name: payload.name } : {}),
      }));
    };

    let channel;
    try {
      channel = new BroadcastChannel("aim-auth-sync");
      channel.onmessage = (event) => applyPatch(event.data);
    } catch (_) {}

    const handleCustom = (event) => applyPatch(event?.detail);
    const handleStorage = (event) =>
      applyPatch(parseProfileSyncStorageEvent(event));

    window.addEventListener("aim-auth-sync", handleCustom);
    window.addEventListener("storage", handleStorage);

    return () => {
      if (channel) channel.close();
      window.removeEventListener("aim-auth-sync", handleCustom);
      window.removeEventListener("storage", handleStorage);
    };
  }, [initialUser?.email, baseKey]);

  const activePatch =
    optimisticPatch && optimisticPatch.baseKey === baseKey
      ? optimisticPatch
      : null;

  const user = initialUser
    ? {
        ...initialUser,
        ...(activePatch
          ? {
              ...(activePatch.image !== undefined
                ? { image: activePatch.image }
                : {}),
              ...(activePatch.name !== undefined
                ? { name: activePatch.name }
                : {}),
            }
          : {}),
      }
    : null;

  return (
    <DashboardUserContext.Provider value={{ user }}>
      {children}
    </DashboardUserContext.Provider>
  );
}

export function useDashboardUser() {
  return useContext(DashboardUserContext);
}
