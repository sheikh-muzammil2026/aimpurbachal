"use client";

import { useLinkStatus } from "next/link";

/**
 * Subtle inline pending indicator powered by Next.js 16's native `useLinkStatus`.
 * Uses a 100ms CSS delay (.link-pending-hint) so fast prefetched/cached routes never flash.
 */
export default function LinkPendingHint({ className = "" }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={`link-pending-hint ${pending ? "is-pending" : ""} ${className}`}
    />
  );
}
