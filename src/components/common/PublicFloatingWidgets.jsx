"use client";

import dynamic from "next/dynamic";

const AIChatbot = dynamic(() => import("@/components/common/AIChatbot"), {
  ssr: false,
  loading: () => null,
});

export default function PublicFloatingWidgets() {
  return <AIChatbot />;
}
