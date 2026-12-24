import siteConfig from "@/config/siteConfig";

/**
 * Resolves the canonical public origin for QR verification links.
 * Deterministic across SSR and client when NEXT_PUBLIC_SITE_URL is set.
 */
export function getVerificationOrigin() {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL || "";

  if (envUrl && /^https?:\/\//i.test(envUrl.trim())) {
    return envUrl.trim().replace(/\/+$/, "");
  }

  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, "");
  }

  if (siteConfig.contacts?.website) {
    return String(siteConfig.contacts.website).replace(/\/+$/, "");
  }

  if (siteConfig.contacts?.domain) {
    return `https://${String(siteConfig.contacts.domain)
      .replace(/^https?:\/\//i, "")
      .replace(/\/+$/, "")}`;
  }

  return siteConfig.seo?.siteUrl || "";
}

/**
 * Builds a relative public verification path: /verify/:type/:encodedCode
 */
export function buildVerifyPath(type, code) {
  const safeType = encodeURIComponent(
    String(type || "student").trim().toLowerCase(),
  );
  const safeCode = encodeURIComponent(String(code || "").trim());
  return `/verify/${safeType}/${safeCode}`;
}

/**
 * Builds the full live public verification URL for QR codes.
 */
export function buildVerifyUrl(type, code) {
  const cleanCode = String(code || "").trim();
  const origin = getVerificationOrigin();
  if (!cleanCode) return `${origin}/verify`;
  return `${origin}${buildVerifyPath(type, cleanCode)}`;
}
