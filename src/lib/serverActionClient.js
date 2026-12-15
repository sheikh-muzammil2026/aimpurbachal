import {
  executeExpressAction,
  uploadImageAction,
} from "@/actions/expressAction";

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

  // Route external ImgBB uploads through the dedicated server upload action
  if (/^https?:\/\/api\.imgbb\.com\//i.test(rawUrl) || body instanceof FormData) {
    const uploadResult = await uploadImageAction(
      body,
      /^https?:\/\/api\.imgbb\.com\//i.test(rawUrl) ? rawUrl : null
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
}
