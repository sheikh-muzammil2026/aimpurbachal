"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useCallback } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import {
  ShieldAlert,
  CalendarX2,
  FileText,
  Lock,
  Send,
  RefreshCw,
  CheckCircle2,
  SearchCheck,
  ExternalLink,
} from "lucide-react";
import { toBengaliNumber } from "@/lib/attendance-config";
import { formatBengaliDate } from "@/components/print/TeacherLeaveApplicationPrintLayout";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

const BN_TO_EN = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

function sanitizeDigitsOnly(raw = "") {
  return String(raw || "")
    .replace(/[০-৯]/g, (d) => BN_TO_EN[d] ?? d)
    .replace(/\D/g, "");
}

export default function PreviousDayAbsenceModal({
  isOpen,
  missingDates = [],
  teacherEmail,
  language = "bn",
  onResolved,
}) {
  const isEn = language === "en";
  const missingCount = missingDates.length;

  const [applicationNo, setApplicationNo] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifiedApp, setVerifiedApp] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Strictly verify numeric `application_no` against next unused approved serial in DB
  const verifyApplicationNo = useCallback(
    async (rawCode) => {
      const numericCode = sanitizeDigitsOnly(rawCode);
      if (!numericCode) {
        setVerifiedApp(null);
        setErrorMsg(
          isEn
            ? "Please enter a numeric Leave Application Number."
            : "শুধুমাত্র সংখ্যায় অনুমোদিত ছুটির আবেদন নম্বর প্রদান করুন।",
        );
        return null;
      }

      try {
        setVerifying(true);
        setErrorMsg("");
        setVerifiedApp(null);

        const res = await serverRequest(
          `${API_BASE}/api/leave-applications/verify-for-attendance?applicationNo=${encodeURIComponent(numericCode)}&teacherEmail=${encodeURIComponent(teacherEmail)}`,
          {
            method: "GET",
            headers: { "x-user-email": teacherEmail },
            cache: "no-store",
          },
        );
        const json = await res.json();

        if (!res.ok || !json?.success || !json?.data) {
          const msg =
            json?.message ||
            (isEn
              ? "Invalid or already used Leave Application Number."
              : "আবেদন নম্বরটি সঠিক নয় বা ইতিমধ্যে ব্যবহৃত হয়েছে।");
          setErrorMsg(msg);
          setVerifiedApp(null);
          return null;
        }

        setVerifiedApp(json.data);
        return json.data;
      } catch (err) {
        console.error("Verify application_no error:", err);
        setErrorMsg(
          err.message ||
            (isEn
              ? "Unable to verify application number."
              : "আবেদন নম্বর যাচাই করতে সার্ভারের সাথে যোগাযোগ ব্যর্থ হয়েছে।"),
        );
        setVerifiedApp(null);
        return null;
      } finally {
        setVerifying(false);
      }
    },
    [teacherEmail, isEn],
  );

  if (!isOpen || missingCount === 0) return null;

  // Auto-populated read-only fields derived strictly from the verified DB application
  const dbApprovedRaw = verifiedApp
    ? Math.max(0, Number(verifiedApp.approvedDays ?? verifiedApp.totalDays ?? 0))
    : 0;
  const lockedApprovedDays = verifiedApp
    ? Math.min(dbApprovedRaw, missingCount)
    : 0;
  const lockedUnapprovedDays = verifiedApp
    ? Math.max(0, missingCount - lockedApprovedDays)
    : 0;
  const lockedReason = verifiedApp
    ? String(verifiedApp.reason || verifiedApp.adminRemarks || "")
    : "";
  const lockedDateRange = verifiedApp
    ? `${formatBengaliDate(verifiedApp.fromDate)} — ${formatBengaliDate(verifiedApp.toDate)}`
    : "";

  const handleApplicationNoChange = (e) => {
    // Strictly allow digits only (block any non-numeric characters)
    const digitsOnly = sanitizeDigitsOnly(e.target.value);
    setApplicationNo(digitsOnly);
    setErrorMsg("");

    if (verifiedApp && verifiedApp.application_no !== digitsOnly) {
      setVerifiedApp(null);
    }

    // Automatically verify once teacher finishes entering a 6+ digit application_no
    if (digitsOnly.length >= 6) {
      verifyApplicationNo(digitsOnly);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const numericCode = sanitizeDigitsOnly(applicationNo);
    if (!numericCode) {
      setErrorMsg(
        isEn
          ? "Numeric Leave Application Number is required."
          : "ছুটির অনুমোদিত আবেদন নম্বর (শুধুমাত্র সংখ্যা) প্রদান করা বাধ্যতামূলক।",
      );
      return;
    }

    let confirmedApp = verifiedApp;
    if (!confirmedApp || confirmedApp.application_no !== numericCode) {
      confirmedApp = await verifyApplicationNo(numericCode);
      if (!confirmedApp) return;
    }

    try {
      setSubmitting(true);
      const res = await serverRequest(
        `${API_BASE}/api/attendance/resolve-absence`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-email": teacherEmail,
          },
          body: JSON.stringify({
            teacherEmail,
            applicationNo: confirmedApp.application_no,
          }),
        },
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "অনুপস্থিতির তথ্য জমা দেওয়া যায়নি।");
      }

      toast.success(
        json.message ||
          (isEn
            ? "Absence resolved. Today's attendance is now unlocked!"
            : "অনুপস্থিতির তথ্য সংরক্ষিত হয়েছে। আজকের হাজিরা উন্মুক্ত হয়েছে!"),
      );

      if (typeof onResolved === "function") {
        await onResolved(json);
      }
    } catch (err) {
      console.error("Resolve absence error:", err);
      setErrorMsg(err.message || "সার্ভারের সাথে যোগাযোগে সমস্যা হয়েছে।");
      toast.error(err.message || "সার্ভারের সাথে যোগাযোগে সমস্যা হয়েছে।");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="absence-lock-modal-title"
    >
      <div className="bg-white rounded-2xl w-full max-w-lg border-2 border-primary shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Blocking Header (No Close Button — Must Resolve to Unlock) */}
        <div className="px-5 py-4 bg-gradient-to-r from-primary to-accent-hover text-white flex items-start gap-3 shrink-0">
          <div className="p-2.5 rounded-xl bg-white/15 border border-border-soft/40 shrink-0 mt-0.5">
            <Lock className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-surface-tint">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>
                {isEn
                  ? "Mandatory Action Required"
                  : "বাধ্যতামূলক পূর্ববর্তী অনুপস্থিতি নিষ্পত্তি"}
              </span>
            </div>
            <h2
              id="absence-lock-modal-title"
              className="text-lg font-black text-white mt-0.5"
            >
              {isEn
                ? "Previous Working Day Absence Resolution"
                : "পূর্ববর্তী কার্যদিবসের অনুপস্থিতির তথ্য দিন"}
            </h2>
            <p className="text-xs text-surface-tint/90 mt-1">
              {isEn
                ? "Enter your next unused approved numeric Leave Application Number. All leave details will auto-fill from the database."
                : "এডমিন কর্তৃক অনুমোদিত আপনার পরবর্তী অব্যবহৃত ছুটির আবেদন নম্বর (শুধুমাত্র সংখ্যা) দিন। বাকি সকল তথ্য ডাটাবেজ থেকে স্বয়ংক্রিয়ভাবে পূরণ হবে।"}
            </p>
          </div>
        </div>

        {/* Body & Form */}
        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-4 overflow-y-auto"
        >
          {/* Absent Dates Display */}
          <div className="p-3.5 rounded-xl bg-surface-tint border border-border-soft space-y-2">
            <div className="flex items-center justify-between text-xs font-black text-primary">
              <span className="inline-flex items-center gap-1.5">
                <CalendarX2 className="w-4 h-4 text-rose-700" />
                {isEn ? "Unresolved Absent Date(s):" : "অনুপস্থিত তারিখসমূহ:"}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-primary text-white font-bold">
                {isEn
                  ? `${missingCount} day(s)`
                  : `মোট ${toBengaliNumber(missingCount)} দিন`}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {missingDates.map((d) => (
                <span
                  key={d}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border-2 border-rose-700 text-rose-900 font-ubuntu font-bold text-xs"
                >
                  <span>✖</span>
                  <span>{d}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Numeric-Only Application No Input + Verify Trigger */}
          <div>
            <label
              htmlFor="resolve-app-no"
              className="block text-xs font-black text-primary mb-1"
            >
              <span className="inline-flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-accent" />
                {isEn
                  ? "Approved Leave Application No. (Digits Only) *"
                  : "অনুমোদিত ছুটির আবেদন নং (শুধুমাত্র সংখ্যা) *"}
              </span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="resolve-app-no"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                required
                autoComplete="off"
                value={applicationNo}
                onChange={handleApplicationNoChange}
                placeholder={isEn ? "e.g., 052601" : "যেমন: 052601"}
                className="input-institutional !py-2.5 text-sm font-mono font-bold tracking-wider flex-1"
              />
              <button
                type="button"
                disabled={verifying || !applicationNo}
                onClick={() => verifyApplicationNo(applicationNo)}
                className="btn-secondary !py-2.5 !px-3.5 text-xs shrink-0 disabled:opacity-50"
              >
                {verifying ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <SearchCheck className="w-3.5 h-3.5" />
                )}
                <span>{isEn ? "Verify" : "যাচাই"}</span>
              </button>
            </div>
          </div>

          {/* Verified Auto-Populated Read-Only Fields */}
          {verifiedApp && (
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-300 space-y-3">
              <div className="flex items-center justify-between text-xs font-black text-emerald-900">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  {isEn
                    ? "Verified Approved Application (Locked)"
                    : "অনুমোদিত আবেদন যাচাই সম্পন্ন (লকড)"}
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-700 text-white font-mono">
                  #{verifiedApp.application_no}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                    {isEn ? "Leave Dates" : "ছুটির তারিখ"}
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={lockedDateRange}
                    className="input-institutional !py-1.5 text-xs bg-slate-100 text-slate-800 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                    {isEn ? "Department" : "বিভাগ"}
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={verifiedApp.department || ""}
                    className="input-institutional !py-1.5 text-xs bg-slate-100 text-slate-800 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-emerald-900 mb-0.5">
                    {isEn ? "Approved Leave Days" : "অনুমোদিত ছুটির দিন (● ছুটি)"}
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={toBengaliNumber(lockedApprovedDays)}
                    className="input-institutional !py-1.5 text-xs font-bold bg-slate-100 text-emerald-900 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-rose-900 mb-0.5">
                    {isEn ? "Unapproved Days" : "অননুমোদিত দিন (✖ অনুপস্থিত)"}
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={toBengaliNumber(lockedUnapprovedDays)}
                    className="input-institutional !py-1.5 text-xs font-bold bg-slate-100 text-rose-900 cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                  {isEn ? "Reason / Remarks" : "ছুটির কারণ / মন্তব্য"}
                </label>
                <input
                  type="text"
                  readOnly
                  value={lockedReason}
                  className="input-institutional !py-1.5 text-xs bg-slate-100 text-slate-800 cursor-not-allowed"
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-400 text-rose-800 text-xs font-bold">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || verifying || !verifiedApp}
            className="btn-navy w-full !py-3 text-sm disabled:opacity-50"
          >
            {submitting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>
              {submitting
                ? isEn
                  ? "Submitting & Unlocking..."
                  : "জমা হচ্ছে ও হাজিরা আনলক হচ্ছে..."
                : isEn
                  ? "Submit & Unlock Today's Attendance"
                  : "জমা দিন এবং আজকের হাজিরা উন্মুক্ত করুন"}
            </span>
          </button>

          <div className="pt-2 border-t border-slate-100 text-center">
            <Link
              href="/dashboard/teacher/leave-application"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>
                {isEn
                  ? "Need an approved application? Submit a Past Leave Application"
                  : "অনুমোদিত আবেদন নম্বর না থাকলে এখানে অতীতের ছুটির আবেদন জমা দিন"}
              </span>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
