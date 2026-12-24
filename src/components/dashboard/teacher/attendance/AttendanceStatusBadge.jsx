"use client";

import React from "react";

export const STATUS_META = {
  PRESENT: {
    shape: "■",
    labelBn: "উপস্থিত (সময়মতো)",
    shortBn: "উপস্থিত",
    labelEn: "On Time",
    className:
      "bg-surface-tint text-primary border-[1.5px] border-primary font-bold",
    shapeClass: "text-primary",
  },
  LATE: {
    shape: "▲",
    labelBn: "বিলম্বিত (Late)",
    shortBn: "বিলম্বিত",
    labelEn: "Late",
    className:
      "bg-amber-50 text-amber-950 border-[1.5px] border-amber-700 font-bold",
    shapeClass: "text-amber-800",
  },
  LEAVE: {
    shape: "●",
    labelBn: "অনুমোদিত ছুটি",
    shortBn: "ছুটি",
    labelEn: "Leave",
    className:
      "bg-sky-50 text-primary border-[1.5px] border-accent font-bold",
    shapeClass: "text-accent",
  },
  OFF_DAY: {
    shape: "◆",
    labelBn: "বন্ধের দিন",
    shortBn: "বন্ধ",
    labelEn: "Off-Day",
    className:
      "bg-slate-100 text-slate-800 border-[1.5px] border-slate-500 font-bold",
    shapeClass: "text-slate-700",
  },
  ABSENT: {
    shape: "✖",
    labelBn: "অনুপস্থিত",
    shortBn: "অনুপস্থিত",
    labelEn: "Absent",
    className:
      "bg-rose-50 text-rose-950 border-2 border-rose-800 font-black tracking-wide",
    shapeClass: "text-rose-900 font-black",
  },
  OFF: {
    shape: "—",
    labelBn: "শিফট বন্ধ (OFF)",
    shortBn: "OFF",
    labelEn: "OFF",
    className:
      "bg-slate-100 text-slate-700 border border-dashed border-slate-400 font-bold",
    shapeClass: "text-slate-600",
  },
};

export function AttendanceStatusBadge({
  status = "ABSENT",
  language = "bn",
  compact = false,
  subText = "",
}) {
  const normalized = String(status || "ABSENT").toUpperCase();
  const meta = STATUS_META[normalized] || STATUS_META.ABSENT;
  const label =
    language === "en"
      ? meta.labelEn
      : compact
        ? meta.shortBn
        : meta.labelBn;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs leading-none whitespace-nowrap ${meta.className}`}
      title={subText ? `${label} — ${subText}` : label}
    >
      <span className={`text-[11px] leading-none ${meta.shapeClass}`} aria-hidden="true">
        {meta.shape}
      </span>
      <span>{label}</span>
      {subText ? (
        <span className="text-[10px] font-semibold opacity-80">({subText})</span>
      ) : null}
    </span>
  );
}

export function AttendanceStatusLegend({ language = "bn" }) {
  const items = ["PRESENT", "LATE", "LEAVE", "OFF_DAY", "ABSENT"];

  return (
    <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 bg-surface-tint/60 border border-border-soft rounded-xl text-xs">
      <span className="font-bold text-primary mr-1">
        {language === "en" ? "Status Key:" : "অবস্থা নির্দেশিকা:"}
      </span>
      {items.map((key) => {
        const meta = STATUS_META[key];
        return (
          <span
            key={key}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] ${meta.className}`}
          >
            <span aria-hidden="true">{meta.shape}</span>
            <span>{language === "en" ? meta.labelEn : meta.shortBn}</span>
          </span>
        );
      })}
    </div>
  );
}

export default AttendanceStatusBadge;
