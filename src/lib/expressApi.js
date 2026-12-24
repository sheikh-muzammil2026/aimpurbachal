import { cache } from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

/**
 * Resolves the Express backend base URL on the server.
 * Eliminates inconsistent localhost:5000 vs 8000 fallbacks across pages.
 */
export function getExpressBaseUrl() {
  const raw =
    process.env.EXPRESS_API_URL ||
    process.env.SERVER_API_URL ||
    process.env.NEXT_PUBLIC_SERVER_API ||
    "http://localhost:8000";
  return raw.replace(/\/$/, "");
}

/**
 * Retrieves the currently authenticated user session on the Next.js server
 * (for Server Components & Server Actions).
 * Wrapped in React.cache() so Layout + Page + child Server Components share
 * a single session lookup per server request.
 */
export const getServerAuthUser = cache(async function getServerAuthUser() {
  try {
    const reqHeaders = await headers();
    const session = await auth.api.getSession({ headers: reqHeaders });
    return session?.user || null;
  } catch (err) {
    console.warn("getServerAuthUser warning:", err?.message || err);
    return null;
  }
});

/**
 * Builds standard request headers forwarded to the Express backend,
 * including verified user identity headers when available.
 */
function buildHeaders(user, extraHeaders = {}) {
  const merged = {
    Accept: "application/json",
    ...extraHeaders,
  };
  if (user?.email) {
    merged["x-user-email"] = user.email;
  }
  if (user?.role) {
    merged["x-user-role"] = String(user.role).toLowerCase();
  }
  if (user?.id || user?._id) {
    merged["x-user-id"] = String(user.id || user._id);
  }
  if (user?.studentId) {
    merged["x-student-id"] = String(user.studentId);
  }
  return merged;
}

/**
 * Appends query parameters cleanly onto an Express API path with deterministic key order
 * so identical queries always produce identical cache/memoization keys.
 */
function buildUrl(path, params) {
  const base = getExpressBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${base}${normalizedPath}`);

  if (params && typeof params === "object") {
    const sortedKeys = Object.keys(params).sort();
    for (const key of sortedKeys) {
      const value = params[key];
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

/**
 * Internal per-request deduplicated GET executor.
 * Intentionally omits AbortController.signal so Next.js 16 native fetch
 * Request Memoization & persistent Data Cache stay active.
 */
const memoizedExpressFetch = cache(
  async (
    url,
    userEmail,
    userRole,
    userId,
    studentId,
    cacheMode,
    revalidateKey,
    tagsKey,
  ) => {
    const user =
      userEmail || userRole || userId
        ? { email: userEmail, role: userRole, id: userId, studentId }
        : null;
    const fetchOptions = {
      method: "GET",
      headers: buildHeaders(user),
    };

    const hasRevalidate = revalidateKey !== "";
    const parsedTags = tagsKey ? tagsKey.split(",") : [];

    if (hasRevalidate || parsedTags.length > 0) {
      fetchOptions.next = {};
      if (hasRevalidate) {
        fetchOptions.next.revalidate = Number(revalidateKey);
      }
      if (parsedTags.length > 0) {
        fetchOptions.next.tags = parsedTags;
      }
    } else {
      fetchOptions.cache = cacheMode;
    }

    try {
      const res = await fetch(url, fetchOptions);
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        return {
          __ok: false,
          status: res.status,
          data,
        };
      }
      return {
        __ok: true,
        status: res.status,
        data,
      };
    } catch (error) {
      console.error(`expressGet error [${url}]:`, error?.message || error);
      return {
        __ok: false,
        status: 503,
        data: null,
        __networkError: true,
      };
    }
  },
);

/**
 * Server-only GET helper for Next.js Server Components.
 * Supports Next.js fetch caching (`revalidate`, `tags`, or `cache: "no-store"`),
 * plus automatic in-render deduplication via React.cache() and Next.js fetch memoization.
 */
export async function expressGet(
  path,
  {
    params,
    revalidate,
    tags,
    cache: cacheMode = "no-store",
    user = null,
    withAuth = false,
    fallback = null,
  } = {},
) {
  const activeUser = user || (withAuth ? await getServerAuthUser() : null);
  const url = buildUrl(path, params);

  const userEmail = activeUser?.email || "";
  const userRole = activeUser?.role ? String(activeUser.role).toLowerCase() : "";
  const userId = activeUser?.id || activeUser?._id ? String(activeUser.id || activeUser._id) : "";
  const studentId = activeUser?.studentId ? String(activeUser.studentId) : "";
  const revalidateKey = typeof revalidate === "number" ? String(revalidate) : "";
  const tagsKey =
    Array.isArray(tags) && tags.length > 0
      ? [...new Set(tags)].sort().join(",")
      : "";

  const result = await memoizedExpressFetch(
    url,
    userEmail,
    userRole,
    userId,
    studentId,
    cacheMode,
    revalidateKey,
    tagsKey,
  );

  if (!result.__ok) {
    if (fallback !== null) {
      return fallback;
    }
    if (result.__networkError) {
      return {
        success: false,
        status: 503,
        message: "ব্যাকএন্ড সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি।",
        data: null,
      };
    }
    return {
      success: false,
      status: result.status,
      message:
        result.data?.message ||
        result.data?.error ||
        `Request failed (${result.status})`,
      data: null,
    };
  }

  return result.data;
}

/**
 * Server-only mutation helper (POST / PUT / PATCH / DELETE) for Next.js Server Actions.
 */
export async function expressMutate(
  path,
  {
    method = "POST",
    body,
    params,
    user = null,
    withAuth = true,
    timeoutMs = 15000,
  } = {},
) {
  const activeUser = user || (withAuth ? await getServerAuthUser() : null);
  const url = buildUrl(path, params);

  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;
  const extraHeaders = isFormData ? {} : { "Content-Type": "application/json" };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method,
      headers: buildHeaders(activeUser, extraHeaders),
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
      cache: "no-store",
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        success: false,
        status: res.status,
        message:
          data?.message || data?.error || `Request failed (${res.status})`,
        ...data,
      };
    }
    return {
      success: true,
      status: res.status,
      ...data,
    };
  } catch (error) {
    console.error(
      `expressMutate error [${method} ${path}]:`,
      error?.message || error,
    );
    return {
      success: false,
      status: 503,
      message:
        "সার্ভারে অনুরোধ পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।",
    };
  } finally {
    clearTimeout(timer);
  }
}
