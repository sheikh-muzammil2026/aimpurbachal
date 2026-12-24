"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import siteConfig from "@/config/siteConfig";

const CHUNK_RELOAD_KEY = siteConfig.storageKeys.chunkReloadKey;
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

export default function ErrorFallbackView({ error, reset }) {
  const isChunkError = isChunkOrDeploymentError(error);

  useEffect(() => {
    console.error("System Error Log:", error);
    if (isChunkError) {
      triggerGuardedReload();
    }
  }, [error, isChunkError]);

  const formatErrorMessage = () => {
    if (!error) return "সিস্টেম লোড হতে সাময়িক ত্রুটি দেখা দিয়েছে।";
    if (isChunkError) {
      return "সিস্টেমের নতুন আপডেট এসেছে অথবা ব্রাউজার ক্যাশ পুরোনো হয়ে গেছে। পেজ রিলোড করলে সমস্যাটি সমাধান হবে।";
    }
    if (typeof error === "string") return error;
    if (typeof error?.message === "string") return error.message;
    try {
      return JSON.stringify(error, null, 2);
    } catch {
      return String(error);
    }
  };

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
    <div className="min-h-screen bg-surface-subtle text-text-body flex flex-col justify-center items-center px-6 transition-colors duration-300">
      <div className="text-center max-w-md w-full bg-surface-card p-8 rounded-2xl shadow-xl border border-border-soft border-t-4 border-t-danger">
        <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 flex items-center justify-center text-danger">
          <AlertTriangle className="w-7 h-7" />
        </div>

        <h2 className="text-xl font-black text-primary mb-3">
          {isChunkError
            ? "নতুন আপডেট পাওয়া গেছে!"
            : "কোথাও কোনো সমস্যা হয়েছে!"}
        </h2>

        <p className="text-sm text-text-muted leading-relaxed mb-4">
          {isChunkError
            ? "পেজটি স্বয়ংক্রিয়ভাবে রিফ্রেশ হচ্ছে। কয়েক সেকেন্ডের মধ্যে লোড না হলে নিচের বাটনে ক্লিক করুন।"
            : "সিস্টেম লোড হতে সাময়িক ত্রুটি দেখা দিয়েছে। নিচের বাটনে ক্লিক করে আবার চেষ্টা করে দেখতে পারেন।"}
        </p>

        {error && (
          <div className="mb-6 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-left">
            <div className="text-[11px] font-bold text-rose-800 dark:text-rose-300 mb-1">
              ত্রুটির বিবরণ:
            </div>
            <pre className="text-xs font-mono text-rose-700 dark:text-rose-400 whitespace-pre-wrap break-all">
              {formatErrorMessage()}
            </pre>
          </div>
        )}

        <button
          type="button"
          onClick={handleRetry}
          className="btn-navy text-sm"
        >
          <RefreshCw className="w-4 h-4" />
          <span>{isChunkError ? "পেজ রিলোড করুন" : "আবার চেষ্টা করুন"}</span>
        </button>
      </div>
    </div>
  );
}
