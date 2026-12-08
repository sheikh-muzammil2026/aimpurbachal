/**
 * Lightweight plain-JS in-memory Stale-While-Revalidate (SWR) cache for client GET requests.
 * Provides:
 *  - 3-Tier route TTLs (Tier A static/config, Tier B user/profile, Tier C dynamic tables)
 *  - In-flight request deduplication (prevents duplicate queued Server Actions)
 *  - Domain-aware automatic invalidation on mutations (POST/PUT/PATCH/DELETE)
 *  - Bounded LRU eviction (max 150 entries)
 */

const MAX_CACHE_ENTRIES = 150;
const cacheStore = new Map();
const inFlightStore = new Map();

export function normalizeCacheKey(rawUrl) {
  let clean = String(rawUrl || "").trim();
  if (/^https?:\/\//i.test(clean)) {
    try {
      const parsed = new URL(clean);
      clean = `${parsed.pathname}${parsed.search}`;
    } catch (_) {}
  }
  if (!clean.startsWith("/")) {
    clean = `/${clean}`;
  }
  try {
    const parsed = new URL(clean, "http://local.cache");
    const sortedParams = new URLSearchParams(
      Array.from(parsed.searchParams.entries()).sort(([a], [b]) =>
        a.localeCompare(b),
      ),
    );
    const qs = sortedParams.toString();
    return qs ? `${parsed.pathname}?${qs}` : parsed.pathname;
  } catch {
    return clean;
  }
}

export function resolveCachePolicy(normalizedKey) {
  const path = normalizedKey.split("?")[0].toLowerCase();

  // Never cache auth endpoints or interactive AI endpoints
  if (
    path.startsWith("/api/auth") ||
    path.startsWith("/api/assistant") ||
    path.startsWith("/api/chat") ||
    path.startsWith("/api/fatwa")
  ) {
    return { freshMs: 0, staleMs: 0 };
  }

  // Tier A: Static / Semi-static institutional reference data
  if (
    path.includes("/finance/categories") ||
    path.includes("/finance/funds") ||
    path.includes("/syllabus") ||
    path.includes("/admit-cards/exams") ||
    path.includes("/off-days") ||
    path.includes("/admission-settings") ||
    path.includes("/parent-feedback/meta") ||
    path === "/api/faculty" ||
    path === "/api/teachers" ||
    path === "/api/staffs"
  ) {
    return { freshMs: 120 * 1000, staleMs: 300 * 1000 };
  }

  // Tier B: User / Profile scoped data
  if (path.includes("/api/user/me") || path.includes("/api/teacher/profile/")) {
    return { freshMs: 30 * 1000, staleMs: 120 * 1000 };
  }

  // Tier C: Dynamic dashboard tables & reports
  return { freshMs: 15 * 1000, staleMs: 60 * 1000 };
}

function setBoundedEntry(key, value) {
  if (cacheStore.has(key)) {
    cacheStore.delete(key);
  } else if (cacheStore.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cacheStore.keys().next().value;
    if (oldestKey !== undefined) {
      cacheStore.delete(oldestKey);
    }
  }
  cacheStore.set(key, value);
}

export function getCachedResult(key) {
  const entry = cacheStore.get(key);
  if (!entry) return null;

  const age = Date.now() - entry.timestamp;
  if (age <= entry.freshMs) {
    return { status: "fresh", result: entry.result };
  }
  if (age <= entry.staleMs) {
    return { status: "stale", result: entry.result };
  }

  cacheStore.delete(key);
  return null;
}

export function setCachedResult(key, result, policy) {
  if (!policy || policy.staleMs <= 0) return;
  if (!result?.ok) return;
  setBoundedEntry(key, {
    result,
    timestamp: Date.now(),
    freshMs: policy.freshMs,
    staleMs: policy.staleMs,
  });
}

export function getInFlight(key) {
  return inFlightStore.get(key) || null;
}

export function setInFlight(key, promise) {
  inFlightStore.set(key, promise);
  promise.finally(() => {
    if (inFlightStore.get(key) === promise) {
      inFlightStore.delete(key);
    }
  });
}

