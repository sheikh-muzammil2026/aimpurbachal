"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers as nextHeaders } from "next/headers";
import {
  expressGet,
  expressMutate,
  getExpressBaseUrl,
  getServerAuthUser,
} from "@/lib/expressApi";
import { resolveRevalidationTargets } from "@/lib/cacheRevalidation";

/**
 * Normalizes raw client paths or full URLs into clean Express API relative paths.
 */
function normalizeExpressPath(rawUrl) {
  let clean = String(rawUrl || "").trim();

  // Strip scheme + host if a full URL was supplied
  if (/^https?:\/\//i.test(clean)) {
    try {
      const parsed = new URL(clean);
      clean = `${parsed.pathname}${parsed.search}`;
    } catch (_) {}
  }

  if (!clean.startsWith("/")) {
    clean = `/${clean}`;
  }

  // Normalize legacy Next.js API paths onto Express equivalents
  if (clean === "/api/chat") return "/api/assistant/chat";
  if (clean === "/api/fatwa-assistant") return "/api/assistant/fatwa";

  if (clean.startsWith("/api/parent-feedback?")) {
    const qs = clean.slice("/api/parent-feedback?".length);
    const params = new URLSearchParams(qs);
    const mode = params.get("mode");
    if (mode === "meta") {
      return "/api/parent-feedback/meta";
    }
    if (mode === "lookup") {
      params.delete("mode");
      const rest = params.toString();
      return rest
        ? `/api/parent-feedback/lookup?${rest}`
        : "/api/parent-feedback/lookup";
    }
  }

  return clean;
}

/**
 * Core Server Action: executes an Express API request strictly on the Next.js server
 * and immediately invalidates affected Next.js Data Cache tags (updateTag) & routes (revalidatePath)
 * on successful mutations.
 */
export async function executeExpressAction({
  url,
  method = "GET",
  body = undefined,
  headers = {},
  revalidatePaths = [],
  revalidateTags = [],
} = {}) {
  const upperMethod = String(method || "GET").toUpperCase();
  const normalizedPath = normalizeExpressPath(url);

  const sessionUser = await getServerAuthUser();
  const mergedUser = {
    ...(sessionUser || {}),
    email:
      sessionUser?.email ||
      headers?.["x-user-email"] ||
      headers?.["X-User-Email"] ||
      undefined,
    role:
      sessionUser?.role ||
      headers?.["x-user-role"] ||
      headers?.["X-User-Role"] ||
      undefined,
  };

  let parsedBody = body;
  if (typeof body === "string") {
    try {
      parsedBody = JSON.parse(body);
    } catch {
      parsedBody = body;
    }
  }

  let payload;
  if (upperMethod === "GET" || upperMethod === "HEAD") {
    payload = await expressGet(normalizedPath, {
      user: mergedUser.email ? mergedUser : null,
      cache: "no-store",
    });
  } else {
    payload = await expressMutate(normalizedPath, {
      method: upperMethod,
      body: parsedBody,
      user: mergedUser.email ? mergedUser : null,
    });

    if (payload?.success !== false) {
      const resolved = resolveRevalidationTargets(normalizedPath);
      const targetTags = new Set([
        ...resolved.tags,
        ...(Array.isArray(revalidateTags) ? revalidateTags : []),
      ]);
      const targetPaths = new Set([
        ...resolved.paths,
        ...(Array.isArray(revalidatePaths) ? revalidatePaths : []),
      ]);

      // Immediate read-your-own-writes tag invalidation (Next.js 16 updateTag)
      for (const tag of targetTags) {
        if (typeof tag === "string" && tag.trim().length > 0 && tag.length <= 256) {
          try {
            updateTag(tag.trim());
          } catch (_) {}
        }
      }

      // Route-level Full Route Cache & Client Router Cache invalidation
      for (const p of targetPaths) {
        try {
          revalidatePath(p);
        } catch (_) {}
      }
    }
  }

  const status =
    typeof payload?.status === "number"
      ? payload.status
      : payload?.success === false
        ? 400
        : 200;

  return {
    ok: status >= 200 && status < 300 && payload?.success !== false,
    status,
    payload: payload ?? { success: false, message: "No response from server" },
  };
}

const ALLOWED_UPLOAD_PATHS = new Set(["/api/upload", "/api/upload/admission"]);

function resolveUploadPath(rawTarget) {
  let clean = String(rawTarget || "/api/upload").trim();
  if (/^https?:\/\//i.test(clean)) {
    try {
      clean = new URL(clean).pathname;
    } catch (_) {
      clean = "/api/upload";
    }
  }
  clean = clean.split("?")[0];
  if (!clean.startsWith("/")) {
    clean = `/${clean}`;
  }
  return ALLOWED_UPLOAD_PATHS.has(clean) ? clean : "/api/upload";
}

/**
 * Server Action for image uploads — forwards multipart FormData to our Express
 * backend (`/api/upload` or `/api/upload/admission`) which handles dual-provider
 * upload (ImgBB primary + Cloudinary fallback) with all API secrets kept strictly
 * on the backend.
 */
export async function uploadImageAction(formData, targetPath = "/api/upload") {
  try {
    const uploadPath = resolveUploadPath(targetPath);
    const expressUrl = `${getExpressBaseUrl()}${uploadPath}`;
    const forwardHeaders = {
      Accept: "application/json",
    };

    // Forward client IP for public admission upload rate limiting
    try {
      const incomingHeaders = await nextHeaders();
      const forwardedFor = incomingHeaders.get("x-forwarded-for");
      const realIp = incomingHeaders.get("x-real-ip");
      if (forwardedFor) {
        forwardHeaders["x-forwarded-for"] = forwardedFor;
      } else if (realIp) {
        forwardHeaders["x-forwarded-for"] = realIp;
      }
    } catch (_) {}

    // Attach verified session identity headers for authenticated uploads
    if (uploadPath === "/api/upload") {
      const sessionUser = await getServerAuthUser();
      if (sessionUser?.email) {
        forwardHeaders["x-user-email"] = sessionUser.email;
      }
      if (sessionUser?.role) {
        forwardHeaders["x-user-role"] = String(sessionUser.role).toLowerCase();
      }
      if (sessionUser?.id || sessionUser?._id) {
        forwardHeaders["x-user-id"] = String(sessionUser.id || sessionUser._id);
      }
      if (sessionUser?.studentId) {
        forwardHeaders["x-student-id"] = String(sessionUser.studentId);
      }
    }

    const res = await fetch(expressUrl, {
      method: "POST",
      headers: forwardHeaders,
      body: formData,
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });

    const payload = await res.json().catch(() => ({}));
    return {
      ok: res.ok && payload?.success !== false,
      status: res.status,
      payload,
    };
  } catch (error) {
    console.error("uploadImageAction error:", error?.message || error);
    return {
      ok: false,
      status: 503,
      payload: {
        success: false,
        message: "ছবি আপলোড করতে সার্ভারে সমস্যা হয়েছে।",
      },
    };
  }
}
