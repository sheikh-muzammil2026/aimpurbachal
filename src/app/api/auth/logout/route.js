import { NextResponse } from "next/server";
import { auth, invalidateSessionByToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

const AUTH_COOKIE_NAMES = [
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
  "better-auth.session_data",
  "__Secure-better-auth.session_data",
  "better-auth.dont_remember",
  "__Secure-better-auth.dont_remember",
];

function getRootDomainCandidate(hostname) {
  const cleanHost = String(hostname || "").trim().toLowerCase();
  if (
    !cleanHost ||
    cleanHost === "localhost" ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(cleanHost)
  ) {
    return null;
  }
  const parts = cleanHost.split(".").filter(Boolean);
  if (parts.length < 2) return null;
  return `.${parts.slice(-2).join(".")}`;
}

/**
 * POST /api/auth/logout
 * 1. Invokes Better Auth server-side signOut.
 * 2. Explicitly deletes the session document in MongoDB so stale cookies cannot revalidate.
 * 3. Expires every Better Auth session & cookie-cache cookie across host & apex domain variants.
 */
export async function POST(request) {
  const tokenCookie =
    request.cookies.get("__Secure-better-auth.session_token")?.value ||
    request.cookies.get("better-auth.session_token")?.value ||
    "";

  let betterAuthSetCookies = [];

  try {
    const signOutRes = await auth.api.signOut({
      headers: request.headers,
      asResponse: true,
    });
    if (signOutRes?.headers) {
      betterAuthSetCookies =
        typeof signOutRes.headers.getSetCookie === "function"
          ? signOutRes.headers.getSetCookie()
          : signOutRes.headers.get("set-cookie")
            ? [signOutRes.headers.get("set-cookie")]
            : [];
    }
  } catch (err) {
    console.error("Better Auth signOut warning:", err?.message || err);
  }

  // Always invalidate session directly in MongoDB even if signOut failed or cookie was stale
  if (tokenCookie) {
    await invalidateSessionByToken(tokenCookie);
  }

  const response = NextResponse.json(
    { success: true, message: "সফলভাবে লগআউট সম্পন্ন হয়েছে।" },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    },
  );

  for (const rawCookie of betterAuthSetCookies) {
    if (rawCookie) {
      response.headers.append("Set-Cookie", rawCookie);
    }
  }

  const forwardedProto = request.headers.get("x-forwarded-proto") || "";
  const isHttps =
    request.nextUrl?.protocol === "https:" ||
    forwardedProto.split(",")[0].trim().toLowerCase() === "https";
  const hostHeader =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    request.nextUrl?.hostname ||
    "";
  const hostname = hostHeader.split(":")[0].trim().toLowerCase();
  const rootDomain = getRootDomainCandidate(hostname);

  // Explicitly clear every possible Better Auth cookie variant (host-only + domain-scoped)
  for (const name of AUTH_COOKIE_NAMES) {
    const mustBeSecure = name.startsWith("__Secure-") || isHttps;

    // 1. Host-only clear (matches Better Auth default cookie attributes)
    response.cookies.set({
      name,
      value: "",
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: mustBeSecure,
      maxAge: 0,
      expires: new Date(0),
    });

    // 2. Also append domain-scoped clear header if running on production apex/www domain
    if (rootDomain) {
      const domainParts = [
        `${name}=`,
        "Path=/",
        `Domain=${rootDomain}`,
        "Max-Age=0",
        "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
        "HttpOnly",
        "SameSite=Lax",
      ];
      if (mustBeSecure) {
        domainParts.push("Secure");
      }
      response.headers.append("Set-Cookie", domainParts.join("; "));
    }
  }

  return response;
}