export function primeClientCache(rawUrl, payload, status = 200) {
  if (payload === undefined || payload === null) return;
  const key = normalizeCacheKey(rawUrl);
  const policy = resolveCachePolicy(key);
  if (policy.staleMs <= 0) return;
  setCachedResult(
    key,
    { ok: status >= 200 && status < 300, status, payload },
    policy,
  );
}

export function clearCacheByPrefix(prefixes = []) {
  if (!Array.isArray(prefixes) || prefixes.length === 0) return;
  for (const key of Array.from(cacheStore.keys())) {
    const lowerKey = key.toLowerCase();
    if (prefixes.some((p) => lowerKey.includes(p))) {
      cacheStore.delete(key);
    }
  }
}

export function invalidateClientCacheForMutation(rawUrl) {
  const path = normalizeCacheKey(rawUrl).split("?")[0].toLowerCase();
  const prefixes = new Set();

  if (path.includes("/notices")) {
    prefixes.add("/notices");
    prefixes.add("/admin/dashboard-summary");
  }
  if (path.includes("/gallery")) {
    prefixes.add("/gallery");
  }
  if (path.includes("/admission")) {
    prefixes.add("/admission");
    prefixes.add("/students");
    prefixes.add("/admin/dashboard-summary");
  }
  if (path.includes("/students")) {
    prefixes.add("/students");
    prefixes.add("/admin/dashboard-summary");
  }
  if (path.includes("/finance")) {
    prefixes.add("/finance");
    prefixes.add("/admin/dashboard-summary");
  }
  if (path.includes("/marks") || path.includes("/results")) {
    prefixes.add("/marks");
    prefixes.add("/results");
    prefixes.add("/admin/dashboard-summary");
  }
  if (
    path.includes("/seat-plan") ||
    path.includes("/admit-card") ||
    path.includes("/exams")
  ) {
    prefixes.add("/seat-plan");
    prefixes.add("/admit-card");
    prefixes.add("/exams");
    prefixes.add("/routine");
  }
  if (path.includes("/routine")) {
    prefixes.add("/routine");
  }
  if (path.includes("/syllabus")) {
    prefixes.add("/syllabus");
  }
  if (path.includes("/off-days")) {
    prefixes.add("/off-days");
    prefixes.add("/attendance");
  }
  if (path.includes("/teacher") || path.includes("/attendance")) {
    prefixes.add("/teacher");
    prefixes.add("/faculty");
    prefixes.add("/attendance");
    prefixes.add("/user/me");
    prefixes.add("/admin/dashboard-summary");
  }
  if (path.includes("/staff")) {
    prefixes.add("/staff");
    prefixes.add("/admin/dashboard-summary");
  }
  if (path.includes("/parent")) {
    prefixes.add("/parent");
  }
  if (path.includes("/admin/users") || path.includes("/user/")) {
    prefixes.add("/user/");
    prefixes.add("/admin/users");
    prefixes.add("/teacher");
    prefixes.add("/faculty");
  }

  // Fallback: invalidate same base segment if no rule matched
  if (prefixes.size === 0) {
    const segments = path.split("/").filter(Boolean);
    if (segments.length >= 2) {
      prefixes.add(`/${segments[0]}/${segments[1]}`);
    } else {
      cacheStore.clear();
      return;
    }
  }

  clearCacheByPrefix(Array.from(prefixes));
}

export function clearAllClientCache() {
  cacheStore.clear();
}

// Automatically clear user/teacher cache when cross-tab profile or role changes occur
if (typeof window !== "undefined") {
  try {
    const channel = new BroadcastChannel("aim-auth-sync");
    channel.onmessage = (event) => {
      const type = event?.data?.type;
      if (
        type === "PROFILE_UPDATED" ||
        type === "PERMISSIONS_UPDATED" ||
        type === "ROLE_UPDATED"
      ) {
        clearCacheByPrefix(["/user/", "/teacher", "/faculty", "/admin/users"]);
      }
    };
  } catch (_) {}
}
