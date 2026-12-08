"use server";

import { revalidatePath, updateTag } from "next/cache";
import {
  expressGet,
  expressMutate,
  getServerAuthUser,
} from "@/lib/expressApi";

/**
 * Maps an Express API endpoint path to the Next.js routes that should be
 * revalidated after a successful mutation (POST / PUT / PATCH / DELETE).
 */
function resolveRevalidationPaths(apiPath) {
  const clean = String(apiPath || "").split("?")[0].toLowerCase();
  const paths = new Set();

  if (clean.includes("/notices")) {
    paths.add("/");
    paths.add("/notices");
    paths.add("/dashboard/admin");
    paths.add("/dashboard/admin/notice");
    paths.add("/dashboard/staff/notices");
    paths.add("/dashboard/parent/notices");
  }
  if (clean.includes("/gallery")) {
    paths.add("/");
    paths.add("/gallery");
    paths.add("/dashboard/shared/gallery");
    paths.add("/dashboard/shared/gallery/list");
  }
  if (clean.includes("/admission")) {
    paths.add("/admission");
    paths.add("/admission/form");
    paths.add("/dashboard/admin");
    paths.add("/dashboard/admin/admission");
    paths.add("/dashboard/admin/students-management");
  }
  if (clean.includes("/students")) {
    paths.add("/dashboard/admin");
    paths.add("/dashboard/admin/students-management");
    paths.add("/dashboard/admin/students-management/inactive");
    paths.add("/dashboard/admin/students-management/parents");
    paths.add("/dashboard/admin/students-management/id-card");
    paths.add("/dashboard/admin/students-management/certificates");
    paths.add("/dashboard/admin/students-management/attendance-report");
  }
  if (clean.includes("/finance")) {
    paths.add("/dashboard/admin");
    paths.add("/dashboard/accountant/finance");
    paths.add("/dashboard/accountant/finance/category-management");
  }
  if (clean.includes("/marks") || clean.includes("/results")) {
    paths.add("/results");
    paths.add("/dashboard/admin");
    paths.add("/dashboard/shared/academics/exam-results/results/input");
    paths.add("/dashboard/shared/academics/exam-results/results/class-wise-result");
    paths.add("/dashboard/shared/academics/exam-results/results/individual-result");
    paths.add("/dashboard/parent/results");
  }
  if (clean.includes("/seat-plan") || clean.includes("/admit-card") || clean.includes("/exams")) {
    paths.add("/dashboard/shared/academics/exam-results/exam/seat-plan/hall-map");
    paths.add("/dashboard/shared/academics/exam-results/exam/seat-plan/seat-entry");
    paths.add("/dashboard/shared/academics/exam-results/exam/seat-plan/seat-stickers");
    paths.add("/dashboard/shared/academics/exam-results/exam/seat-plan/Hall&Class-wise-summary");
    paths.add("/dashboard/shared/academics/exam-results/exam/admit-card");
  }
  if (clean.includes("/routine")) {
    paths.add("/academics/routine/class-wise");
    paths.add("/dashboard/shared/academics/exam-results/exam/routine");
    paths.add("/dashboard/parent/routines");
  }
  if (clean.includes("/syllabus")) {
    paths.add("/academics");
    paths.add("/dashboard/shared/academics/syllabus");
  }
  if (clean.includes("/teacher") || clean.includes("/attendance")) {
    paths.add("/");
    paths.add("/about");
    paths.add("/teachers");
    paths.add("/dashboard");
    paths.add("/dashboard/admin");
    paths.add("/dashboard/admin/teachers-management/attendance");
    paths.add("/dashboard/admin/teachers-management/teachers-id-card");
    paths.add("/dashboard/teacher");
    paths.add("/dashboard/teacher/teachers-attendance");
    paths.add("/dashboard/profile-settings");
  }
  if (clean.includes("/staff")) {
    paths.add("/about");
    paths.add("/staffs");
    paths.add("/dashboard/admin");
    paths.add("/dashboard/admin/staff-management");
    paths.add("/dashboard/admin/staff-management/attendance");
    paths.add("/dashboard/admin/staff-management/staff-id-card");
    paths.add("/dashboard/staff");
    paths.add("/dashboard/staff/attendance");
    paths.add("/dashboard/staff/id-card");
  }
  if (clean.includes("/parent-feedback")) {
    paths.add("/parent-feedback");
    paths.add("/dashboard/admin/parent-management");
  }
  if (clean.includes("/parent/")) {
    paths.add("/dashboard/parent");
    paths.add("/dashboard/parent/attendance");
    paths.add("/dashboard/parent/child-profile");
    paths.add("/dashboard/parent/notices");
    paths.add("/dashboard/parent/payments");
    paths.add("/dashboard/parent/results");
    paths.add("/dashboard/parent/routines");
  }
  if (clean.includes("/admin/users") || clean.includes("/user/")) {
    paths.add("/");
    paths.add("/about");
    paths.add("/teachers");
    paths.add("/dashboard");
    paths.add("/dashboard/admin/administration");
    paths.add("/dashboard/admin/teachers-management/teachers-id-card");
    paths.add("/dashboard/admin/teachers-management/attendance");
    paths.add("/dashboard/profile-settings");
    paths.add("/dashboard/teacher");
  }

  return Array.from(paths);
}

