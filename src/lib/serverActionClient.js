import {
  executeExpressAction,
  uploadImageAction,
} from "@/actions/expressAction";
import siteConfig from "@/config/siteConfig";

const ACTION_RELOAD_KEY = siteConfig.storageKeys.actionSkewReloadKey;
const ACTION_RELOAD_COOLDOWN_MS = 10_000;

function isStaleDeploymentError(err) {
  const msg = String(err?.message || err || "");
  return (
    msg.includes("Failed to find Server Action") ||
    msg.includes("reading 'call'") ||
    msg.includes('reading "call"') ||
    msg.includes("ChunkLoadError") ||
    msg.includes("Loading chunk")
  );
}

function recoverFromDeploymentSkew() {
  if (typeof window === "undefined") return;
  try {
    const now = Date.now();
    const last = Number(sessionStorage.getItem(ACTION_RELOAD_KEY) || 0);
    if (now - last >= ACTION_RELOAD_COOLDOWN_MS) {
      sessionStorage.setItem(ACTION_RELOAD_KEY, String(now));
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
}

/**
 * Client-side Server Action dispatcher (delegates strictly to "use server" actions).
 * Invokes Next.js Server Actions which forward to Express and trigger revalidatePath().
 * Returns a standard Response-compatible object (`ok`, `status`, `json()`, `text()`).
 */
export async function serverRequest(url, options = {}) {
  const rawUrl = String(url || "");
  const method = String(options?.method || "GET").toUpperCase();
  const body = options?.body;
  const headers = options?.headers || {};

  try {
    // Route image uploads through the dedicated server upload action (Express backend)
    const isUploadRoute =
      /^(\/api\/upload(\/admission)?|https?:\/\/[^/]+\/api\/upload(\/admission)?)(\?.*)?$/i.test(
        rawUrl,
      );
    if (isUploadRoute || body instanceof FormData) {
      const uploadResult = await uploadImageAction(
        body,
        isUploadRoute ? rawUrl : "/api/upload",
      );
      return {
        ok: uploadResult.ok,
        status: uploadResult.status,
        json: async () => uploadResult.payload,
        text: async () => JSON.stringify(uploadResult.payload),
      };
    }

    const actionResult = await executeExpressAction({
      url: rawUrl,
      method,
      body,
      headers,
      revalidatePaths: options?.revalidatePaths,
      revalidateTags: options?.revalidateTags,
    });

    return {
      ok: actionResult.ok,
      status: actionResult.status,
      json: async () => actionResult.payload,
      text: async () => JSON.stringify(actionResult.payload),
    };
  } catch (err) {
    if (isStaleDeploymentError(err)) {
      recoverFromDeploymentSkew();
      const payload = {
        success: false,
        staleDeployment: true,
        message:
          "সিস্টেমের নতুন ভার্সন আপডেট হয়েছে। পেজটি রিফ্রেশ হচ্ছে, অনুগ্রহ করে আবার চেষ্টা করুন।",
      };
      return {
        ok: false,
        status: 409,
        json: async () => payload,
        text: async () => JSON.stringify(payload),
      };
    }
    throw err;
  }
}
