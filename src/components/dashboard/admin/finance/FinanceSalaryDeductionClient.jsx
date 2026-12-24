"use client";

import React, { useState, useMemo, useRef, useCallback } from "react";
import {
  Calendar,
  Search,
  Printer,
  RefreshCw,
  ClipboardList,
  Users,
  AlertTriangle,
  Clock,
  FileWarning,
  X,
  CheckCircle2,
  Eye,
} from "lucide-react";
import { serverRequest } from "@/lib/serverActionClient";
import SalaryDeductionPrintLayout from "@/components/print/SalaryDeductionPrintLayout";
import { useReliablePrint } from "@/components/print/VoucherSharedParts";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

const BANGLA_MONTHS = [
  { value: "01", label: "জানুয়ারি" },
  { value: "02", label: "ফেব্রুয়ারি" },
  { value: "03", label: "মার্চ" },
  { value: "04", label: "এপ্রিল" },
  { value: "05", label: "মে" },
  { value: "06", label: "জুন" },
  { value: "07", label: "জুলাই" },
  { value: "08", label: "আগস্ট" },
  { value: "09", label: "সেপ্টেম্বর" },
  { value: "10", label: "অক্টোবর" },
  { value: "11", label: "নভেম্বর" },
  { value: "12", label: "ডিসেম্বর" },
];

const ROLE_TYPE_OPTIONS = [
  { value: "teachers", label: "শিক্ষক (Teachers)" },
  { value: "staff", label: "স্টাফ (Staff)" },
  { value: "all", label: "সকল (Teachers & Staff)" },
];

const TYPE_OPTIONS = [
  { value: "all", label: "সকল শিক্ষক" },
  { value: "residential", label: "আবাসিক" },
  { value: "non-residential", label: "অনাবাসিক" },
  { value: "hifz", label: "হিফজ" },
];

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const toBn = (val) =>
  String(val ?? "").replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)] || d);
const formatTaka = (amount) =>
  `৳ ${toBn((Number(amount) || 0).toLocaleString("en-IN"))}`;

