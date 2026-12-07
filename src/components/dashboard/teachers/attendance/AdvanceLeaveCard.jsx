"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState } from "react";
import { toast } from "react-toastify";
import {
  CalendarPlus,
  FileText,
  Send,
  RefreshCw,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import { toBengaliNumber } from "@/lib/attendance-config";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:5000";

export default function AdvanceLeaveCard({
  teacherEmail,
  recentLeaves = [],
  language = "bn",
  onLeaveSubmitted,
}) {
  const isEn = language === "en";

  const [applicationNo, setApplicationNo] = useState("");
  const [approvedDays, setApprovedDays] = useState("1");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!applicationNo.trim()) {
      toast.error(
        isEn
          ? "Please enter your Advance Leave Application No."
          : "অগ্রিম ছুটির আবেদন নং প্রদান করুন।"
      );
      return;
    }

    const daysNum = parseInt(approvedDays, 10);
    if (!Number.isFinite(daysNum) || daysNum <= 0) {
      toast.error(
        isEn
          ? "Approved days count must be at least 1."
          : "অনুমোদিত ছুটির দিন সংখ্যা কমপক্ষে ১ হতে হবে।"
      );
      return;
    }

    if (!startDate) {
      toast.error(
        isEn ? "Please select the start date." : "ছুটির শুরুর তারিখ নির্বাচন করুন।"
      );
      return;
    }

    if (endDate && endDate < startDate) {
      toast.error(
        isEn
          ? "End date cannot be earlier than start date."
          : "শেষের তারিখ শুরুর তারিখের আগে হতে পারবে না।"
      );
      return;
    }

    try {
      setSubmitting(true);
      const res = await serverRequest(`${API_BASE}/api/attendance/leave/advance`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": teacherEmail,
        },
        body: JSON.stringify({
          teacherEmail,
          applicationNo: applicationNo.trim(),
          approvedDays: daysNum,
          startDate,
          endDate: endDate || undefined,
          remarks: remarks.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "অগ্রিম ছুটি সংরক্ষণ করা যায়নি।");
      }

      toast.success(
        json.message ||
          (isEn
            ? "Advance leave recorded successfully!"
            : "অগ্রিম ছুটি সফলভাবে সংরক্ষিত হয়েছে!")
      );

      setApplicationNo("");
      setApprovedDays("1");
      setStartDate("");
      setEndDate("");
      setRemarks("");

      if (typeof onLeaveSubmitted === "function") {
        await onLeaveSubmitted();
      }
    } catch (err) {
      console.error("Advance leave error:", err);
      toast.error(err.message || "সার্ভারের সাথে যোগাযোগে সমস্যা হয়েছে।");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLeave = async (id, appNo) => {
    const ok = window.confirm(
      isEn
        ? `Cancel advance leave (${appNo})?`
        : `অগ্রিম ছুটি (${appNo}) বাতিল করতে চান?`
    );
    if (!ok) return;

    try {
      setDeletingId(id);
      const res = await serverRequest(`${API_BASE}/api/attendance/leave/${id}`, {
        method: "DELETE",
        headers: { "x-user-email": teacherEmail },
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "বাতিল করা যায়নি।");
      }
      toast.success(isEn ? "Advance leave removed." : "অগ্রিম ছুটি বাতিল করা হয়েছে।");
      if (typeof onLeaveSubmitted === "function") {
        await onLeaveSubmitted();
      }
    } catch (err) {
      toast.error(err.message || "সমস্যা হয়েছে।");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="card-institutional !p-5 sm:!p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-soft/60 pb-3.5">
        <div>
          <span className="badge-accent mb-1.5">
            <CalendarPlus className="w-3.5 h-3.5" />
            {isEn ? "Advance Leave (Ogrim Chuti)" : "অগ্রিম ছুটি নিবন্ধন"}
          </span>
          <h2 className="text-lg font-black text-primary">
            {isEn
              ? "Submit Approved Advance Leave"
              : "অগ্রিম ছুটি (Advance Leave) জমা দিন"}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {isEn
              ? "Pre-register your approved leave application number and dates so those days are marked as LEAVE instead of ABSENT."
              : "আগে থেকে অনুমোদিত ছুটির আবেদন নম্বর ও তারিখ জমা দিলে ঐ দিনগুলো স্বয়ংক্রিয়ভাবে 'ছুটি (● LEAVE)' হিসেবে চিহ্নিত হবে এবং অনুপস্থিত গণ্য হবে না।"}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
        <div className="md:col-span-3">
          <label className="block text-xs font-bold text-primary mb-1">
            {isEn ? "Application No. *" : "অগ্রিম ছুটির আবেদন নং *"}
          </label>
          <input
            type="text"
            required
            value={applicationNo}
            onChange={(e) => setApplicationNo(e.target.value)}
            placeholder={isEn ? "e.g., LV-2026-102" : "যেমন: LV-2026-102"}
            className="input-institutional !py-2.5 text-sm"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-bold text-primary mb-1">
            {isEn ? "Approved Days *" : "অনুমোদিত দিন *"}
          </label>
          <input
            type="number"
            min={1}
            max={90}
            required
            value={approvedDays}
            onChange={(e) => setApprovedDays(e.target.value)}
            className="input-institutional !py-2.5 text-sm font-ubuntu font-bold"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-bold text-primary mb-1">
            {isEn ? "Start Date *" : "শুরুর তারিখ *"}
          </label>
          <input
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="input-institutional !py-2.5 text-sm font-ubuntu"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-bold text-primary mb-1">
            {isEn ? "End Date (Optional)" : "শেষ তারিখ (ঐচ্ছিক)"}
          </label>
          <input
            type="date"
            min={startDate || undefined}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="input-institutional !py-2.5 text-sm font-ubuntu"
          />
        </div>

        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full !py-2.5 disabled:opacity-50"
          >
            {submitting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>
              {submitting
                ? isEn
                  ? "Saving..."
                  : "সংরক্ষণ হচ্ছে..."
                : isEn
                  ? "Submit Advance Leave"
                  : "অগ্রিম ছুটি সংরক্ষণ করুন"}
            </span>
          </button>
        </div>

        <div className="md:col-span-12">
          <input
            type="text"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder={
              isEn
                ? "Optional note / reason (e.g., Family travel approved by Principal)"
                : "ঐচ্ছিক মন্তব্য / কারণ (যেমন: পারিবারিক প্রয়োজনে অগ্রিম অনুমোদিত ছুটি)"
            }
            className="input-institutional !py-2 text-xs sm:text-sm"
          />
        </div>
      </form>

      {/* Submitted Leaves History */}
      {recentLeaves && recentLeaves.length > 0 && (
        <div className="pt-3 border-t border-border-soft/50 space-y-2.5">
          <h3 className="text-xs font-black text-primary uppercase tracking-wide flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-accent" />
            <span>
              {isEn ? "Your Recent Leave Records" : "আপনার সাম্প্রতিক ছুটির রেকর্ড"}
            </span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {recentLeaves.map((lv) => {
              const id = lv.id || lv._id;
              const isAdvance = lv.leaveType === "advance";
              return (
                <div
                  key={id}
                  className="p-3 rounded-xl bg-surface-tint/50 border border-border-soft flex items-start justify-between gap-2 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary text-white font-bold text-[11px]">
                        <CheckCircle2 className="w-3 h-3" />
                        {lv.applicationNo}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white border border-border-soft text-primary font-bold text-[10px]">
                        {isAdvance
                          ? isEn
                            ? "Advance Leave"
                            : "অগ্রিম ছুটি"
                          : isEn
                            ? "Absence Resolution"
                            : "অনুপস্থিতি নিষ্পত্তি"}
                      </span>
                    </div>

                    <p className="font-ubuntu font-bold text-slate-800">
                      {lv.startDate === lv.endDate
                        ? lv.startDate
                        : `${lv.startDate} → ${lv.endDate}`}
                    </p>

                    <p className="text-slate-600 font-semibold">
                      {isEn
                        ? `Approved: ${lv.approvedDays || 0}d`
                        : `● অনুমোদিত ছুটি: ${toBengaliNumber(lv.approvedDays || 0)} দিন`}
                      {lv.unapprovedDays > 0
                        ? isEn
                          ? ` | Unapproved: ${lv.unapprovedDays}d`
                          : ` | ✖ অননুমোদিত: ${toBengaliNumber(lv.unapprovedDays)} দিন`
                        : ""}
                    </p>

                    {lv.remarks && (
                      <p className="text-[11px] text-slate-500 truncate">
                        {lv.remarks}
                      </p>
                    )}
                  </div>

                  {isAdvance && (
                    <button
                      type="button"
                      disabled={deletingId === id}
                      onClick={() => handleDeleteLeave(id, lv.applicationNo)}
                      className="p-1.5 rounded-lg border border-rose-300 bg-white text-rose-700 hover:bg-rose-600 hover:text-white transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                      title={isEn ? "Cancel Leave" : "বাতিল করুন"}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
