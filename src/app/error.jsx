"use client";

import ErrorFallbackView from "@/components/common/ErrorFallbackView";

export default function Error({ error, reset }) {
  return <ErrorFallbackView error={error} reset={reset} />;
}
