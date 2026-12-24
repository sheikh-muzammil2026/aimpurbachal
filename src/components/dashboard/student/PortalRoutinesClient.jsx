"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useReactToPrint } from "react-to-print";
import {
  Calendar,
  Clock,
  Printer,
  RefreshCw,
  ArrowLeft,
  ShieldAlert,
  BookOpen,
  FileText,
  MapPin,
} from "lucide-react";
import { toast } from "react-toastify";
import PrintInstitutionalHeader from "@/components/print/PrintInstitutionalHeader";
import PrintSocialFooter from "@/components/print/PrintSocialFooter";
import { toLocalizedDigits } from "@/lib/studentUtils";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

const ROUTINE_PRINT_STYLE = `
  @page {
    size: A4 portrait;
    margin: 10mm !important;
  }
  @media print {
    html, body {
      width: 210mm !important;
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
  }
`;

export default function PortalExamRoutinePage({
  initialData = {},
  initialSearchParams = {},
}) {
  const initialRes = initialData?.routineResponse?.success
    ? initialData.routineResponse
    : null;
  const initialChildren = Array.isArray(initialRes?.children)
    ? initialRes.children
    : [];

  const [data, setData] = useState(initialRes);
  const [children, setChildren] = useState(initialChildren);
  const [selectedStudentId, setSelectedStudentId] = useState(
    initialSearchParams?.studentId ||
      initialRes?.student?.studentId ||
      initialChildren[0]?.studentId ||
      "",
  );
  const [selectedExamIndex, setSelectedExamIndex] = useState(0);
  const [loading, setLoading] = useState(() => !initialRes);

  const skipInitialRef = useRef(Boolean(initialRes));
  const printRef = useRef(null);

  const examRoutines = Array.isArray(data?.examRoutines)
    ? data.examRoutines
    : [];
  const activeRoutine = examRoutines[selectedExamIndex] || examRoutines[0] || null;
  const student = data?.student || null;

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: student?.studentId
      ? `Exam-Routine-${student.studentId}`
      : "Exam-Routine",
    pageStyle: ROUTINE_PRINT_STYLE,
  });

  const fetchRoutines = useCallback(async (sid) => {
    try {
      setLoading(true);
      const url = sid
        ? `${API_BASE}/api/portal/exam-routine?studentId=${encodeURIComponent(sid)}`
        : `${API_BASE}/api/portal/exam-routine`;
      const res = await serverRequest(url, { cache: "no-store" });
      const json = await res.json();
      if (json?.success) {
        setData(json);
        setSelectedExamIndex(0);
        if (Array.isArray(json.children)) {
          setChildren(json.children);
        }
      } else {
        toast.error(json?.message || "পরীক্ষার রুটিন লোড করা যায়নি");
      }
    } catch (err) {
      console.error("Portal exam routine error:", err);
      toast.error("পরীক্ষার রুটিন লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (skipInitialRef.current) {
      skipInitialRef.current = false;
      return;
    }
    fetchRoutines(selectedStudentId);
  }, [selectedStudentId, fetchRoutines]);

  const ld = (v) => toLocalizedDigits(v, "bn");

  if (!loading && data?.unlinked) {
    return (
      <div className="dashboard-container font-bornomala">
        <div className="max-w-xl mx-auto mt-10 bg-surface-card border border-border-soft rounded-3xl p-8 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="text-lg font-black text-primary">
            শিক্ষার্থী আইডি যুক্ত করা হয়নি
          </h2>
          <p className="text-xs text-text-muted">{data.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container font-bornomala space-y-6 text-text-body">
      {/* Header & Controls */}
      <div className="bg-surface-card p-5 sm:p-6 rounded-3xl border border-border-soft/50 shadow-xs space-y-4 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              href="/dashboard/parent"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:text-primary"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>পোর্টাল ড্যাশবোর্ডে ফিরে যান</span>
            </Link>
            <h1 className="text-xl sm:text-2xl font-black text-primary flex items-center gap-2">
              <Clock className="w-6 h-6 text-accent" />
              <span>নিজস্ব পরীক্ষার রুটিন</span>
            </h1>
            <p className="text-xs text-text-muted">
              {student
                ? `${student.name} • আইডি: ${student.studentId} • শ্রেণি: ${student.className} (${student.division || "সাধারণ"})`
                : "শুধুমাত্র আপনার শ্রেণির পরীক্ষার সময়সূচি"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {children.length > 1 && (
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="px-3 py-2 bg-surface-subtle border border-border-soft rounded-xl text-xs font-bold text-text-body"
              >
                {children.map((c) => (
                  <option key={c.studentId} value={c.studentId}>
                    {c.name} ({c.className}) — ID: {c.studentId}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => fetchRoutines(selectedStudentId)}
              disabled={loading}
              className="p-2.5 bg-surface-tint hover:bg-border-soft/30 rounded-xl text-primary transition-colors cursor-pointer"
              title="রিফ্রেশ করুন"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            {activeRoutine && (
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>রুটিন প্রিন্ট করুন</span>
              </button>
            )}
          </div>
        </div>

        {/* Exam Selector Pills (if multiple published exam routines exist for this class) */}
        {examRoutines.length > 1 && (
          <div className="flex flex-wrap gap-2 pt-3 border-t border-border-soft/40">
            {examRoutines.map((rt, idx) => (
              <button
                key={rt._id || idx}
                type="button"
                onClick={() => setSelectedExamIndex(idx)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  selectedExamIndex === idx
                    ? "bg-primary text-white shadow-xs"
                    : "bg-surface-subtle text-text-body border border-border-soft/50 hover:bg-surface-tint"
                }`}
              >
                {rt.examTitle}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="bg-surface-card rounded-3xl border border-border-soft/50 p-12 text-center text-sm text-text-muted">
          পরীক্ষার রুটিন লোড হচ্ছে...
        </div>
      ) : !activeRoutine ? (
        <div className="max-w-xl mx-auto bg-surface-card border border-border-soft rounded-3xl p-10 text-center space-y-3 shadow-xs">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
          <h2 className="text-lg font-black text-primary">
            আপনার শ্রেণির কোনো পরীক্ষার রুটিন প্রকাশিত হয়নি
          </h2>
          <p className="text-xs text-text-muted leading-relaxed">
            {student?.className
              ? `বর্তমানে "${student.className}" শ্রেণির জন্য কোনো আসন্ন পরীক্ষার রুটিন পাওয়া যায়নি। কর্তৃপক্ষ রুটিন প্রকাশ করলে এখানে স্বয়ংক্রিয়ভাবে দেখা যাবে।`
              : "বর্তমানে কোনো পরীক্ষার রুটিন পাওয়া যায়নি।"}
          </p>
        </div>
      ) : (
        <div
          ref={printRef}
          className="bg-white text-slate-900 max-w-4xl mx-auto p-6 sm:p-8 rounded-3xl border-2 border-gold-accent shadow-xs print:shadow-none print:rounded-none print:max-w-none space-y-5"
        >
          <PrintInstitutionalHeader />

          <div className="text-center space-y-1">
            <span className="inline-block bg-primary text-white font-black px-5 py-1.5 rounded-full text-xs border border-gold-accent">
              {activeRoutine.examTitle} — সময়সূচি
            </span>
            <p className="text-xs font-bold text-slate-600">
              {activeRoutine.gregorianYear
                ? `শিক্ষাবর্ষ: ${ld(activeRoutine.gregorianYear)}`
                : ""}
              {activeRoutine.hijriYear
                ? ` • ${activeRoutine.hijriYear}`
                : ""}
            </p>
          </div>

          {/* Student Context Banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface-subtle p-4 rounded-2xl border border-border-soft/50 text-xs">
            <div>
              <span className="text-text-muted block">শিক্ষার্থীর নাম:</span>
              <strong className="font-black text-slate-900">
                {student?.name || "—"}
              </strong>
            </div>
            <div>
              <span className="text-text-muted block">শিক্ষার্থী আইডি ও রোল:</span>
              <strong className="font-mono font-bold text-primary">
                {ld(student?.studentId || "—")}
                {student?.roll ? ` (রোল: ${ld(student.roll)})` : ""}
              </strong>
            </div>
            <div>
              <span className="text-text-muted block">শ্রেণি:</span>
              <strong className="font-black text-slate-900">
                {activeRoutine.className || student?.className || "—"}
              </strong>
            </div>
            <div>
              <span className="text-text-muted block">পরীক্ষা হল ও আসন:</span>
              <strong className="font-bold text-slate-900 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-accent shrink-0 print:hidden" />
                {student?.hallNo || student?.seatNo
                  ? `হল ${ld(student.hallNo || "—")} • আসন ${ld(student.seatNo || "—")}`
                  : "নির্ধারিত হলে দেখা যাবে"}
              </strong>
            </div>
          </div>

          {/* Filtered Student-Only Schedule Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-300 text-xs sm:text-sm">
              <thead>
                <tr className="bg-primary text-white font-bold">
                  <th className="border border-slate-300 p-2.5 text-center w-12">
                    ক্র.
                  </th>
                  <th className="border border-slate-300 p-2.5 text-left">
                    তারিখ
                  </th>
                  {activeRoutine.schedule.some((s) => s.hijri) && (
                    <th className="border border-slate-300 p-2.5 text-left">
                      হিজরী
                    </th>
                  )}
                  <th className="border border-slate-300 p-2.5 text-left">
                    বার
                  </th>
                  <th className="border border-slate-300 p-2.5 text-left">
                    বিষয়
                  </th>
                </tr>
              </thead>
              <tbody>
                {activeRoutine.schedule.map((row, idx) => (
                  <tr key={row.id || idx} className="even:bg-slate-50">
                    <td className="border border-slate-300 p-2.5 text-center font-bold">
                      {ld(idx + 1)}
                    </td>
                    <td className="border border-slate-300 p-2.5 font-mono font-bold text-slate-900">
                      {ld(row.date || "—")}
                    </td>
                    {activeRoutine.schedule.some((s) => s.hijri) && (
                      <td className="border border-slate-300 p-2.5 text-slate-600">
                        {ld(row.hijri || "—")}
                      </td>
                    )}
                    <td className="border border-slate-300 p-2.5 text-slate-700 font-semibold">
                      {row.day || "—"}
                    </td>
                    <td className="border border-slate-300 p-2.5 font-black text-primary flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-accent shrink-0 print:hidden" />
                      <span>{row.subject}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {activeRoutine.note && (
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950">
              <strong className="font-black">পরীক্ষার সময় ও নির্দেশনা: </strong>
              <span>{activeRoutine.note}</span>
            </div>
          )}

          {/* Direct CTA to Admit Card (print hidden) */}
          <div className="flex justify-end pt-2 print:hidden">
            <Link
              href={`/dashboard/parent/admit-card?studentId=${encodeURIComponent(student?.studentId || "")}&examName=${encodeURIComponent(activeRoutine.examTitle || "")}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors"
            >
              <FileText className="w-4 h-4" />
              <span>এই পরীক্ষার প্রবেশপত্র দেখুন</span>
            </Link>
          </div>

          <PrintSocialFooter className="mt-4 pt-2 border-t border-slate-200" />
        </div>
      )}
    </div>
  );
}
