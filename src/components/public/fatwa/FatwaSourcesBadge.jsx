"use client";

import React from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";

const FALLBACK_SOURCES = [
  { id: "alkawsar", name: "মাসিক আলকাউসার", fullName: "মারকাযুদ দাওয়াহ আলইসলামিয়া ঢাকা" },
  { id: "darulifta-deoband", name: "দারুল উলূম দেওবন্দ", fullName: "দারুল উলূম দেওবন্দ (দারুল ইফতা)" },
  { id: "ahlehaqmedia", name: "আহলে হক মিডিয়া", fullName: "আহলে হক মিডিয়া" },
  { id: "fatwabd", name: "ফতোয়াবিডি", fullName: "ফতোয়াবিডি ডটকম" },
  { id: "islamqa-org", name: "IslamQA (Hanafi)", fullName: "IslamQA Hanafi Fiqh Collection" },
];

export default function FatwaSourcesBadge({ sources }) {
  const list = Array.isArray(sources) && sources.length > 0 ? sources : FALLBACK_SOURCES;

  return (
    <div className="w-full max-w-4xl mx-auto my-6">
      <div className="flex items-center justify-center gap-2 mb-3">
        <ShieldCheck className="w-5 h-5 text-accent" />
        <span className="text-xs sm:text-sm font-semibold text-primary">
          অনুমোদিত ও বিশ্বস্ত ফতোয়া উৎসসমূহ (Strictly Whitelisted)
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {list.map((source) => (
          <div
            key={source.id}
            title={source.fullName}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-border-soft bg-surface-tint text-primary shadow-2xs transition-all duration-200 hover:scale-105"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>{source.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
