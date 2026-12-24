"use client";

import { useCallback, useEffect } from "react";

/**
 * Lightweight leaf Client Component for smooth hash-anchor scrolling on
 * Server Component pages (avoids marking entire page trees as "use client").
 */
export default function HashScrollHandler({
  topHashes = [],
  legacyAliases = {},
}) {
  const topHashKey = topHashes.join(",");
  const aliasKey = JSON.stringify(legacyAliases);

  const scrollToHash = useCallback(
    (targetHash) => {
      if (typeof window === "undefined") return;
      const rawHash =
        typeof targetHash === "string" ? targetHash : window.location.hash;
      if (!rawHash) return;

      const cleanId = rawHash.replace(/^#/, "");
      const aliases = JSON.parse(aliasKey);
      const topSet = new Set(topHashKey ? topHashKey.split(",") : []);
      const resolvedId = aliases[cleanId] || cleanId;

      if (topSet.has(cleanId) || topSet.has(resolvedId)) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      const element = document.getElementById(resolvedId);
      if (element) {
        requestAnimationFrame(() => {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
    },
    [topHashKey, aliasKey],
  );

  useEffect(() => {
    scrollToHash();
    const timer = setTimeout(() => scrollToHash(), 250);
    const onHashChange = () => scrollToHash();
    window.addEventListener("hashchange", onHashChange);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [scrollToHash]);

  return null;
}
