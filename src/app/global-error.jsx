"use client";

import GlobalErrorFallbackView from "@/components/common/GlobalErrorFallbackView";

export default function GlobalError({ error, reset }) {
  return (
    <html lang="bn">
      <body>
        <GlobalErrorFallbackView error={error} reset={reset} />
      </body>
    </html>
  );
}
