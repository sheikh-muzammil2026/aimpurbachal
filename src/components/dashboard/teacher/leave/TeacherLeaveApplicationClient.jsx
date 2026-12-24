"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import { serverRequest } from "@/lib/serverActionClient";
import siteConfig from "@/config/siteConfig";
import { getDhakaTime } from "@/lib/attendance-config";
import TeacherLeaveApplicationPrintLayout, {
  DEFAULT_LEAVE_SUBJECTS,
  DEFAULT_YEARLY_CASUAL_LEAVE_DAYS,
  TeacherLeavePrintButton,
  computeCasualLeaveSummary,
  formatBengaliDate,
  getBengaliWeekday,
  toBengaliDigits,
  toPaddedBengaliDays,
} from "@/components/print/TeacherLeaveApplicationPrintLayout";
import { useReliablePrint } from "@/components/print/VoucherSharedParts";
import {
  FileText,
  CalendarPlus,
  History,
  Send,
  Printer,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  Eye,
  X,
  Info,
  ArrowLeft,
} from "lucide-react";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

const DEPARTMENT_SUGGESTIONS = [
  "একাডেমিক",
  "হিফজ",
  "প্রি-হিফজ",
  "নাজেরা",
  "প্রাথমিক",
  "মাধ্যমিক",
  "প্রশাসন",
];

function calcInclusiveDays(fromStr, toStr) {
  if (!fromStr || !toStr || toStr < fromStr) return 0;
  const [y1, m1, d1] = fromStr.split("-").map(Number);
  const [y2, m2, d2] = toStr.split("-").map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 0;
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.floor((utc2 - utc1) / (24 * 60 * 60 * 1000)) + 1;
}

function StatusBadge({ status }) {
  const s = String(status || "pending").toLowerCase();
  if (s === "approved") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" />
        অনুমোদিত
      </span>
    );
  }
  if (s === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
        <XCircle className="w-3 h-3" />
        প্রত্যাখ্যাত
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
      <Clock className="w-3 h-3" />
      অপেক্ষমাণ
    </span>
  );
}

