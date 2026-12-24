"use client";

import React, { useState, useRef, useCallback, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Printer,
  RefreshCw,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  UserX,
  ShieldCheck,
} from "lucide-react";
import siteConfig from "@/config/siteConfig";
import { authClient } from "@/lib/auth-client";
import EmployeeIdFront from "@/components/print/id-card/EmployeeIdFront";
import EmployeeIdBack from "@/components/print/id-card/EmployeeIdBack";
import {
  useReliablePrint,
  waitForPrintImages,
} from "@/components/print/VoucherSharedParts";

export default function TeacherIdCardClient({
  initialResponse = null,
  initialUser = null,
}) {
  const router = useRouter();
  const [isRefreshing, startTransition] = useTransition();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUser = initialUser || session?.user || null;

  const [activeSide, setActiveSide] = useState("both"); // "both" | "front" | "back"
  const [cardScale, setCardScale] = useState(1);

  const printRef = useRef(null);

  const isSuccess = Boolean(initialResponse?.success && initialResponse?.data);
  const teacher = isSuccess ? initialResponse.data : null;
  const isNotLinked = Boolean(
    !isSuccess &&
      (initialResponse?.notLinked || initialResponse?.status === 404),
  );
  const errorMessage = !isSuccess
    ? initialResponse?.message ||
      "আইডি কার্ডের তথ্য লোড করা সম্ভব হয়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।"
    : null;

  const isLoading = isRefreshing || (!initialUser && sessionPending);

  const handleRefresh = () => {
    startTransition(() => {
      router.refresh();
    });
  };

  const handleBeforePrint = useCallback(
    () => waitForPrintImages(printRef.current, 1200),
    [],
  );

  // Strict CR80 landscape print setup (3.375in × 2.125in)
  const reactToPrintFn = useReliablePrint({
    contentRef: printRef,
    documentTitle: `Teacher-ID-Card-${teacher?.teacherId || teacher?.fullName || siteConfig.name.short}`,
    size: "3.375in 2.125in",
    margin: "0mm",
    onBeforePrint: handleBeforePrint,
    extraCss: `
      @page {
        size: 3.375in 2.125in;
        margin: 0 !important;
      }
      html, body {
        width: 3.375in !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .teacher-id-print-sheet {
        width: 3.375in !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
      }
      .teacher-id-print-page {
        width: 3.375in !important;
        height: 2.125in !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: hidden !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        page-break-after: always !important;
        break-after: page !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      .teacher-id-print-page:last-child {
        page-break-after: auto !important;
        break-after: auto !important;
      }
      .teacher-id-card-front,
      .teacher-id-card-back {
        border-radius: 0 !important;
        box-shadow: none !important;
        border: none !important;
        margin: 0 !important;
      }
    `,
  });

  const handlePrint = () => {
    if (!teacher || !printRef.current) return;
    reactToPrintFn();
  };

  const resolvedUserImage =
    sessionUser?.image || teacher?.userImage || null;

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in font-sans">
      {/* ================= 1. TOP HEADER & ACTIONS ================= */}
      <div className="print:hidden bg-brand-gradient text-white rounded-3xl p-6 sm:p-8 shadow-md border border-border-soft/40 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                href="/dashboard/teacher"
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 hover:bg-white/20 rounded-full text-xs font-semibold text-surface-tint transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>শিক্ষক ড্যাশবোর্ডে ফিরুন</span>
              </Link>
              <span className="text-xs text-border-soft">•</span>
              <span className="inline-flex items-center gap-1 text-xs text-accent-soft font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>অফিশিয়াল ডিজিটাল আইডি কার্ড</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2.5">
              <CreditCard className="w-7 h-7 text-accent-soft shrink-0" />
              <span>আমার আইডি কার্ড (My ID Card)</span>
            </h1>

            <p className="text-xs sm:text-sm text-surface-tint/90">
              {siteConfig.name.headerBn} কর্তৃক প্রদত্ত আপনার ব্যক্তিগত অফিসিয়াল শিক্ষক পরিচিতিপত্র (CR80 Landscape)
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-stretch md:self-auto">
            {teacher && (
              <button
                type="button"
                onClick={handlePrint}
                className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-5 py-3 bg-accent hover:bg-accent-hover text-white font-black rounded-xl text-xs sm:text-sm shadow-md transition-all cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>আইডি কার্ড প্রিন্ট করুন</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading}
              className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
              title="তথ্য রিফ্রেশ করুন"
            >
              <RefreshCw
                className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* ================= 2. LOADING STATE ================= */}
      {isLoading ? (
        <div className="bg-white dark:bg-surface-dark-elevated rounded-3xl p-10 sm:p-14 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-800 dark:text-white">
              আপনার আইডি কার্ড লোড হচ্ছে...
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করুন।
            </p>
          </div>
        </div>
      ) : isNotLinked ? (
        /* ================= 3. PROFILE NOT LINKED / EMPTY STATE ================= */
        <div className="bg-white dark:bg-surface-dark-elevated rounded-3xl p-8 sm:p-12 border border-amber-200 dark:border-amber-900/50 shadow-xs text-center max-w-2xl mx-auto space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto border border-amber-200 dark:border-amber-800">
            <UserX className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              শিক্ষক প্রোফাইল এখনো যুক্ত করা হয়নি
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md mx-auto">
              {errorMessage}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/dashboard/teacher"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
            >
              <span>প্রোফাইল / সিভি পেজে যান</span>
            </Link>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>পুনরায় যাচাই করুন</span>
            </button>
          </div>
        </div>
      ) : !teacher ? (
        /* ================= 4. ERROR STATE ================= */
        <div className="bg-white dark:bg-surface-dark-elevated rounded-3xl p-8 sm:p-12 border border-rose-200 dark:border-rose-900/50 shadow-xs text-center max-w-2xl mx-auto space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200 dark:border-rose-800">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              আইডি কার্ড লোড করতে সমস্যা হয়েছে
            </h2>
            <p className="text-xs sm:text-sm text-rose-600 dark:text-rose-400">
              {errorMessage}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>আবার চেষ্টা করুন</span>
          </button>
        </div>
      ) : (
        /* ================= 5. VIEW CONTROLS + PREVIEW + DETAILS ================= */
        <>
          {/* View & Scale Controls */}
          <div className="print:hidden bg-white dark:bg-surface-dark-elevated rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <span className="text-xs font-bold text-slate-500">ভিউ মোড:</span>
              <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setActiveSide("both")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    activeSide === "both"
                      ? "bg-primary text-white shadow-xs"
                      : "text-text-muted hover:text-primary"
                  }`}
                >
                  উভয় দিক
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSide("front")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    activeSide === "front"
                      ? "bg-primary text-white shadow-xs"
                      : "text-text-muted hover:text-primary"
                  }`}
                >
                  সামনের দিক (Front)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSide("back")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    activeSide === "back"
                      ? "bg-primary text-white shadow-xs"
                      : "text-text-muted hover:text-primary"
                  }`}
                >
                  পেছনের দিক (Back)
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto text-xs text-text-muted">
              <span>প্রিভিউ স্কেল:</span>
              <button
                type="button"
                onClick={() => setCardScale(1)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  cardScale === 1
                    ? "bg-surface-tint text-primary border border-border-soft"
                    : "bg-surface-subtle text-text-muted"
                }`}
              >
                ১০০%
              </button>
              <button
                type="button"
                onClick={() => setCardScale(1.15)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  cardScale === 1.15
                    ? "bg-surface-tint text-primary border border-border-soft"
                    : "bg-surface-subtle text-text-muted"
                }`}
              >
                ১১৫%
              </button>
            </div>
          </div>

          {/* Interactive Card Preview Area */}
          <div className="bg-white dark:bg-surface-dark-elevated rounded-3xl p-5 sm:p-10 border border-slate-200 dark:border-slate-800 shadow-xs space-y-8">
            <div className="overflow-x-auto pb-2">
              <div
                className={`flex flex-wrap items-center justify-center gap-8 sm:gap-10 p-6 sm:p-8 bg-slate-50 dark:bg-slate-900/60 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 ${
                  cardScale !== 1 ? "py-10" : ""
                }`}
              >
                {(activeSide === "both" || activeSide === "front") && (
                  <div className="flex flex-col items-center space-y-2.5">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      সামনের দিক (Front Side)
                    </span>
                    <div
                      className="drop-shadow-xl"
                      style={
                        cardScale !== 1
                          ? {
                              width: `${3.375 * cardScale}in`,
                              height: `${2.125 * cardScale}in`,
                            }
                          : undefined
                      }
                    >
                      <EmployeeIdFront
                        person={teacher}
                        userImage={resolvedUserImage}
                        variant="teacher"
                        scale={cardScale}
                      />
                    </div>
                  </div>
                )}

                {(activeSide === "both" || activeSide === "back") && (
                  <div className="flex flex-col items-center space-y-2.5">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      পেছনের দিক (Back Side)
                    </span>
                    <div
                      className="drop-shadow-xl"
                      style={
                        cardScale !== 1
                          ? {
                              width: `${3.375 * cardScale}in`,
                              height: `${2.125 * cardScale}in`,
                            }
                          : undefined
                      }
                    >
                      <EmployeeIdBack variant="teacher" scale={cardScale} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Printed Details Summary */}
            <div className="w-full max-w-3xl mx-auto bg-slate-50 dark:bg-slate-800/40 rounded-2xl p-5 sm:p-6 border border-slate-100 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>কার্ডে মুদ্রিত আপনার তথ্য যাচাই</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1">
                  <span className="text-slate-500 block">পূর্ণ নাম:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {teacher.fullName || "—"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-500 block">পদবি:</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {teacher.designation || "—"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-500 block">শিক্ষক আইডি নম্বর:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {teacher.teacherId || "—"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-500 block">মোবাইল নম্বর:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {teacher.phone || "—"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-500 block">রক্তের গ্রুপ:</span>
                  <span className="font-black text-rose-600">
                    {teacher.bloodGroup || "—"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-500 block">জন্ম তারিখ:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
                    {teacher.dateOfBirth || "—"}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-700/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                <p>
                  কোনো তথ্য সংশোধন বা হালনাগাদ করতে চাইলে আপনার প্রোফাইল আপডেট করুন অথবা প্রশাসনিক দফতরে যোগাযোগ করুন।
                </p>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold shadow-xs transition-colors shrink-0 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>CR80 প্রিন্ট করুন</span>
                </button>
              </div>
            </div>
          </div>

          {/* Dedicated Hidden CR80 Print Mount (Always exact 1:1 scale 3.375in × 2.125in) */}
          <div className="hidden">
            <div ref={printRef} className="teacher-id-print-sheet">
              {(activeSide === "both" || activeSide === "front") && (
                <div className="teacher-id-print-page">
                  <EmployeeIdFront
                    person={teacher}
                    userImage={resolvedUserImage}
                    variant="teacher"
                    scale={1}
                  />
                </div>
              )}
              {(activeSide === "both" || activeSide === "back") && (
                <div className="teacher-id-print-page">
                  <EmployeeIdBack variant="teacher" scale={1} />
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