/**
 * Maps an Express API endpoint path to Next.js Data Cache tags to invalidate on mutation.
 * Uses Next.js 16 `updateTag` inside Server Actions for immediate read-your-own-writes consistency.
 */
function resolveRevalidationTags(apiPath, userEmail = "") {
  const clean = String(apiPath || "").split("?")[0].toLowerCase();
  const tags = new Set();

  if (clean.includes("/notices")) {
    tags.add("notices");
    tags.add("ticker");
    tags.add("admin-summary");
  }
  if (clean.includes("/gallery")) {
    tags.add("gallery");
  }
  if (clean.includes("/admission")) {
    tags.add("admission-settings");
    tags.add("students");
    tags.add("admin-summary");
  }
  if (clean.includes("/students")) {
    tags.add("students");
    tags.add("admin-summary");
  }
  if (clean.includes("/finance")) {
    tags.add("finance-categories");
    tags.add("finance-funds");
    tags.add("finance-summary");
    tags.add("admin-summary");
  }
  if (clean.includes("/marks") || clean.includes("/results")) {
    tags.add("results");
    tags.add("admin-summary");
  }
  if (clean.includes("/seat-plan") || clean.includes("/admit-card") || clean.includes("/exams")) {
    tags.add("exams");
    tags.add("routines");
  }
  if (clean.includes("/routine")) {
    tags.add("routines");
  }
  if (clean.includes("/syllabus")) {
    tags.add("syllabus");
  }
  if (clean.includes("/off-days")) {
    tags.add("off-days");
  }
  if (clean.includes("/teacher") || clean.includes("/attendance")) {
    tags.add("faculty");
    tags.add("teachers");
    tags.add("admin-summary");
    if (clean.includes("/teacher/profile") || clean.includes("/admin/teachers")) {
      tags.add("user-profile");
    }
  }
  if (clean.includes("/staff")) {
    tags.add("staff");
    tags.add("admin-summary");
  }
  if (clean.includes("/parent-feedback")) {
    tags.add("parent-feedback");
  }
  if (clean.includes("/admin/users") || clean.includes("/user/")) {
    tags.add("user-profile");
    tags.add("faculty");
    tags.add("teachers");
    if (userEmail) {
      tags.add(`user-${String(userEmail).trim().toLowerCase()}`);
    }
  }

  return Array.from(tags);
}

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
 * and revalidates affected Next.js routes on mutations.
 */
export async function executeExpressAction({
  url,
  method = "GET",
  body = undefined,
  headers = {},
  revalidatePaths = [],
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
      const targets = new Set([
        ...resolveRevalidationPaths(normalizedPath),
        ...(Array.isArray(revalidatePaths) ? revalidatePaths : []),
      ]);
      for (const p of targets) {
        try {
          revalidatePath(p);
        } catch (_) {}
      }
      const tagTargets = resolveRevalidationTags(
        normalizedPath,
        mergedUser?.email || parsedBody?.email || "",
      );
      for (const tag of tagTargets) {
        try {
          updateTag(tag);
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

/**
 * Server Action for external image uploads (ImgBB) so Client Components
 * NEVER call fetch() directly even for file uploads.
 */
export async function uploadImageAction(formData, customUploadUrl = null) {
  try {
    const apiKey =
      process.env.IMGBB_API_KEY || process.env.NEXT_PUBLIC_IMGBB_API_KEY;
    let targetUrl = `https://api.imgbb.com/1/upload?key=${apiKey || ""}`;
    if (customUploadUrl && /^https:\/\/api\.imgbb\.com\//i.test(customUploadUrl)) {
      try {
        const parsed = new URL(customUploadUrl);
        const keyParam = parsed.searchParams.get("key");
        if (keyParam && keyParam !== "undefined" && keyParam !== "null") {
          targetUrl = customUploadUrl;
        }
      } catch (_) {}
    }

    const res = await fetch(targetUrl, {
      method: "POST",
      body: formData,
      cache: "no-store",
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
      status: 500,
      payload: {
        success: false,
        message: "ছবি আপলোড করতে সার্ভারে সমস্যা হয়েছে।",
      },
    };
  }
}
