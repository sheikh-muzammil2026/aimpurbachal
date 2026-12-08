import {
  executeExpressAction,
  uploadImageAction,
} from "@/actions/expressAction";
import {
  normalizeCacheKey,
  resolveCachePolicy,
  getCachedResult,
  setCachedResult,
  getInFlight,
  setInFlight,
  invalidateClientCacheForMutation,
} from "@/lib/clientDataCache";

function toResponseObject(actionResult) {
  return {
    ok: actionResult.ok,
    status: actionResult.status,
    json: async () => actionResult.payload,
    text: async () => JSON.stringify(actionResult.payload),
  };
}

/**
 * Client-side Server Action dispatcher (delegates strictly to "use server" actions).
 * - Deduplicates concurrent identical GET calls and serves fast 3-Tier SWR responses from memory.
 * - Automatically invalidates matching client cache entries + triggers Next.js revalidatePath/updateTag on mutations.
 * - Returns a standard Response-compatible object (`ok`, `status`, `json()`, `text()`).
 */
export async function serverRequest(url, options = {}) {
  const rawUrl = String(url || "");
  const method = String(options?.method || "GET").toUpperCase();
  const body = options?.body;
  const headers = options?.headers || {};

  // Route external ImgBB uploads through the dedicated server upload action
  if (/^https?:\/\/api\.imgbb\.com\//i.test(rawUrl) || body instanceof FormData) {
    const uploadResult = await uploadImageAction(
      body,
      /^https?:\/\/api\.imgbb\.com\//i.test(rawUrl) ? rawUrl : null,
    );
    return toResponseObject(uploadResult);
  }

  const isReadMethod = method === "GET" || method === "HEAD";
  const bypassCache =
    options?.cache === "no-store" || options?.fresh === true;

  if (isReadMethod && !bypassCache) {
    const cacheKey = normalizeCacheKey(rawUrl);
    const policy = resolveCachePolicy(cacheKey);

    if (policy.staleMs > 0) {
      const hit = getCachedResult(cacheKey);

      const fetchAndCache = () => {
        const existingPromise = getInFlight(cacheKey);
        if (existingPromise) return existingPromise;

        const networkPromise = executeExpressAction({
          url: rawUrl,
          method,
          headers,
        }).then((res) => {
          setCachedResult(cacheKey, res, policy);
          return res;
        });

        setInFlight(cacheKey, networkPromise);
        return networkPromise;
      };

      if (hit?.status === "fresh") {
        return toResponseObject(hit.result);
      }

      if (hit?.status === "stale") {
        // Stale-while-revalidate: serve immediately and refresh quietly in background
        fetchAndCache().catch(() => {});
        return toResponseObject(hit.result);
      }

      const freshResult = await fetchAndCache();
      return toResponseObject(freshResult);
    }
  }

  const actionResult = await executeExpressAction({
    url: rawUrl,
    method,
    body,
    headers,
    revalidatePaths: options?.revalidatePaths,
  });

  if (!isReadMethod && actionResult.ok) {
    invalidateClientCacheForMutation(rawUrl);
  }

  return toResponseObject(actionResult);
}
