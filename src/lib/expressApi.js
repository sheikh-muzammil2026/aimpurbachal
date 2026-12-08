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
 * Wrapped in React.cache() so layout.js + page.jsx deduplicate auth within a single render.
 */
export const getServerAuthUser = cache(async () => {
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
 * Retrieves the live user record (merged with synced image & permissions) on the server,
 * deduplicated per request via React.cache() and tag-cached for 60s across navigations
 * (immediately expired via updateTag("user-profile") on profile/role/permission mutations).
 */
export const getServerLiveUser = cache(async () => {
  const sessionUser = await getServerAuthUser();
  if (!sessionUser?.email) return sessionUser;

  const emailLower = String(sessionUser.email).trim().toLowerCase();
  const meRes = await expressGet("/api/user/me", {
    params: { email: sessionUser.email },
    user: sessionUser,
    revalidate: 60,
    tags: ["user-profile", `user-${emailLower}`],
    fallback: null,
  });

  if (meRes?.success && meRes?.user) {
    return {
      ...sessionUser,
      ...meRes.user,
    };
  }
  return sessionUser;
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
  return merged;
}

/**
 * Appends query parameters cleanly onto an Express API path.
 */
function buildUrl(path, params) {
  const base = getExpressBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${base}${normalizedPath}`);

  if (params && typeof params === "object") {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

/**
 * Server-only GET helper for Next.js Server Components.
 * Supports Next.js fetch caching (`revalidate`, `tags`, or `cache: "no-store"`).
 */
export async function expressGet(
  path,
  {
    params,
    revalidate,
    tags,
    cache = "no-store",
    user = null,
    withAuth = false,
    timeoutMs = 10000,
    fallback = null,
  } = {}
) {
  const activeUser = user || (withAuth ? await getServerAuthUser() : null);
  const url = buildUrl(path, params);

  const fetchOptions = {
    method: "GET",
    headers: buildHeaders(activeUser),
  };

  if (typeof revalidate === "number" || (Array.isArray(tags) && tags.length > 0)) {
    fetchOptions.next = {};
    if (typeof revalidate === "number") fetchOptions.next.revalidate = revalidate;
    if (Array.isArray(tags) && tags.length > 0) fetchOptions.next.tags = tags;
  } else {
    fetchOptions.cache = cache;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  fetchOptions.signal = controller.signal;

  try {
    const res = await fetch(url, fetchOptions);
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return fallback !== null
        ? fallback
        : {
            success: false,
            status: res.status,
            message: data?.message || data?.error || `Request failed (${res.status})`,
            data: null,
          };
    }
    return data;
  } catch (error) {
    console.error(`expressGet error [${path}]:`, error?.message || error);
    return fallback !== null
      ? fallback
      : {
          success: false,
          status: 503,
          message: "ব্যাকএন্ড সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি।",
          data: null,
        };
  } finally {
    clearTimeout(timer);
  }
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
  } = {}
) {
  const activeUser = user || (withAuth ? await getServerAuthUser() : null);
  const url = buildUrl(path, params);

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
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
        message: data?.message || data?.error || `Request failed (${res.status})`,
        ...data,
      };
    }
    return {
      success: true,
      status: res.status,
      ...data,
    };
  } catch (error) {
    console.error(`expressMutate error [${method} ${path}]:`, error?.message || error);
    return {
      success: false,
      status: 503,
      message: "সার্ভারে অনুরোধ পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।",
    };
  } finally {
    clearTimeout(timer);
  }
}
