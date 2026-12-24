"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import siteConfig from "@/config/siteConfig";

const CHUNK_RELOAD_KEY = siteConfig.storageKeys.globalChunkReloadKey;
const RELOAD_COOLDOWN_MS = 10_000;

function isChunkOrDeploymentError(error) {
  const msg = String(error?.message || error || "");
  const name = String(error?.name || "");
  return (
    name === "ChunkLoadError" ||
    msg.includes("reading 'call'") ||
    msg.includes('reading "call"') ||
    msg.includes("ChunkLoadError") ||
    msg.includes("Loading chunk") ||
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Importing a module script failed") ||
    msg.includes("Failed to find Server Action")
  );
}

function triggerGuardedReload() {
  if (typeof window === "undefined") return false;
  try {
    const now = Date.now();
    const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
    if (now - lastReload < RELOAD_COOLDOWN_MS) {
      return false;
    }
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
    window.location.reload();
    return true;
  } catch {
    window.location.reload();
    return true;
  }
}

export default function GlobalErrorFallbackView({ error, reset }) {
  const isChunkError = isChunkOrDeploymentError(error);

  useEffect(() => {
    console.error("Global System Error:", error);
    if (isChunkError) {
      triggerGuardedReload();
    }
  }, [error, isChunkError]);

  const handleRetry = () => {
    if (isChunkError) {
      window.location.reload();
      return;
    }
    if (typeof reset === "function") {
      reset();
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex items-center justify-center p-6 font-sans antialiased">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-xl border-t-4 border-rose-600 text-center space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
          <AlertTriangle className="w-7 h-7" />
        </div>

        <h2 className="text-xl font-black text-slate-900">
          {isChunkError
            ? "সিস্টেম আপডেট রিফ্রেশ প্রয়োজন"
            : "কোথাও কোনো সমস্যা হয়েছে!"}
        </h2>

        <p className="text-sm text-slate-500 leading-relaxed">
          {isChunkError
            ? "নতুন ভার্সন ডিপ্লয় হওয়ার কারণে পেজটি রিফ্রেশ করা হচ্ছে। অনুগ্রহ করে নিচের বাটনে ক্লিক করে আবার চেষ্টা করুন।"
            : "অ্যাপ্লিকেশন লোড করতে সাময়িক ত্রুটি দেখা দিয়েছে। নিচের বাটনে ক্লিক করে পুনরায় চেষ্টা করুন।"}
        </p>

        <button
          type="button"
          onClick={handleRetry}
          className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white font-bold px-6 py-3 rounded-xl shadow transition cursor-pointer text-sm"
        >
          <RefreshCw className="w-4 h-4" />
          <span>আবার চেষ্টা করুন</span>
        </button>
      </div>
    </div>
  );
}
