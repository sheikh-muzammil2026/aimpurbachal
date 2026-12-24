"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useReactToPrint } from "react-to-print";
import {
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowLeft,
  RefreshCw,
  Printer,
  TrendingUp,
  ShieldAlert,
} from "lucide-react";
import { toast } from "react-toastify";
import siteConfig from "@/config/siteConfig";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

export default function PortalAttendancePage({
  initialData = {},
  initialSearchParams = {},
}) {
  const initialAttendance = initialData?.attendance?.success
    ? initialData.attendance
    : null;
  const initialChildren = Array.isArray(initialAttendance?.children)
    ? initialAttendance.children
    : [];

  const [data, setData] = useState(initialAttendance);
  const [children, setChildren] = useState(initialChildren);
  const [selectedStudentId, setSelectedStudentId] = useState(
    initialSearchParams?.studentId ||
      initialAttendance?.student?.studentId ||
      initialChildren[0]?.studentId ||
      "",
  );
  const [selectedMonth, setSelectedMonth] = useState(
    initialSearchParams?.month || "all",
  );
  const [loading, setLoading] = useState(() => !initialAttendance);

  const skipInitialRef = useRef(Boolean(initialAttendance));
  const printRef = useRef(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: data?.student?.studentId
      ? `Attendance-${data.student.studentId}`
      : "Attendance-Report",
  });

  const fetchAttendance = useCallback(async (studentId, month) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (studentId) params.set("studentId", studentId);
      if (month && month !== "all") params.set("month", month);

      const res = await serverRequest(
        `${API_BASE}/api/portal/attendance?${params.toString()}`,
        { cache: "no-store" },
      );
      const json = await res.json();
      if (json?.success) {
        setData(json);
        if (Array.isArray(json.children)) {
          setChildren(json.children);
        }
      } else {
        toast.error(json?.message || "হাজিরা ডাটা পাওয়া যায়নি");
      }
    } catch (err) {
      console.error("Attendance fetch error:", err);
      toast.error("হাজিরা তথ্য লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (skipInitialRef.current) {
      skipInitialRef.current = false;
      return;
    }
    fetchAttendance(selectedStudentId, selectedMonth);
  }, [selectedStudentId, selectedMonth, fetchAttendance]);

  const stats = data?.stats || {
    totalDays: 0,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    rate: null,
  };
  const student = data?.student || null;
  const records = Array.isArray(data?.records) ? data.records : [];
  const availableMonths = Array.isArray(data?.availableMonths)
    ? data.availableMonths
    : [];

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
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-card p-6 rounded-3xl border border-border-soft/50 shadow-xs print:hidden">
        <div className="space-y-1">
          <Link
            href="/dashboard/parent"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:text-primary mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>পোর্টাল ড্যাশবোর্ডে ফিরে যান</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-black text-primary flex items-center gap-2">
            <Calendar className="w-6 h-6 text-accent" />
            <span>ডিজিটাল হাজিরা রিপোর্ট</span>
          </h1>
          <p className="text-xs text-text-muted">
            {student?.name
              ? `${student.name} • আইডি: ${student.studentId} • শ্রেণি: ${student.className} • রোল: ${student.roll || "—"}`
              : "লাইভ উপস্থিতি রেকর্ড"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {children.length > 1 && (
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="px-3 py-2 bg-surface-subtle border border-border-soft rounded-xl text-xs font-bold text-text-body focus:outline-none focus:ring-2 focus:ring-accent"
            >
              {children.map((c) => (
                <option key={c.studentId} value={c.studentId}>
                  {c.name} (ID: {c.studentId})
                </option>
              ))}
            </select>
          )}

          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 bg-surface-subtle border border-border-soft rounded-xl text-xs font-bold text-text-body focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <option value="all">সকল মাসের রেকর্ড</option>
            {availableMonths.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => fetchAttendance(selectedStudentId, selectedMonth)}
            className="p-2.5 bg-surface-tint hover:bg-border-soft/30 rounded-xl text-primary transition-colors cursor-pointer"
            title="রিফ্রেশ করুন"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>

          {records.length > 0 && (
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>প্রিন্ট রিপোর্ট</span>
            </button>
          )}
        </div>
      </div>

      {/* Printable Report Area */}
      <div ref={printRef} className="space-y-6 print:p-6 print:bg-white">
        {/* Print-only Institutional Header */}
        <div className="hidden print:block text-center border-b-2 border-primary pb-3 mb-4">
          <h2 className="text-lg font-black text-primary">{siteConfig.name.bn}</h2>
          <p className="text-xs text-slate-600">{siteConfig.address.bn}</p>
          <p className="text-sm font-bold mt-1">
            শিক্ষার্থীর ডিজিটাল হাজিরা রিপোর্ট — {student?.name} (আইডি:{" "}
            {student?.studentId}, শ্রেণি: {student?.className})
          </p>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-surface-card p-5 rounded-2xl border border-border-soft/50 shadow-xs col-span-2 lg:col-span-1 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-text-muted">উপস্থিতির হার</span>
              <TrendingUp className="w-4 h-4 text-accent" />
            </div>
            <div className="my-2">
              <p className="text-3xl font-black text-primary">
                {stats.rate !== null ? `${stats.rate}%` : "—"}
              </p>
              <div className="w-full bg-surface-tint h-2 rounded-full mt-2 overflow-hidden">
                <div
                  className="bg-accent h-full rounded-full transition-all duration-500"
                  style={{ width: `${stats.rate ?? 0}%` }}
                />
              </div>
            </div>
            <span className="text-[11px] text-text-muted">
              {stats.totalDays === 0
                ? "কোনো রেকর্ড নেই"
                : stats.rate >= 90
                  ? "সন্তোষজনক উপস্থিতি"
                  : "নিয়মিত উপস্থিতি প্রয়োজন"}
            </span>
          </div>

          <div className="bg-surface-card p-5 rounded-2xl border border-border-soft/50 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-bold text-text-muted">মোট কর্মদিবস</span>
            <p className="text-3xl font-black text-text-body my-2">
              {stats.totalDays}
            </p>
            <span className="text-[11px] text-text-muted">রেকর্ডকৃত দিবস</span>
          </div>

          <div className="bg-surface-card p-5 rounded-2xl border border-border-soft/50 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-text-muted">উপস্থিত</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-3xl font-black text-emerald-600 my-2">
              {stats.presentCount}
            </p>
            <span className="text-[11px] text-emerald-700">নিয়মিত উপস্থিতি</span>
          </div>

          <div className="bg-surface-card p-5 rounded-2xl border border-border-soft/50 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-text-muted">অনুপস্থিত</span>
              <XCircle className="w-4 h-4 text-rose-500" />
            </div>
            <p className="text-3xl font-black text-rose-600 my-2">
              {stats.absentCount}
            </p>
            <span className="text-[11px] text-rose-600">অনুপস্থিতি / ছুটি</span>
          </div>

          <div className="bg-surface-card p-5 rounded-2xl border border-border-soft/50 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-text-muted">বিলম্ব</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-3xl font-black text-amber-600 my-2">
              {stats.lateCount}
            </p>
            <span className="text-[11px] text-amber-700">বিলম্বে উপস্থিতি</span>
          </div>
        </div>

        {/* Attendance Records Table */}
        <div className="bg-surface-card rounded-3xl border border-border-soft/50 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-border-soft/40 flex items-center justify-between">
            <h3 className="font-bold text-primary text-base">
              দৈনিক হাজিরা তালিকা
            </h3>
            <span className="text-xs text-text-muted">
              মোট {records.length} টি রেকর্ড
            </span>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-text-muted">
              হাজিরা তথ্য লোড হচ্ছে...
            </div>
          ) : records.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-text-body">
                নির্বাচিত সময়ের কোনো হাজিরা রেকর্ড পাওয়া যায়নি
              </p>
              <p className="text-xs text-text-muted">
                শ্রেণি শিক্ষক ডিজিটাল হাজিরা সাবমিট করলে এখানে তাৎক্ষণিকভাবে দেখা যাবে।
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-surface-tint/60 text-primary font-bold border-b border-border-soft/40">
                    <th className="py-3 px-4">তারিখ</th>
                    <th className="py-3 px-4">বার</th>
                    <th className="py-3 px-4">শ্রেণি</th>
                    <th className="py-3 px-4">অবস্থা</th>
                    <th className="py-3 px-4">মন্তব্য</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((rec, idx) => {
                    const isPresent = rec.status === "present";
                    const isAbsent = rec.status === "absent";
                    const isLate = rec.status === "late";
                    return (
                      <tr key={`${rec.date}-${idx}`} className="hover:bg-surface-subtle">
                        <td className="py-3 px-4 font-mono font-bold text-text-body">
                          {rec.date}
                        </td>
                        <td className="py-3 px-4 text-text-muted">{rec.day || "—"}</td>
                        <td className="py-3 px-4 text-text-body">{rec.className || "—"}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                              isPresent
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : isAbsent
                                  ? "bg-rose-50 text-rose-700 border-rose-200"
                                  : isLate
                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                    : "bg-slate-50 text-slate-700 border-slate-200"
                            }`}
                          >
                            {isPresent
                              ? "উপস্থিত"
                              : isAbsent
                                ? "অনুপস্থিত"
                                : isLate
                                  ? "বিলম্ব"
                                  : rec.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-text-muted">
                          {rec.remarks || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