export default function SalaryDeductionClientPage({
  initialReport = null,
  initialMonth,
  initialYear,
  initialType = "all",
  initialRoleType = "teachers",
  initialUser = null,
}) {
  const [month, setMonth] = useState(initialMonth || "01");
  const [year, setYear] = useState(initialYear || String(new Date().getFullYear()));
  const [roleType, setRoleType] = useState(initialRoleType || "teachers");
  const [typeFilter, setTypeFilter] = useState(initialType || "all");
  const [searchQuery, setSearchQuery] = useState("");

  const [report, setReport] = useState(initialReport);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  const printRef = useRef(null);
  const monthLabel =
    BANGLA_MONTHS.find((m) => m.value === month)?.label || month;
  const typeFilterLabel =
    TYPE_OPTIONS.find((t) => t.value === typeFilter)?.label || "সকল শিক্ষক";

  const handlePrint = useReliablePrint({
    contentRef: printRef,
    documentTitle: `Salary-Deduction-Days-${year}-${month}`,
    size: "A4 portrait",
    margin: "0mm",
    extraCss: `
      html, body {
        width: 210mm !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        color: #000000 !important;
      }
      .salary-deduction-a4-sheet {
        width: 210mm !important;
        max-width: 210mm !important;
        margin: 0 auto !important;
        padding: 10mm 12mm !important;
        box-sizing: border-box !important;
      }
    `,
  });

  const fetchReport = useCallback(
    async (nextMonth, nextYear, nextType, nextRoleType = roleType) => {
      setLoading(true);
      setErrorMsg("");
      try {
        const params = new URLSearchParams({
          month: nextMonth,
          year: nextYear,
          type: nextType,
          roleType: nextRoleType,
        });
        const headers = {};
        if (initialUser?.email) headers["x-user-email"] = initialUser.email;
        if (initialUser?.role) headers["x-user-role"] = initialUser.role;

        const res = await serverRequest(
          `${API_BASE_URL}/api/finance/salary-deduction?${params.toString()}`,
          { headers },
        );
        const data = await res.json();
        if (data?.success) {
          setReport(data);
        } else {
          setErrorMsg(data?.message || "বেতন কর্তন তথ্য লোড করা যায়নি।");
        }
      } catch (err) {
        console.error("Salary deduction fetch error:", err);
        setErrorMsg("সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।");
      } finally {
        setLoading(false);
      }
    },
    [initialUser, roleType],
  );

  const filteredRows = useMemo(() => {
    const raw = Array.isArray(report?.data) ? report.data : [];
    const q = searchQuery.trim().toLowerCase();
    return raw.filter((r) => {
      if (roleType === "teachers" && typeFilter !== "all" && r.category !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(r.teacherName || r.staffName || "").toLowerCase().includes(q) ||
        String(r.teacherId || r.staffId || "").toLowerCase().includes(q) ||
        String(r.designation || "").toLowerCase().includes(q)
      );
    });
  }, [report, roleType, typeFilter, searchQuery]);

  const computedSummary = useMemo(() => {
    return {
      totalTeachers: filteredRows.length,
      teachersWithDeduction: filteredRows.filter(
        (r) => (r.totalDeductionDays || 0) > 0,
      ).length,
      totalUnapprovedAbsentDays: filteredRows.reduce(
        (s, r) => s + (r.unapprovedAbsentDays || 0),
        0,
      ),
      totalLateDays: filteredRows.reduce((s, r) => s + (r.lateDays || 0), 0),
      totalLateDeductionDays: filteredRows.reduce(
        (s, r) => s + (r.lateDeductionDays || 0),
        0,
      ),
      totalDeductionDays: filteredRows.reduce(
        (s, r) => s + (r.totalDeductionDays || 0),
        0,
      ),
      totalBaseSalary: filteredRows.reduce((s, r) => s + (r.baseSalary || 0), 0),
      totalDeductionAmount: filteredRows.reduce(
        (s, r) => s + (r.totalDeductionAmount || 0),
        0,
      ),
      totalNetPayableSalary: filteredRows.reduce(
        (s, r) => s + (r.netPayableSalary || 0),
        0,
      ),
    };
  }, [filteredRows]);

  const yearOptions = useMemo(() => {
    const currentY = new Date().getFullYear();
    return [currentY - 1, currentY, currentY + 1].map(String);
  }, []);

  return (
    <div className="space-y-6 w-full max-w-full overflow-x-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-primary flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-emerald-700" />
            <span>বেতন কর্তন রিপোর্ট (শুধুমাত্র দিন সংখ্যা)</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            শিক্ষকদের মাসিক হাজিরা, অনুমোদিত ছুটি, অনুপস্থিতি ও বিলম্বের ভিত্তিতে কর্তনযোগ্য দিনের হিসাব
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fetchReport(month, year, typeFilter)}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            রিফ্রেশ
          </button>
          <button
            type="button"
            onClick={() => setShowPrintPreview(true)}
            className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-950 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            প্রিন্ট রিপোর্ট (A4)
          </button>
        </div>
      </div>

      {/* Rules Reminder Card (Strictly Days Only) */}
      <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-950 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <p className="font-bold text-emerald-900 mb-1">
            ১. অনাবাসিক ও হিফজ শিক্ষক নীতিমালা:
          </p>
          <ul className="list-disc pl-5 space-y-0.5 text-emerald-900/90">
            <li>অনুমোদিত ছুটি ব্যতীত প্রতিটি অনুপস্থিত অফিস দিন = <strong>১ দিন কর্তন</strong></li>
            <li>মাসে প্রতি <strong>৩ দিন</strong> বিলম্বে উপস্থিতি = <strong>১ দিন কর্তন</strong> (১–২ দিন বিলম্বে ০ দিন)</li>
          </ul>
        </div>
        <div>
          <p className="font-bold text-emerald-900 mb-1">
            ২. আবাসিক শিক্ষক নীতিমালা (৩ বেলা হাজিরা):
          </p>
          <ul className="list-disc pl-5 space-y-0.5 text-emerald-900/90">
            <li>পূর্ণ দিন অননুমোদিত অনুপস্থিতি অথবা ৩ বেলার মধ্যে <strong>২ বা ততোধিক বেলা অনুপস্থিতি</strong> = <strong>১ দিন কর্তন</strong></li>
            <li>মাসে প্রতি <strong>৩ দিন</strong> বিলম্বে উপস্থিতি = <strong>১ দিন কর্তন</strong></li>
          </ul>
        </div>
      </div>

      {/* KPI Summary Cards (Strictly Days Only — No Currency) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>মোট শিক্ষক</span>
            <Users className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {toBn(computedSummary.totalTeachers)} জন
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            কর্তন প্রযোজ্য: {toBn(computedSummary.teachersWithDeduction)} জন
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-rose-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-rose-700">
            <span>মোট অননুমোদিত অনুপস্থিতি</span>
            <FileWarning className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-black text-rose-800 mt-1">
            {toBn(computedSummary.totalUnapprovedAbsentDays)} দিন
          </p>
          <p className="text-[11px] text-rose-600/80 mt-0.5">
            অনুমোদিত ছুটি ও বন্ধের দিন বাদে
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-amber-800">
            <span>মোট বিলম্ব ও বিলম্বজনিত কর্তন</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black text-amber-800 mt-1">
            {toBn(computedSummary.totalLateDeductionDays)} দিন
          </p>
          <p className="text-[11px] text-amber-700/80 mt-0.5">
            মোট বিলম্ব উপস্থিতি: {toBn(computedSummary.totalLateDays)} দিন
          </p>
        </div>

        <div className="bg-gradient-to-br from-rose-700 to-rose-900 rounded-2xl p-4 text-white shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-rose-100">
            <span>সর্বমোট কর্তনযোগ্য দিন</span>
            <AlertTriangle className="w-4 h-4 text-amber-300" />
          </div>
          <p className="text-2xl font-black mt-1">
            {toBn(computedSummary.totalDeductionDays)} দিন
          </p>
          <p className="text-[11px] text-rose-100/80 mt-0.5">
            {monthLabel} {toBn(year)} (মূল্যায়ন: {toBn(report?.evaluatedUpTo || "—")})
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <Calendar className="w-4 h-4 text-emerald-700" />
            <select
              value={month}
              onChange={(e) => {
                const nextM = e.target.value;
                setMonth(nextM);
                fetchReport(nextM, year, typeFilter);
              }}
              className="text-xs font-bold text-slate-800 bg-transparent outline-none cursor-pointer"
            >
              {BANGLA_MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => {
                const nextY = e.target.value;
                setYear(nextY);
                fetchReport(month, nextY, typeFilter);
              }}
              className="text-xs font-bold text-slate-800 bg-transparent outline-none cursor-pointer"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {toBn(y)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {ROLE_TYPE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setRoleType(opt.value);
                  const nextType = opt.value === "staff" ? "all" : typeFilter;
                  setTypeFilter(nextType);
                  fetchReport(month, year, nextType, opt.value);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  roleType === opt.value
                    ? "bg-primary text-white shadow-xs"
                    : "bg-surface-tint text-primary hover:bg-border-soft/40"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {roleType === "teachers" && (
            <div className="flex flex-wrap items-center gap-1">
              {TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setTypeFilter(opt.value);
                    fetchReport(month, year, opt.value, roleType);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    typeFilter === opt.value
                      ? "bg-accent text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="শিক্ষকের নাম বা আইডি খুঁজুন..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* Main Summary Table (Days Only — Zero Currency Columns) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500 font-semibold">
            হাজিরা বিশ্লেষণ ও বেতন কর্তন দিনের তালিকা তৈরি হচ্ছে...
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            এই ফিল্টারে কোনো শিক্ষকের তথ্য পাওয়া যায়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                  <th className="px-4 py-3">শিক্ষকের নাম ও আইডি</th>
                  <th className="px-3 py-3 text-center">ধরন</th>
                  <th className="px-3 py-3 text-center">মোট অফিস দিন</th>
                  <th className="px-3 py-3 text-center">অনুমোদিত ছুটি</th>
                  <th className="px-3 py-3 text-center">অননুমোদিত অনুপস্থিতি (দিন)</th>
                  <th className="px-3 py-3 text-center">মোট বিলম্ব (দিন)</th>
                  <th className="px-3 py-3 text-center">বিলম্বজনিত কর্তন (দিন)</th>
                  <th className="px-4 py-3 text-center bg-rose-50/70 text-rose-900">
                    মোট বেতন কর্তন (দিন)
                  </th>
                  <th className="px-3 py-3 text-right">মূল বেতন</th>
                  <th className="px-3 py-3 text-right text-rose-800">কর্তন (৳)</th>
                  <th className="px-3 py-3 text-right text-primary">নিট প্রদেয় (৳)</th>
                  <th className="px-3 py-3 text-right">অডিট লগ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.map((row) => (
                  <tr
                    key={row.mongoId}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">
                        {row.teacherName}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {row.teacherId} • {row.designation}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          row.category === "residential"
                            ? "bg-indigo-50 text-indigo-800 border border-indigo-200"
                            : row.category === "hifz"
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                              : "bg-slate-100 text-slate-700 border border-slate-200"
                        }`}
                      >
                        {row.categoryLabelBn}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center font-semibold text-slate-700">
                      {toBn(row.totalOfficeDays)} দিন
                    </td>
                    <td className="px-3 py-3 text-center font-semibold text-emerald-700">
                      {toBn(row.approvedLeaveDays)} দিন
                    </td>
                    <td className="px-3 py-3 text-center font-bold text-rose-700">
                      {toBn(row.unapprovedAbsentDays)} দিন
                      {row.shiftAbsenceDays > 0 && (
                        <div className="text-[10px] text-rose-500 font-semibold">
                          ({toBn(row.shiftAbsenceDays)} দিন শিফট অনুপস্থিতি)
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center font-semibold text-amber-800">
                      {toBn(row.lateDays)} দিন
                    </td>
                    <td className="px-3 py-3 text-center font-bold text-amber-700">
                      {toBn(row.lateDeductionDays)} দিন
                    </td>
                    <td className="px-4 py-3 text-center bg-rose-50/40">
                      <span
                        className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-black ${
                          row.totalDeductionDays > 0
                            ? "bg-rose-700 text-white shadow-xs"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {toBn(row.totalDeductionDays)} দিন
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-slate-700">
                      {row.baseSalary > 0 ? formatTaka(row.baseSalary) : "—"}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-bold text-rose-700">
                      {row.totalDeductionAmount > 0
                        ? `- ${formatTaka(row.totalDeductionAmount)}`
                        : "—"}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-black text-primary">
                      {row.baseSalary > 0 ? formatTaka(row.netPayableSalary) : "—"}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedTeacher(row)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> তারিখ লগ
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Date-Wise Attendance Audit Modal */}
      {selectedTeacher && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="bg-emerald-950 text-white px-5 py-3.5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">
                  তারিখভিত্তিক হাজিরা অডিট লগ — {selectedTeacher.teacherName}
                </h3>
                <p className="text-[11px] text-emerald-200">
                  {selectedTeacher.teacherId} • {selectedTeacher.categoryLabelBn} •{" "}
                  {monthLabel} {toBn(year)} • মোট কর্তন:{" "}
                  {toBn(selectedTeacher.totalDeductionDays)} দিন
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTeacher(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-3 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div>
                  <span className="text-[10px] text-slate-500 block">অফিস দিন</span>
                  <span className="font-black text-slate-900">
                    {toBn(selectedTeacher.totalOfficeDays)} দিন
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">অনুমোদিত ছুটি</span>
                  <span className="font-black text-emerald-700">
                    {toBn(selectedTeacher.approvedLeaveDays)} দিন
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">অননুমোদিত অনুপস্থিতি</span>
                  <span className="font-black text-rose-700">
                    {toBn(selectedTeacher.unapprovedAbsentDays)} দিন
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">বিলম্ব / কর্তন</span>
                  <span className="font-black text-amber-800">
                    {toBn(selectedTeacher.lateDays)} /{" "}
                    {toBn(selectedTeacher.lateDeductionDays)} দিন
                  </span>
                </div>
              </div>

              {!selectedTeacher.auditLog || selectedTeacher.auditLog.length === 0 ? (
                <div className="py-8 text-center text-emerald-700 font-bold flex flex-col items-center gap-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                  <span>এই মাসে কোনো অনুপস্থিতি বা বিলম্ব রেকর্ড নেই।</span>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <th className="px-3 py-2">তারিখ</th>
                        <th className="px-3 py-2">অবস্থা</th>
                        <th className="px-3 py-2">কারণ ও শিফট বিবরণ</th>
                        <th className="px-3 py-2 text-center">কর্তন (দিন)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedTeacher.auditLog.map((entry, idx) => (
                        <tr key={`${entry.date}-${idx}`}>
                          <td className="px-3 py-2 font-mono font-bold text-slate-800 whitespace-nowrap">
                            {toBn(entry.date)}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                entry.status === "LEAVE"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : entry.status === "LATE"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-rose-100 text-rose-800"
                              }`}
                            >
                              {entry.statusLabelBn}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-slate-700">
                            <div>{entry.reason}</div>
                            {Array.isArray(entry.shifts) && entry.shifts.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {entry.shifts.map((s) => (
                                  <span
                                    key={s.shiftId}
                                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold border ${
                                      s.status === "ABSENT"
                                        ? "bg-rose-50 text-rose-700 border-rose-200"
                                        : s.status === "LATE"
                                          ? "bg-amber-50 text-amber-800 border-amber-200"
                                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    }`}
                                  >
                                    {s.name}:{" "}
                                    {s.status === "ABSENT"
                                      ? "অনুপস্থিত"
                                      : s.status === "LATE"
                                        ? `বিলম্ব (${s.time})`
                                        : `উপস্থিত (${s.time})`}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2 text-center font-black">
                            {entry.deductionDays > 0 ? (
                              <span className="text-rose-700">
                                +{toBn(entry.deductionDays)} দিন
                              </span>
                            ) : (
                              <span className="text-slate-400">০</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* A4 Print Preview Modal */}
      {showPrintPreview && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold">
                বেতন কর্তন রিপোর্ট প্রিন্ট প্রিভিউ (A4 — {monthLabel} {toBn(year)})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePrint()}
                  className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> প্রিন্ট করুন (A4)
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintPreview(false)}
                  className="p-1.5 rounded-xl hover:bg-white/15 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-100 overflow-auto flex justify-center">
              <div ref={printRef} className="shadow-md bg-white">
                <SalaryDeductionPrintLayout
                  rows={filteredRows}
                  summary={computedSummary}
                  monthLabel={monthLabel}
                  year={year}
                  evaluatedUpTo={report?.evaluatedUpTo || ""}
                  typeFilterLabel={typeFilterLabel}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
