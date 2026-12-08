"use client";

import { useLinkStatus } from "next/link";

/**
 * Subtle inline pending indicator for Next.js <Link> components.
 * Uses Next.js 16 `useLinkStatus` and globals.css `.link-pending-dot` tokens.
 * Delays appearance by 100ms in CSS so instant/prefetched navigations never flicker.
 */
export default function LinkPendingHint({ className = "" }) {
  const { pending } = useLinkStatus();

  return (
    <span
      aria-hidden="true"
      className={`link-pending-dot ${pending ? "is-pending" : ""} ${className}`}
    />
  );
}
