"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useReactToPrint } from "react-to-print";
import {
  Award,
  ArrowLeft,
  Printer,
  RefreshCw,
  ShieldAlert,
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { toast } from "react-toastify";
import siteConfig from "@/config/siteConfig";
import DueGateBanner from "@/components/dashboard/student/DueGateBanner";
import PrintInstitutionalHeader from "@/components/print/PrintInstitutionalHeader";
import PrintSignatures from "@/components/print/PrintSignatures";
import PrintSocialFooter from "@/components/print/PrintSocialFooter";
import {
  getCTMarkState,
  getModelTestMarkState,
} from "@/lib/resultCalculations";
import { RECENT_SESSION_YEARS, toLocalizedDigits } from "@/lib/studentUtils";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

const EXAM_OPTIONS = [
  { value: "term1", label: "১ম সাময়িক পরীক্ষা" },
  { value: "term2", label: "২য় সাময়িক পরীক্ষা" },
  { value: "annual", label: "বার্ষিক পরীক্ষা" },
];

const TAB_OPTIONS = [
  { value: "term", label: "সাময়িক ফলাফল" },
  { value: "ct", label: "ক্লাস টেস্ট (CT)" },
  { value: "modelTest", label: "মডেল টেস্ট" },
];

const RESULT_PRINT_STYLE = `
  @page {
    size: A4 portrait;
    margin: 8mm !important;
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

export default function PortalResultsPage({
  initialData = {},
  initialSearchParams = {},
}) {
  const initialRes = initialData?.resultResponse || null;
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
  const [year, setYear] = useState(
    initialSearchParams?.year || siteConfig.academicSession.currentBn,
  );
  const [examType, setExamType] = useState(
    initialSearchParams?.examType || "term1",
  );
  const [activeTab, setActiveTab] = useState(
    initialSearchParams?.tab || "term",
  );
  const [loading, setLoading] = useState(() => !initialRes);

  const skipInitialRef = useRef(Boolean(initialRes));
  const printRef = useRef(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: data?.student?.studentId
      ? `Result-Sheet-${data.student.studentId}-${year}`
      : `Result-Sheet-${year}`,
    pageStyle: RESULT_PRINT_STYLE,
  });

  const fetchResults = useCallback(async (sid, yr, exam, tab) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        year: yr,
        examType: exam,
        tab,
      });
      if (sid) params.set("studentId", sid);

      const res = await serverRequest(
        `${API_BASE}/api/portal/results?${params.toString()}`,
        { cache: "no-store" },
      );
      const json = await res.json();
      setData(json);
      if (Array.isArray(json?.children)) {
        setChildren(json.children);
      }
      if (!json?.success && !json?.blockedByDue) {
        toast.error(json?.message || "ফলাফল লোড করা যায়নি");
      }
    } catch (err) {
      console.error("Portal results fetch error:", err);
      toast.error("ফলাফল লোড করতে সার্ভারে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (skipInitialRef.current) {
      skipInitialRef.current = false;
      return;
    }
    fetchResults(selectedStudentId, year, examType, activeTab);
  }, [selectedStudentId, year, examType, activeTab, fetchResults]);

  const ld = (v) => toLocalizedDigits(v, "bn");
  const student = data?.student || null;
  const blockedByDue = Boolean(data?.blockedByDue);
  const isScopePublished = Boolean(data?.isScopePublished);
  const summary = data?.summary || null;
  const results = Array.isArray(data?.results) ? data.results : [];

  const activeExamLabel =
    EXAM_OPTIONS.find((e) => e.value === examType)?.label || "সাময়িক পরীক্ষা";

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
              <Award className="w-6 h-6 text-accent" />
              <span>প্রকাশিত ফলাফল পত্র (Result Sheet)</span>
            </h1>
            <p className="text-xs text-text-muted">
              {student
                ? `${student.name} • আইডি: ${student.studentId} • শ্রেণি: ${student.className} • রোল: ${student.roll || "—"}`
                : "আপনার প্রকাশিত পরীক্ষার মার্কশিট"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {children.length > 1 && (
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="px-3 py-2 bg-surface-subtle border border-border-soft rounded-xl text-xs font-bold text-text-body"
              >
                {children.map((c) => (
                  <option key={c.studentId} value={c.studentId}>
                    {c.name} (ID: {c.studentId})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() =>
                fetchResults(selectedStudentId, year, examType, activeTab)
              }
              disabled={loading}
              className="p-2.5 bg-surface-tint hover:bg-border-soft/30 rounded-xl text-primary transition-colors cursor-pointer"
              title="রিফ্রেশ করুন"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            {!blockedByDue && isScopePublished && results.length > 0 && (
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>ফলাফল প্রিন্ট করুন</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Bar (only when not blocked by due) */}
        {!blockedByDue && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border-soft/40">
            <div className="flex flex-wrap gap-2">
              {TAB_OPTIONS.map((tOpt) => (
                <button
                  key={tOpt.value}
                  type="button"
                  onClick={() => setActiveTab(tOpt.value)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    activeTab === tOpt.value
                      ? "bg-primary text-white shadow-xs"
                      : "bg-surface-subtle text-text-body border border-border-soft/50 hover:bg-surface-tint"
                  }`}
                >
                  {tOpt.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeTab !== "modelTest" && (
                <select
                  value={examType}
                  onChange={(e) => setExamType(e.target.value)}
                  className="px-3 py-2 bg-surface-subtle border border-border-soft rounded-xl text-xs font-bold text-text-body"
                >
                  {EXAM_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="px-3 py-2 bg-surface-subtle border border-border-soft rounded-xl text-xs font-bold text-text-body"
              >
                {RECENT_SESSION_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    শিক্ষাবর্ষ {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="bg-surface-card rounded-3xl border border-border-soft/50 p-12 text-center text-sm text-text-muted">
          ফলাফল ও বকেয়া স্ট্যাটাস যাচাই হচ্ছে...
        </div>
      ) : blockedByDue ? (
        <DueGateBanner
          documentName="ফলাফল পত্র (Result Sheet)"
          dueAmount={data?.dueAmount}
          dueMonthsCount={data?.dueMonthsCount}
          sessionFeeDue={data?.sessionFeeDue}
          lateFee={data?.lateFee}
          dueVoucherPath={
            data?.dueVoucherPath || "/dashboard/parent/payments#due-voucher"
          }
          student={student}
        />
      ) : !isScopePublished ? (
        <div className="max-w-xl mx-auto bg-surface-card border border-border-soft rounded-3xl p-10 text-center space-y-3 shadow-xs">
          <Clock className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-lg font-black text-primary">
            ফলাফল এখনো প্রকাশিত হয়নি
          </h2>
          <p className="text-xs text-text-muted leading-relaxed">
            {data?.message ||
              "নির্বাচিত পরীক্ষার ফলাফল এখনো আনুষ্ঠানিকভাবে প্রকাশ করা হয়নি। ফলাফল প্রকাশ হলে এখান থেকে দেখতে ও প্রিন্ট করতে পারবেন।"}
          </p>
        </div>
      ) : (
        /* Printable A4 Result Sheet */
        <div className="overflow-x-auto">
          <div
            ref={printRef}
            className="bg-white text-slate-900 max-w-4xl mx-auto p-6 sm:p-8 rounded-3xl border-2 border-gold-accent shadow-sm print:shadow-none print:rounded-none print:max-w-none"
          >
            <PrintInstitutionalHeader />

            <div className="text-center my-4">
              <span className="inline-block bg-primary text-white font-black px-5 py-1.5 rounded-full text-xs tracking-wide border border-gold-accent">
                {activeTab === "modelTest"
                  ? `মডেল টেস্ট ফলাফল পত্র — ${ld(year)}`
                  : activeTab === "ct"
                    ? `${activeExamLabel} (ক্লাস টেস্ট / CT) — ${ld(year)}`
                    : `${activeExamLabel} ফলাফল পত্র — ${ld(year)}`}
              </span>
            </div>

            {/* Student Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface-subtle p-4 rounded-2xl border border-border-soft/50 text-xs mb-5">
              <div>
                <span className="text-text-muted block">শিক্ষার্থীর নাম:</span>
                <strong className="text-slate-900 font-black">
                  {student?.name || "—"}
                </strong>
              </div>
              <div>
                <span className="text-text-muted block">শিক্ষার্থী আইডি:</span>
                <strong className="text-primary font-mono font-black">
                  {ld(student?.studentId || "—")}
                </strong>
              </div>
              <div>
                <span className="text-text-muted block">শ্রেণি ও বিভাগ:</span>
                <strong className="text-slate-900 font-bold">
                  {student?.className || "—"}
                </strong>
              </div>
              <div>
                <span className="text-text-muted block">রোল ও মেধাস্থান:</span>
                <strong className="text-slate-900 font-bold">
                  রোল: {ld(student?.roll || "—")} • মেধাস্থান:{" "}
                  {activeTab === "modelTest"
                    ? ld(data?.modelTestMeritPosition || "—")
                    : ld(data?.meritPosition || "—")}
                </strong>
              </div>
            </div>

            {/* Term Result Table */}
            {activeTab === "term" && summary && (
              <>
                <table className="w-full border-collapse border border-slate-300 text-xs mb-5">
                  <thead>
                    <tr className="bg-primary text-white font-bold text-center">
                      <th className="border border-slate-300 p-2.5 text-left">
                        বিষয়
                      </th>
                      <th className="border border-slate-300 p-2.5 w-20">
                        সিটি (২০)
                      </th>
                      <th className="border border-slate-300 p-2.5 w-24">
                        লিখিত (৮০/১০০)
                      </th>
                      <th className="border border-slate-300 p-2.5 w-24">
                        মোট নম্বর
                      </th>
                      <th className="border border-slate-300 p-2.5 w-20">
                        গ্রেড
                      </th>
                      <th className="border border-slate-300 p-2.5 w-20">
                        পয়েন্ট
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(summary.subjectRows || []).map((row, idx) => (
                      <tr
                        key={`${row.subject}-${idx}`}
                        className="text-center even:bg-slate-50"
                      >
                        <td className="border border-slate-300 p-2.5 text-left font-bold text-slate-900">
                          {row.subject}
                        </td>
                        <td className="border border-slate-300 p-2.5">
                          {ld(row.ct)}
                        </td>
                        <td className="border border-slate-300 p-2.5">
                          {ld(row.exam)}
                        </td>
                        <td className="border border-slate-300 p-2.5 font-black">
                          {ld(row.total)}
                        </td>
                        <td className="border border-slate-300 p-2.5 font-bold">
                          {row.grade}
                        </td>
                        <td className="border border-slate-300 p-2.5">
                          {ld(row.point)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Overall Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-surface-tint/60 p-4 rounded-2xl border border-border-soft text-center text-xs mb-6">
                  <div>
                    <span className="text-text-muted block">প্রাপ্ত মোট নম্বর</span>
                    <strong className="text-base font-black text-primary">
                      {ld(summary.totalMarks)} / {ld(summary.maxTotalMarks)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-text-muted block">শতকরা হার</span>
                    <strong className="text-base font-black text-slate-900">
                      {ld(summary.percentage)}%
                    </strong>
                  </div>
                  <div>
                    <span className="text-text-muted block">জিপিএ (GPA)</span>
                    <strong className="text-base font-black text-primary">
                      {ld(summary.gpa)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-text-muted block">গ্রেড</span>
                    <strong className="text-base font-black text-slate-900">
                      {summary.grade}
                    </strong>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <span className="text-text-muted block">ফলাফল</span>
                    <strong
                      className={`inline-flex items-center gap-1 text-sm font-black mt-0.5 ${
                        summary.isPassed ? "text-emerald-700" : "text-rose-600"
                      }`}
                    >
                      {summary.isPassed ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      {summary.status}
                    </strong>
                  </div>
                </div>
              </>
            )}

            {/* CT Marks Table */}
            {activeTab === "ct" && (
              <table className="w-full border-collapse border border-slate-300 text-xs mb-6">
                <thead>
                  <tr className="bg-primary text-white font-bold text-center">
                    <th className="border border-slate-300 p-2.5 text-left">
                      বিষয়
                    </th>
                    <th className="border border-slate-300 p-2.5 w-32">
                      পূর্ণমান
                    </th>
                    <th className="border border-slate-300 p-2.5 w-32">
                      প্রাপ্ত সিটি নম্বর
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r, idx) => {
                    const st = getCTMarkState(r[examType] || {});
                    return (
                      <tr
                        key={`${r.subject}-${idx}`}
                        className="text-center even:bg-slate-50"
                      >
                        <td className="border border-slate-300 p-2.5 text-left font-bold">
                          {r.subject}
                        </td>
                        <td className="border border-slate-300 p-2.5">২০</td>
                        <td className="border border-slate-300 p-2.5 font-black">
                          {st.status === "absent"
                            ? "অনুপস্থিত"
                            : st.status === "empty"
                              ? "—"
                              : ld(st.ct)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {/* Model Test Marks Table */}
            {activeTab === "modelTest" && (
              <table className="w-full border-collapse border border-slate-300 text-xs mb-6">
                <thead>
                  <tr className="bg-primary text-white font-bold text-center">
                    <th className="border border-slate-300 p-2.5 text-left">
                      বিষয়
                    </th>
                    <th className="border border-slate-300 p-2.5 w-32">
                      পূর্ণমান
                    </th>
                    <th className="border border-slate-300 p-2.5 w-32">
                      প্রাপ্ত নম্বর
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r, idx) => {
                    const st = getModelTestMarkState(r.modelTest || {});
                    return (
                      <tr
                        key={`${r.subject}-${idx}`}
                        className="text-center even:bg-slate-50"
                      >
                        <td className="border border-slate-300 p-2.5 text-left font-bold">
                          {r.subject}
                        </td>
                        <td className="border border-slate-300 p-2.5">২০</td>
                        <td className="border border-slate-300 p-2.5 font-black">
                          {st.status === "absent"
                            ? "অনুপস্থিত"
                            : st.status === "empty"
                              ? "—"
                              : ld(st.mark)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            <PrintSignatures
              controllerLabel="পরীক্ষা নিয়ন্ত্রক"
              principalLabel="প্রিন্সিপাল / মুহতামিম"
            />
            <PrintSocialFooter className="mt-4 pt-2 border-t border-slate-200" />
          </div>
        </div>
      )}
    </div>
  );
}