export default function TeacherLeaveApplicationClient({
  initialEmail = "",
  initialUser = null,
  initialPayload = null,
}) {
  const { data: session } = authClient.useSession();
  const effectiveEmail = (
    session?.user?.email ||
    initialUser?.email ||
    initialEmail ||
    ""
  )
    .trim()
    .toLowerCase();

  const todayStr = useMemo(() => getDhakaTime().dateStr, []);

  // Backend-hydrated teacher profile, yearly casual summary & application history
  const [teacherInfo, setTeacherInfo] = useState(
    initialPayload?.teacher || {
      name: initialUser?.name || "",
      teacherId: "",
      department: "",
      designation: "",
      email: effectiveEmail,
    },
  );
  const [yearlySummary, setYearlySummary] = useState(
    initialPayload?.summary ||
      computeCasualLeaveSummary({
        yearlyLimit: DEFAULT_YEARLY_CASUAL_LEAVE_DAYS,
        usedDays: 0,
        approvedDays: null,
      }),
  );
  const [applications, setApplications] = useState(
    Array.isArray(initialPayload?.data) ? initialPayload.data : [],
  );
  const [loadingList, setLoadingList] = useState(!initialPayload);
  const [submitting, setSubmitting] = useState(false);

  // Form states (2 modes: "advance" | "past")
  const [leaveType, setLeaveType] = useState("advance");
  const [applicationDate, setApplicationDate] = useState(todayStr);
  const [subject, setSubject] = useState(DEFAULT_LEAVE_SUBJECTS.advance);
  const [department, setDepartment] = useState(
    initialPayload?.teacher?.department || "",
  );
  const [reason, setReason] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Live preview / Print modal state
  const [previewApp, setPreviewApp] = useState(null);
  const liveDraftPrintRef = useRef(null);
  const modalPrintRef = useRef(null);

  const fromDay = useMemo(() => getBengaliWeekday(fromDate), [fromDate]);
  const toDay = useMemo(() => getBengaliWeekday(toDate), [toDate]);
  const totalDays = useMemo(
    () => calcInclusiveDays(fromDate, toDate),
    [fromDate, toDate],
  );

  // Switch between Advance Leave and Past Leave Approval forms
  const handleSelectLeaveType = (nextType) => {
    setLeaveType(nextType);
    if (
      !subject.trim() ||
      subject.trim() === DEFAULT_LEAVE_SUBJECTS.advance ||
      subject.trim() === DEFAULT_LEAVE_SUBJECTS.past
    ) {
      setSubject(DEFAULT_LEAVE_SUBJECTS[nextType]);
    }
  };

  // Fetch teacher's leave applications & live DB yearly summary
  const fetchMyApplications = useCallback(
    async (targetEmail) => {
      const emailToUse = (targetEmail || effectiveEmail || "").trim().toLowerCase();
      if (!emailToUse) return;

      try {
        setLoadingList(true);
        const res = await serverRequest(
          `${API_BASE}/api/leave-applications/my?teacherEmail=${encodeURIComponent(emailToUse)}`,
          {
            method: "GET",
            headers: { "x-user-email": emailToUse },
            cache: "no-store",
          },
        );
        const json = await res.json();
        if (res.ok && json?.success) {
          if (json.teacher) {
            setTeacherInfo(json.teacher);
            setDepartment((prev) => prev || json.teacher.department || "");
          }
          if (json.summary) {
            setYearlySummary(json.summary);
          }
          setApplications(Array.isArray(json.data) ? json.data : []);
        }
      } catch (err) {
        console.error("Failed to fetch teacher leave applications:", err);
      } finally {
        setLoadingList(false);
      }
    },
    [effectiveEmail],
  );

  // Hydrate client-side if server didn't have session email on initial render
  useEffect(() => {
    if (!initialPayload && effectiveEmail) {
      const timer = setTimeout(() => {
        fetchMyApplications(effectiveEmail);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [initialPayload, effectiveEmail, fetchMyApplications]);

  // Re-fetch yearly summary when fromDate crosses into a different calendar year
  useEffect(() => {
    if (!effectiveEmail || !fromDate || !/^\d{4}-/.test(fromDate)) return;
    const selectedYr = fromDate.slice(0, 4);
    let active = true;
    const loadSummaryForYear = async () => {
      try {
        const res = await serverRequest(
          `${API_BASE}/api/leave-applications/summary?teacherEmail=${encodeURIComponent(effectiveEmail)}&year=${encodeURIComponent(selectedYr)}`,
          {
            method: "GET",
            headers: { "x-user-email": effectiveEmail },
            cache: "no-store",
          },
        );
        const json = await res.json();
        if (active && res.ok && json?.success && json.summary) {
          setYearlySummary(json.summary);
        }
      } catch (_) {}
    };
    loadSummaryForYear();
    return () => {
      active = false;
    };
  }, [effectiveEmail, fromDate]);

  // Submit new leave application to Express backend
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!effectiveEmail) {
      toast.error("শিক্ষক অ্যাকাউন্ট পাওয়া যায়নি। অনুগ্রহ করে পুনরায় লগইন করুন।");
      return;
    }
    if (!department.trim()) {
      toast.error("আপনার বিভাগ উল্লেখ করুন।");
      return;
    }
    if (!reason.trim()) {
      toast.error("ছুটির কারণ উল্লেখ করুন।");
      return;
    }
    if (!fromDate || !toDate) {
      toast.error("ছুটির শুরুর ও শেষের তারিখ নির্বাচন করুন।");
      return;
    }
    if (toDate < fromDate) {
      toast.error("শেষের তারিখ শুরুর তারিখের আগে হতে পারবে না।");
      return;
    }
    if (totalDays <= 0 || totalDays > 90) {
      toast.error("মোট ছুটির দিন সংখ্যা ১ থেকে ৯০ দিনের মধ্যে হতে হবে।");
      return;
    }

    try {
      setSubmitting(true);
      const res = await serverRequest(`${API_BASE}/api/leave-applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": effectiveEmail,
        },
        body: JSON.stringify({
          teacherEmail: effectiveEmail,
          leaveType,
          applicationDate,
          subject: subject.trim() || DEFAULT_LEAVE_SUBJECTS[leaveType],
          department: department.trim(),
          reason: reason.trim(),
          fromDate,
          fromDay,
          toDate,
          toDay,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "ছুটির আবেদন জমা দেওয়া যায়নি।");
      }

      toast.success(
        json.message || "আপনার ছুটির আবেদন সফলভাবে জমা হয়েছে!",
      );

      setReason("");
      setFromDate("");
      setToDate("");
      setSubject(DEFAULT_LEAVE_SUBJECTS[leaveType]);

      await fetchMyApplications(effectiveEmail);
    } catch (err) {
      console.error("Leave application submit error:", err);
      toast.error(err.message || "সার্ভারের সাথে যোগাযোগে সমস্যা হয়েছে।");
    } finally {
      setSubmitting(false);
    }
  };

  // Draft preview props for live A4 sheet
  const draftPrintProps = useMemo(
    () => ({
      leaveType,
      applicationDate,
      subject: subject.trim() || DEFAULT_LEAVE_SUBJECTS[leaveType],
      department: department.trim(),
      reason: reason.trim(),
      fromDate,
      fromDay,
      toDate,
      toDay,
      totalDays: totalDays > 0 ? totalDays : "",
      teacherName: teacherInfo?.name || session?.user?.name || "",
      teacherId: teacherInfo?.teacherId || "",
      status: "pending",
      applicationNumber: "",
      leaveSummary: yearlySummary,
    }),
    [
      leaveType,
      applicationDate,
      subject,
      department,
      reason,
      fromDate,
      fromDay,
      toDate,
      toDay,
      totalDays,
      teacherInfo,
      session?.user?.name,
      yearlySummary,
    ],
  );

  const handlePrintDraft = useReliablePrint({
    contentRef: liveDraftPrintRef,
    documentTitle: `Leave-Application-Draft-${teacherInfo?.teacherId || "Teacher"}`,
    size: "A4 portrait",
    margin: "0mm",
    extraCss: `
      html, body {
        width: 210mm !important;
        min-height: 297mm !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        color: #000000 !important;
      }
      .teacher-leave-a4-sheet {
        width: 210mm !important;
        max-width: 210mm !important;
        min-height: 297mm !important;
        margin: 0 !important;
        box-shadow: none !important;
        border: none !important;
      }
    `,
  });

  const handlePrintModal = useReliablePrint({
    contentRef: modalPrintRef,
    documentTitle: `Leave-Application-${previewApp?.application_no || previewApp?.teacherId || "A4"}`,
    size: "A4 portrait",
    margin: "0mm",
    extraCss: `
      html, body {
        width: 210mm !important;
        min-height: 297mm !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        color: #000000 !important;
      }
      .teacher-leave-a4-sheet {
        width: 210mm !important;
        max-width: 210mm !important;
        min-height: 297mm !important;
        margin: 0 !important;
        box-shadow: none !important;
        border: none !important;
      }
    `,
  });

  const summaryLimit = yearlySummary?.yearlyLimit ?? DEFAULT_YEARLY_CASUAL_LEAVE_DAYS;
  const summaryUsed = yearlySummary?.usedDays ?? 0;
  const summaryRemaining = Math.max(0, summaryLimit - summaryUsed);
  const summaryExceeded = Math.max(0, summaryUsed - summaryLimit);

  return (
    <div className="space-y-6 pb-12 font-bornomala">
      {/* 1. Top Header Banner */}
      <div className="bg-white rounded-2xl border border-border-soft p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-surface-tint text-primary border border-border-soft">
              <FileText className="w-3.5 h-3.5 text-accent" />
              শিক্ষক ছুটির আবেদন পোর্টাল
            </span>
            <span className="text-xs font-semibold text-slate-500">
              {siteConfig.name.headerBn}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-primary tracking-tight">
            ছুটির আবেদন ফরম ও A4 প্রিন্ট
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            অগ্রিম ছুটি অথবা অতীতের কাটিয়ে আসা ছুটি মঞ্জুরের জন্য আবেদন জমা দিন এবং অফিসিয়াল A4 ফরম্যাটে প্রিন্ট/ডাউনলোড করুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/teacher/teachers-attendance"
            className="btn-secondary !py-2 !px-3.5 text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>ডিজিটাল হাজিরা</span>
          </Link>
          <button
            type="button"
            onClick={() => fetchMyApplications(effectiveEmail)}
            disabled={loadingList}
            className="btn-secondary !py-2 !px-3.5 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? "animate-spin" : ""}`} />
            <span>রিফ্রেশ</span>
          </button>
        </div>
      </div>

      {/* 2. Read-Only Yearly Casual Leave Summary Strip (Computed Strictly on Backend) */}
      <div className="bg-white rounded-2xl border border-border-soft p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-black text-primary flex items-center gap-1.5">
            <Info className="w-4 h-4 text-accent" />
            <span>
              বাৎসরিক নৈমিত্তিক ছুটির হিসাব (শুধুমাত্র দেখার জন্য — অটো ক্যালকুলেটেড)
            </span>
          </h2>
          <span className="text-[11px] font-bold text-slate-500">
            অনুমোদিত আবেদনসমূহের ভিত্তিতে হিসাবকৃত
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center">
          <div className="p-2.5 rounded-xl bg-surface-tint/60 border border-border-soft">
            <p className="text-[11px] font-bold text-slate-600">নৈমিত্তিক মোট ছুটি</p>
            <p className="text-base font-black text-primary mt-0.5">
              {toPaddedBengaliDays(summaryLimit)} দিন
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50/70 border border-sky-200">
            <p className="text-[11px] font-bold text-slate-600">ভোগকৃত</p>
            <p className="text-base font-black text-sky-900 mt-0.5">
              {toPaddedBengaliDays(summaryUsed)} দিন
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-[11px] font-bold text-slate-600">অনুমোদিত (চলতি)</p>
            <p className="text-base font-black text-slate-500 mt-0.5">—</p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-[11px] font-bold text-slate-600">মোট</p>
            <p className="text-base font-black text-slate-900 mt-0.5">
              {toPaddedBengaliDays(summaryUsed)} দিন
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <p className="text-[11px] font-bold text-emerald-800">অবশিষ্ট</p>
            <p className="text-base font-black text-emerald-900 mt-0.5">
              {toPaddedBengaliDays(summaryRemaining)} দিন
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-200">
            <p className="text-[11px] font-bold text-rose-800">অতিরিক্ত</p>
            <p className="text-base font-black text-rose-900 mt-0.5">
              {toPaddedBengaliDays(summaryExceeded)} দিন
            </p>
          </div>
        </div>
      </div>

      {/* 3. Main Split Workspace: Leave Application Form + Live A4 B&W Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Form (5 cols on xl) */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-border-soft p-5 sm:p-6 shadow-xs space-y-5">
          {/* 2 Application Mode Tabs */}
          <div className="space-y-1.5">
            <label className="block text-xs font-black text-primary">
              আবেদনের ধরন নির্বাচন করুন *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSelectLeaveType("advance")}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  leaveType === "advance"
                    ? "bg-primary text-white border-primary shadow-sm"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:border-primary/40"
                }`}
              >
                <div className="flex items-center gap-1.5 font-black text-xs sm:text-sm">
                  <CalendarPlus className="w-4 h-4 shrink-0" />
                  <span>অগ্রিম ছুটি (Advance)</span>
                </div>
                <p
                  className={`text-[11px] mt-1 ${
                    leaveType === "advance" ? "text-white/85" : "text-slate-500"
                  }`}
                >
                  আগামী দিনের ছুটির জন্য পূর্বানুমতির আবেদন
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleSelectLeaveType("past")}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  leaveType === "past"
                    ? "bg-primary text-white border-primary shadow-sm"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:border-primary/40"
                }`}
              >
                <div className="flex items-center gap-1.5 font-black text-xs sm:text-sm">
                  <History className="w-4 h-4 shrink-0" />
                  <span>অতীতের ছুটি মঞ্জুর</span>
                </div>
                <p
                  className={`text-[11px] mt-1 ${
                    leaveType === "past" ? "text-white/85" : "text-slate-500"
                  }`}
                >
                  ইতিমধ্যে অনুপস্থিত থাকা ছুটির অনুমোদনের আবেদন
                </p>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Auto-filled Read-Only Teacher Identity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-surface-tint/50 border border-border-soft text-xs">
              <div>
                <span className="text-slate-500 font-bold block">শিক্ষকের নাম</span>
                <span className="font-black text-primary">
                  {teacherInfo?.name || session?.user?.name || "—"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-bold block">আইডি নং</span>
                <span className="font-mono font-black text-primary">
                  {teacherInfo?.teacherId || "—"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-primary mb-1">
                  আবেদনের তারিখ *
                </label>
                <input
                  type="date"
                  required
                  value={applicationDate}
                  onChange={(e) => setApplicationDate(e.target.value)}
                  className="input-institutional !py-2 text-sm font-ubuntu"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-primary mb-1">
                  বিভাগ (Department) *
                </label>
                <input
                  type="text"
                  list="teacher-leave-departments"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="যেমন: একাডেমিক / হিফজ / প্রি-হিফজ"
                  className="input-institutional !py-2 text-sm"
                />
                <datalist id="teacher-leave-departments">
                  {DEPARTMENT_SUGGESTIONS.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-primary mb-1">
                বিষয় *
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="input-institutional !py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-primary mb-1">
                ছুটির কারণ (সংক্ষিপ্তভাবে লিখুন) *
              </label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="যেমন: পারিবারিক জরুরি কাজের / শারীরিক অসুস্থতার"
                className="input-institutional !py-2 text-sm"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                বাক্যে যুক্ত হবে: &ldquo;আমার <strong>{reason || "..."}</strong> জন্য...&rdquo;
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-primary mb-1">
                  শুরুর তারিখ (হইতে) *
                </label>
                <input
                  type="date"
                  required
                  value={fromDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFromDate(val);
                    if (!toDate || toDate < val) {
                      setToDate(val);
                    }
                  }}
                  className="input-institutional !py-2 text-sm font-ubuntu"
                />
                {fromDay && (
                  <p className="text-[11px] font-bold text-accent mt-1">
                    বার: {fromDay}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-primary mb-1">
                  শেষের তারিখ (পর্যন্ত) *
                </label>
                <input
                  type="date"
                  required
                  min={fromDate || undefined}
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="input-institutional !py-2 text-sm font-ubuntu"
                />
                {toDay && (
                  <p className="text-[11px] font-bold text-accent mt-1">
                    বার: {toDay}
                  </p>
                )}
              </div>
            </div>

            {/* Auto-Calculated Total Days */}
            <div className="px-3.5 py-2.5 rounded-xl bg-surface-tint/60 border border-border-soft flex items-center justify-between text-xs font-bold">
              <span className="text-slate-700">মোট আবেদনকৃত ছুটির দিন (স্বয়ংক্রিয়):</span>
              <span className="px-2.5 py-0.5 rounded-lg bg-primary text-white font-black">
                {totalDays > 0 ? `${toBengaliDigits(totalDays)} দিন` : "০ দিন"}
              </span>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={submitting || totalDays <= 0}
                className="btn-primary flex-1 !py-2.5 text-sm disabled:opacity-50"
              >
                {submitting ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>
                  {submitting ? "আবেদন জমা হচ্ছে..." : "ছুটির আবেদন জমা দিন"}
                </span>
              </button>

              <button
                type="button"
                onClick={handlePrintDraft}
                className="btn-secondary !py-2.5 !px-4 text-sm"
                title="বর্তমান ফরমের A4 প্রিন্ট/PDF ডাউনলোড"
              >
                <Printer className="w-4 h-4" />
                <span>A4 প্রিন্ট</span>
              </button>
            </div>
          </form>
        </div>

        {/* RIGHT: Live A4 Black & White Preview (7 cols on xl) */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-border-soft p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-black text-primary">
                লাইভ A4 প্রিন্ট প্রিভিউ (সাদা-কালো অফিসিয়াল ফরম্যাট)
              </h2>
              <p className="text-[11px] text-slate-500">
                প্রিন্ট বা PDF ডাউনলোড করলে ঠিক এই A4 ফরম্যাটেই বের হবে।
              </p>
            </div>
            <button
              type="button"
              onClick={handlePrintDraft}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>প্রিন্ট / PDF</span>
            </button>
          </div>

          <div className="overflow-x-auto bg-slate-100 p-3 sm:p-4 rounded-xl border border-slate-200">
            <div ref={liveDraftPrintRef} className="inline-block shadow-md bg-white">
              <TeacherLeaveApplicationPrintLayout {...draftPrintProps} />
            </div>
          </div>
        </div>
      </div>

      {/* 4. Submitted Leave Applications History */}
      <div className="bg-white rounded-2xl border border-border-soft shadow-xs overflow-hidden">
        <div className="px-5 py-4 bg-surface-tint/60 border-b border-border-soft flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-primary flex items-center gap-2">
            <History className="w-4 h-4 text-accent" />
            <span>আপনার জমাকৃত ছুটির আবেদনসমূহ ({toBengaliDigits(applications.length)})</span>
          </h2>
        </div>

        {loadingList ? (
          <div className="p-10 text-center text-xs font-bold text-slate-500">
            আবেদন তালিকা লোড হচ্ছে...
          </div>
        ) : applications.length === 0 ? (
          <div className="p-10 text-center text-xs sm:text-sm text-slate-500">
            এখনো কোনো ছুটির আবেদন জমা দেওয়া হয়নি। উপরের ফরম থেকে নতুন আবেদন জমা দিন।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-black">
                <tr>
                  <th className="px-4 py-3">আবেদন নং ও ধরন</th>
                  <th className="px-4 py-3">ছুটির তারিখ ও দিন</th>
                  <th className="px-4 py-3">কারণ ও বিভাগ</th>
                  <th className="px-4 py-3">অবস্থা</th>
                  <th className="px-4 py-3 text-right">A4 প্রিন্ট</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => {
                  const printProps = {
                    leaveType: app.leaveType,
                    applicationDate: app.applicationDate,
                    subject: app.subject,
                    department: app.department,
                    reason: app.reason,
                    fromDate: app.fromDate,
                    fromDay: app.fromDay,
                    toDate: app.toDate,
                    toDay: app.toDay,
                    totalDays: app.totalDays,
                    teacherName: app.teacherName,
                    teacherId: app.teacherId,
                    status: app.status,
                    applicationNumber: app.application_no || "",
                    leaveSummary: app.leaveSummary,
                    approvedDays: app.approvedDays,
                  };

                  return (
                    <tr key={app._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 space-y-1">
                        {app.application_no ? (
                          <span className="inline-block px-2 py-0.5 rounded bg-primary text-white font-mono font-bold text-xs">
                            #{app.application_no}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-400">
                            অনুমোদনের পর জারি হবে
                          </span>
                        )}
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded bg-surface-tint text-primary font-bold text-[11px]">
                            {app.leaveType === "past"
                              ? "অতীতের ছুটি মঞ্জুর"
                              : "অগ্রিম ছুটি"}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">
                          {formatBengaliDate(app.fromDate)} —{" "}
                          {formatBengaliDate(app.toDate)}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          আবেদনকৃত: {toBengaliDigits(app.totalDays)} দিন
                          {app.status === "approved" && app.approvedDays !== null
                            ? ` • অনুমোদিত: ${toBengaliDigits(app.approvedDays)} দিন`
                            : ""}
                        </p>
                      </td>

                      <td className="px-4 py-3 max-w-xs">
                        <p className="font-semibold text-slate-800 truncate">
                          {app.reason}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          বিভাগ: {app.department}
                        </p>
                        {app.adminRemarks && (
                          <p className="text-[11px] text-primary font-semibold mt-0.5">
                            মন্তব্য: {app.adminRemarks}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge status={app.status} />
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewApp(app)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 text-xs font-bold cursor-pointer"
                            title="A4 প্রিভিউ দেখুন"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>দেখুন</span>
                          </button>

                          <TeacherLeavePrintButton
                            applicationProps={printProps}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-black text-xs font-bold cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>প্রিন্ট</span>
                          </TeacherLeavePrintButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 5. A4 Preview & Print Modal */}
      {previewApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-black">
                <FileText className="w-4 h-4" />
                <span>
                  ছুটির আবেদন A4 প্রিভিউ
                  {previewApp.application_no
                    ? ` — আবেদন নং: ${previewApp.application_no}`
                    : ""}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>প্রিন্ট / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewApp(null)}
                  className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 bg-slate-100 flex justify-center">
              <div ref={modalPrintRef} className="inline-block shadow-lg bg-white">
                <TeacherLeaveApplicationPrintLayout
                  leaveType={previewApp.leaveType}
                  applicationDate={previewApp.applicationDate}
                  subject={previewApp.subject}
                  department={previewApp.department}
                  reason={previewApp.reason}
                  fromDate={previewApp.fromDate}
                  fromDay={previewApp.fromDay}
                  toDate={previewApp.toDate}
                  toDay={previewApp.toDay}
                  totalDays={previewApp.totalDays}
                  teacherName={previewApp.teacherName}
                  teacherId={previewApp.teacherId}
                  status={previewApp.status}
                  applicationNumber={previewApp.application_no || ""}
                  leaveSummary={previewApp.leaveSummary}
                  approvedDays={previewApp.approvedDays}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
