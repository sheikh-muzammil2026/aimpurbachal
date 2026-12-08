const AUTH_SYNC_CHANNEL = "aim-auth-sync";
const AUTH_SYNC_STORAGE_KEY = "aim-auth-sync-event";

/**
 * Broadcasts a profile update across the current tab and any open tabs
 * so Sidebar, Profile Settings, and Teacher CV stay immediately in sync.
 */
export function broadcastProfileUpdate({ email = "", image, name } = {}) {
  if (typeof window === "undefined") return;

  const payload = {
    type: "PROFILE_UPDATED",
    email: String(email || "").trim().toLowerCase(),
    ...(image !== undefined ? { image: String(image || "").trim() } : {}),
    ...(name !== undefined ? { name: String(name || "").trim() } : {}),
    timestamp: Date.now(),
  };

  try {
    const channel = new BroadcastChannel(AUTH_SYNC_CHANNEL);
    channel.postMessage(payload);
    channel.close();
  } catch (_) {}

  try {
    window.dispatchEvent(new CustomEvent(AUTH_SYNC_CHANNEL, { detail: payload }));
  } catch (_) {}

  try {
    localStorage.setItem(AUTH_SYNC_STORAGE_KEY, JSON.stringify(payload));
  } catch (_) {}
}

/**
 * Parses a cross-tab storage event payload if it belongs to profile/auth sync.
 */
export function parseProfileSyncStorageEvent(event) {
  if (!event || event.key !== AUTH_SYNC_STORAGE_KEY || !event.newValue) {
    return null;
  }
  try {
    return JSON.parse(event.newValue);
  } catch (_) {
    return null;
  }
}
