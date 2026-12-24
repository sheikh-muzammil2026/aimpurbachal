import crypto from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { resolveRevalidationTargets } from "@/lib/cacheRevalidation";
import { CACHE_TAGS } from "@/lib/serverData";

function safeCompareSecret(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(String(provided), "utf8");
  const b = Buffer.from(String(expected), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function authorizeRevalidateRequest(request) {
  const configuredSecret = process.env.REVALIDATE_SECRET;
  const headerSecret =
    request.headers.get("x-revalidate-secret") ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ||
    "";

  if (configuredSecret && safeCompareSecret(headerSecret, configuredSecret)) {
    return { authorized: true, source: "secret" };
  }

  // Fallback: allow authenticated admin/superadmin session
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    const role = String(session?.user?.role || "").toLowerCase();
    if (role === "admin" || role === "superadmin" || role === "super_admin") {
      return { authorized: true, source: "admin-session" };
    }
  } catch (_) {}

  return { authorized: false, missingSecretConfig: !configuredSecret && Boolean(headerSecret) };
}

/**
 * On-demand cache revalidation webhook for Express.js backend & admin tools.
 *
 * Usage from Express backend after DB writes:
 *   POST /api/revalidate
 *   Headers: { "x-revalidate-secret": process.env.REVALIDATE_SECRET, "Content-Type": "application/json" }
 *   Body: {
 *     "apiPath": "/api/notices",         // optional: auto-resolves mapped tags & paths
 *     "tags": ["notices", "ticker"],     // optional: explicit tags to expire
 *     "paths": ["/", "/notices"],        // optional: explicit routes to revalidate
 *     "mode": "immediate" | "swr"        // default: "immediate" ({ expire: 0 })
 *   }
 */
export async function POST(request) {
  const authCheck = await authorizeRevalidateRequest(request);
  if (!authCheck.authorized) {
    return NextResponse.json(
      {
        revalidated: false,
        message: authCheck.missingSecretConfig
          ? "REVALIDATE_SECRET is not configured on the Next.js server."
          : "Unauthorized revalidation request.",
      },
      { status: authCheck.missingSecretConfig ? 500 : 401 },
    );
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const { apiPath, tags = [], paths = [], mode = "immediate", all = false } = body || {};

  const targetTags = new Set();
  const targetPaths = new Set();

  if (all === true) {
    Object.values(CACHE_TAGS).forEach((t) => targetTags.add(t));
    targetPaths.add("/");
  }

  if (typeof apiPath === "string" && apiPath.trim()) {
    const resolved = resolveRevalidationTargets(apiPath);
    resolved.tags.forEach((t) => targetTags.add(t));
    resolved.paths.forEach((p) => targetPaths.add(p));
  }

  if (Array.isArray(tags)) {
    for (const tag of tags) {
      if (typeof tag === "string" && tag.trim() && tag.trim().length <= 256) {
        targetTags.add(tag.trim());
      }
    }
  }

  if (Array.isArray(paths)) {
    for (const p of paths) {
      if (typeof p === "string" && p.startsWith("/")) {
        targetPaths.add(p);
      }
    }
  }

  if (targetTags.size === 0 && targetPaths.size === 0) {
    return NextResponse.json(
      {
        revalidated: false,
        message: "Provide at least one of `apiPath`, `tags`, `paths`, or `all: true`.",
      },
      { status: 400 },
    );
  }

  // Next.js 16 two-argument revalidateTag signature:
  // - { expire: 0 } for immediate expiration on webhook writes
  // - "max" for stale-while-revalidate when mode === "swr"
  const profile = mode === "swr" ? "max" : { expire: 0 };

  const revalidatedTags = [];
  for (const tag of targetTags) {
    revalidateTag(tag, profile);
    revalidatedTags.push(tag);
  }

  const revalidatedPaths = [];
  for (const p of targetPaths) {
    revalidatePath(p);
    revalidatedPaths.push(p);
  }

  return NextResponse.json({
    revalidated: true,
    mode: mode === "swr" ? "swr" : "immediate",
    tags: revalidatedTags,
    paths: revalidatedPaths,
    timestamp: Date.now(),
  });
}
