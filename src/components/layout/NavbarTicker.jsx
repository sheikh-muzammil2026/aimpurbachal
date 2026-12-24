"use client";

import React, { useState } from "react";
import Link from "next/link";
import siteConfig from "@/config/siteConfig";
import {
  Megaphone,
  ExternalLink,
  X,
  ChevronRight,
} from "lucide-react";

export default function NavbarTicker({ initialTickerNotices = [] }) {
  const [selectedNotice, setSelectedNotice] = useState(null);

  const items =
    Array.isArray(initialTickerNotices) && initialTickerNotices.length > 0
      ? initialTickerNotices
      : [
        {
          _id: "default-1",
          title: "ভর্তি সংক্রান্ত জরুরি বিজ্ঞপ্তি",
          description:
            siteConfig.admissionConfig.urgentNoticeBn ||
            "নতুন শিক্ষাবর্ষে ভর্তি কার্যক্রম চলমান। বিস্তারিত জানতে যোগাযোগ করুন।",
        },
      ];

  const totalTextLength = items.reduce(
    (acc, n) => acc + (n.description || n.title || "").length,
    0
  );
  const dynamicDuration = Math.max(
    14,
    Math.min(24, Math.round(totalTextLength * 0.08) + 10)
  );

  return (
    <>
      <div className="w-full bg-surface-tint border-b border-border-soft text-primary font-medium py-1.5 overflow-hidden shadow-xs transition-colors duration-300 relative z-10 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex items-center gap-3">
          {/* Left Label Badge */}
          <div className="flex-shrink-0 flex items-center gap-1.5 bg-accent text-text-on-primary px-2.5 py-1 rounded-md text-[11px] md:text-xs font-bold uppercase tracking-wider select-none z-10 shadow-xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-80" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
            </span>
            <Megaphone className="hidden md:block w-3.5 h-3.5 text-text-on-primary" />
            <span className="hidden md:block whitespace-nowrap font-bold">
              নোটিশ
            </span>
          </div>

          {/* Scrolling Ticker Area */}
          <div className="relative flex-1 min-w-0 overflow-hidden flex items-center select-none group">
            <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-surface-tint to-transparent z-10" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-surface-tint to-transparent z-10" />

            <div
              style={{ animationDuration: `${dynamicDuration}s` }}
              className="animate-ticker text-xs md:text-[13px] font-medium tracking-wide items-center gap-10 py-0.5 cursor-pointer group-hover:[animation-play-state:paused] hover:[animation-play-state:paused]"
            >
              {items.map((notice, idx) => (
                <span
                  key={notice._id || idx}
                  onClick={() => setSelectedNotice(notice)}
                  className="inline-flex items-center gap-2 text-primary hover:text-accent transition-colors"
                >
                  <span className="font-semibold tracking-wide">
                    {notice.description || notice.title}
                  </span>
                  {notice.publishDate && (
                    <span className="text-[10.5px] bg-surface-card text-primary border border-border-soft px-2 py-0.5 rounded-md font-medium whitespace-nowrap">
                      ({new Date(notice.publishDate).toLocaleDateString("bn-BD")})
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>

          {/* Right Link Button */}
          <div className="flex-shrink-0 z-10 hidden sm:block">
            <Link
              href="/notices"
              className="text-[11px] font-bold text-primary hover:text-accent flex items-center gap-1 whitespace-nowrap bg-surface-card hover:bg-surface-tint border border-border-soft px-3 py-1 rounded-md transition-all duration-200 shadow-2xs"
            >
              <span>সকল নোটিশ</span>
              <ChevronRight className="w-3 h-3 text-accent" />
            </Link>
          </div>
        </div>
      </div>

      {/* Notice Detail Modal */}
      {selectedNotice && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-primary/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-surface-card border border-border-soft rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden relative">
            <div className="h-1.5 w-full bg-accent" />
            <div className="p-6 space-y-4">
              <button
                onClick={() => setSelectedNotice(null)}
                className="absolute top-5 right-5 text-text-muted hover:text-primary p-1.5 rounded-full hover:bg-surface-tint transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="inline-flex items-center gap-2 bg-surface-tint text-primary border border-border-soft px-3 py-1 rounded-full font-bold text-xs uppercase tracking-wider">
                <Megaphone className="w-3.5 h-3.5 text-accent" />
                <span>জরুরি নোটিশ বিবরণ</span>
              </div>

              <h3 className="text-lg font-bold text-primary leading-snug pr-6 border-b border-border-soft/40 pb-3">
                {selectedNotice.title}
              </h3>

              {selectedNotice.publishDate && (
                <p className="text-xs text-text-muted">
                  প্রকাশের তারিখ:{" "}
                  <strong className="text-primary">
                    {new Date(selectedNotice.publishDate).toLocaleDateString("bn-BD")}
                  </strong>
                </p>
              )}

              <div className="bg-surface-tint p-4 rounded-xl border border-border-soft text-sm text-text-body leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto pr-1">
                <p className="font-semibold mb-1.5 text-xs uppercase tracking-wider text-primary">
                  পূর্ণাঙ্গ বার্তা:
                </p>
                {selectedNotice.description ||
                  selectedNotice.title ||
                  "বিস্তারিত বিবরণের জন্য সংশ্লিষ্ট অফিসে যোগাযোগ করুন।"}
              </div>

              <div className="flex items-center justify-between pt-2">
                {selectedNotice.attachmentUrl ? (
                  <a
                    href={selectedNotice.attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:text-primary underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    সংযুক্ত ফাইল দেখুন
                  </a>
                ) : (
                  <Link
                    href="/notices"
                    onClick={() => setSelectedNotice(null)}
                    className="text-xs font-bold text-accent hover:text-primary hover:underline"
                  >
                    নোটিশ বোর্ডে যান →
                  </Link>
                )}

                <button
                  onClick={() => setSelectedNotice(null)}
                  className="px-5 py-2 bg-accent hover:bg-accent-hover text-text-on-primary text-xs font-semibold rounded-md shadow-md transition-all cursor-pointer"
                >
                  বন্ধ করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}