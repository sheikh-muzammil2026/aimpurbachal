"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState } from "react";
import { toast } from "react-toastify";
import {
  ShieldAlert,
  CalendarX2,
  FileText,
  Lock,
  Send,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { toBengaliNumber } from "@/lib/attendance-config";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:5000";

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
  const [approvedDays, setApprovedDays] = useState(String(missingCount || 1));
  const [unapprovedDays, setUnapprovedDays] = useState("0");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen || missingCount === 0) return null;

  const approvedNum = parseInt(approvedDays || "0", 10);
  const unapprovedNum = parseInt(unapprovedDays || "0", 10);
  const sumMatches =
    Number.isFinite(approvedNum) &&
    Number.isFinite(unapprovedNum) &&
    approvedNum >= 0 &&
    unapprovedNum >= 0 &&
    approvedNum + unapprovedNum === missingCount;

  const handleApprovedChange = (val) => {
    setApprovedDays(val);
    const parsed = parseInt(val, 10);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= missingCount) {
      setUnapprovedDays(String(missingCount - parsed));
    }
    setErrorMsg("");
  };

  const handleUnapprovedChange = (val) => {
    setUnapprovedDays(val);
    setErrorMsg("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!applicationNo.trim()) {
      setErrorMsg(
        isEn
          ? "Leave Application Number is required."
          : "ছুটির আবেদন নম্বর প্রদান করা বাধ্যতামূলক।"
      );
      return;
    }

    if (!sumMatches) {
      setErrorMsg(
        isEn
          ? `Approved Days (${approvedNum}) + Unapproved Days (${unapprovedNum}) must equal total absent days (${missingCount}).`
          : `অনুমোদিত দিন (${toBengaliNumber(approvedNum)}) + অননুমোদিত দিন (${toBengaliNumber(unapprovedNum)}) এর যোগফল অবশ্যই অনুপস্থিত দিন (${toBengaliNumber(missingCount)}) এর সমান হতে হবে।`
      );
      return;
    }

    try {
      setSubmitting(true);
      const res = await serverRequest(`${API_BASE}/api/attendance/resolve-absence`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": teacherEmail,
        },
        body: JSON.stringify({
          teacherEmail,
          applicationNo: applicationNo.trim(),
          approvedDays: approvedNum,
          unapprovedDays: unapprovedNum,
          remarks: remarks.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "অনুপস্থিতির তথ্য জমা দেওয়া যায়নি।");
      }

      toast.success(
        json.message ||
          (isEn
            ? "Absence resolved. Today's attendance is now unlocked!"
            : "অনুপস্থিতির তথ্য সংরক্ষিত হয়েছে। আজকের হাজিরা উন্মুক্ত হয়েছে!")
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
      <div className="bg-white rounded-2xl w-full max-w-lg border-2 border-primary shadow-2xl overflow-hidden">
        {/* Blocking Header (No Close Button — Must Resolve to Unlock) */}
        <div className="px-5 py-4 bg-gradient-to-r from-primary to-accent-hover text-white flex items-start gap-3">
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
                ? "Today's check-in is locked until you submit your leave application details for the missed working day(s) below."
                : "নিম্নোক্ত অনুপস্থিত কার্যদিবসগুলোর ছুটির আবেদন তথ্য জমা না দেওয়া পর্যন্ত আজকের হাজিরা প্রদান করা যাবে না।"}
            </p>
          </div>
        </div>

        {/* Body & Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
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

          {/* Application No */}
          <div>
            <label
              htmlFor="resolve-app-no"
              className="block text-xs font-black text-primary mb-1"
            >
              <span className="inline-flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-accent" />
                {isEn
                  ? "Leave Application No. *"
                  : "ছুটির আবেদন নং (Leave Application No.) *"}
              </span>
            </label>
            <input
              id="resolve-app-no"
              type="text"
              required
              value={applicationNo}
              onChange={(e) => {
                setApplicationNo(e.target.value);
                setErrorMsg("");
              }}
              placeholder={
                isEn
                  ? "e.g., LV-2026-045 (or N/A if unapproved)"
                  : "যেমন: LV-2026-045 (অননুমোদিত হলে N/A লিখুন)"
              }
              className="input-institutional !py-2.5 text-sm"
            />
          </div>

          {/* Approved & Unapproved Days Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="resolve-approved-days"
                className="block text-xs font-black text-primary mb-1"
              >
                {isEn
                  ? "Approved Leave Days (LEAVE) *"
                  : "অনুমোদিত ছুটির দিন সংখ্যা (● ছুটি) *"}
              </label>
              <input
                id="resolve-approved-days"
                type="number"
                min={0}
                max={missingCount}
                required
                value={approvedDays}
                onChange={(e) => handleApprovedChange(e.target.value)}
                className="input-institutional !py-2.5 text-sm font-ubuntu font-bold"
              />
            </div>

            <div>
              <label
                htmlFor="resolve-unapproved-days"
                className="block text-xs font-black text-rose-900 mb-1"
              >
                {isEn
                  ? "Unapproved Days (ABSENT) *"
                  : "অননুমোদিত দিন সংখ্যা (✖ অনুপস্থিত) *"}
              </label>
              <input
                id="resolve-unapproved-days"
                type="number"
                min={0}
                max={missingCount}
                required
                value={unapprovedDays}
                onChange={(e) => handleUnapprovedChange(e.target.value)}
                className="input-institutional !py-2.5 text-sm font-ubuntu font-bold"
              />
            </div>
          </div>

          {/* Live Sum Verification Indicator */}
          <div
            className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between border ${
              sumMatches
                ? "bg-surface-tint/70 border-border-soft text-primary"
                : "bg-rose-50 border-rose-400 text-rose-800"
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isEn ? "Total Allocated Days:" : "মোট হিসাবকৃত দিন:"}
            </span>
            <span>
              {toBengaliNumber(approvedNum || 0)} + {toBengaliNumber(unapprovedNum || 0)} ={" "}
              {toBengaliNumber((approvedNum || 0) + (unapprovedNum || 0))} /{" "}
              {toBengaliNumber(missingCount)}
            </span>
          </div>

          {/* Optional Remarks */}
          <div>
            <label
              htmlFor="resolve-remarks"
              className="block text-xs font-bold text-primary mb-1"
            >
              {isEn ? "Short Note / Reason (Optional)" : "সংক্ষিপ্ত মন্তব্য / কারণ (ঐচ্ছিক)"}
            </label>
            <input
              id="resolve-remarks"
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={
                isEn
                  ? "e.g., Medical leave approved by Principal"
                  : "যেমন: অসুস্থতাজনিত ছুটি প্রিন্সিপাল কর্তৃক অনুমোদিত"
              }
              className="input-institutional !py-2 text-sm"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-400 text-rose-800 text-xs font-bold">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !sumMatches}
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
        </form>
      </div>
    </div>
  );
}
