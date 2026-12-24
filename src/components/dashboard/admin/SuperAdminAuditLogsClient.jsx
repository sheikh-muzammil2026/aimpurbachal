"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { serverRequest } from "@/lib/serverActionClient";
import Pagination from "@/components/common/Pagination";
import {
  Shield,
  Search,
  RefreshCw,
  Eye,
  X,
  PlusCircle,
  Edit3,
  Trash2,
  Activity,
  RotateCcw,
  Clock,
  User,
  Database,
} from "lucide-react";
import { toast } from "react-toastify";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

const ROLE_OPTIONS = [
  { value: "all", label: "সকল রোল" },
  { value: "superadmin", label: "Super Admin" },
  { value: "admin", label: "Admin" },
  { value: "teacher", label: "Teacher" },
  { value: "accountant", label: "Accountant" },
  { value: "staff", label: "Staff" },
  { value: "parent", label: "Parent" },
  { value: "student", label: "Student" },
];

const ACTION_OPTIONS = [
  { value: "all", label: "সকল অ্যাকশন" },
  { value: "CREATE", label: "CREATE (তৈরি)" },
  { value: "UPDATE", label: "UPDATE (হালনাগাদ)" },
  { value: "DELETE", label: "DELETE (মুছে ফেলা)" },
];

const MODULE_OPTIONS = [
  { value: "all", label: "সকল মডিউল" },
  { value: "students", label: "শিক্ষার্থী (Students)" },
  { value: "admissions", label: "ভর্তি (Admissions)" },
  { value: "finance", label: "হিসাব ও ভাউচার (Finance)" },
  { value: "teachers", label: "শিক্ষক (Teachers)" },
  { value: "classes", label: "শ্রেণি শিক্ষক (Classes)" },
  { value: "notices", label: "নোটিশ (Notices)" },
  { value: "routines", label: "রুটিন (Routines)" },
  { value: "exams", label: "পরীক্ষা ও সিট প্ল্যান (Exams)" },
  { value: "results", label: "ফলাফল ও মার্কস (Results)" },
  { value: "attendance", label: "হাজিরা (Attendance)" },
  { value: "users", label: "ইউজার ও রোল (Users)" },
  { value: "staff", label: "স্টাফ (Staff)" },
  { value: "syllabus", label: "সিলেবাস (Syllabus)" },
  { value: "gallery", label: "গ্যালারি (Gallery)" },
  { value: "settings", label: "সেটিংস (Settings)" },
];

function getActionBadge(action) {
  switch (String(action || "").toUpperCase()) {
    case "CREATE":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "UPDATE":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "DELETE":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-slate-50 text-slate-700 border-slate-200";
  }
}

function formatCellValue(val) {
  if (val === null || val === undefined) return "—";
  if (typeof val === "boolean") return val ? "true" : "false";
  if (typeof val === "object") {
    try {
      const str = JSON.stringify(val);
      return str.length > 140 ? `${str.slice(0, 140)}…` : str;
    } catch {
      return String(val);
    }
  }
  return String(val);
}

export default function SuperAdminAuditLogsClient({ initialData = null }) {
  const [logs, setLogs] = useState(
    Array.isArray(initialData?.logs) ? initialData.logs : [],
  );
  const [stats, setStats] = useState(
    initialData?.stats || { total: 0, creates: 0, updates: 0, deletes: 0 },
  );
  const [total, setTotal] = useState(initialData?.total || 0);
  const [totalPages, setTotalPages] = useState(initialData?.totalPages || 1);
  const [page, setPage] = useState(initialData?.page || 1);
  const [limit, setLimit] = useState(initialData?.limit || 25);
  const [loading, setLoading] = useState(() => !initialData?.success);

  // Filters
  const [role, setRole] = useState("all");
  const [action, setAction] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Inspector Modal
  const [selectedLog, setSelectedLog] = useState(null);
  const [showRawJson, setShowRawJson] = useState(false);

  const skipInitialRef = useRef(Boolean(initialData?.success));

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        role,
        action,
        module: moduleFilter,
        page: String(page),
        limit: String(limit),
      });
      if (search.trim()) params.set("search", search.trim());
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);

      const res = await serverRequest(
        `${API_BASE}/api/superadmin/audit-logs?${params.toString()}`,
        { cache: "no-store" },
      );
      const json = await res.json();
      if (json?.success) {
        setLogs(Array.isArray(json.logs) ? json.logs : []);
        setTotal(json.total || 0);
        setTotalPages(json.totalPages || 1);
        setStats(
          json.stats || { total: 0, creates: 0, updates: 0, deletes: 0 },
        );
      } else {
        toast.error(json?.message || "অডিট লগ লোড করা যায়নি।");
      }
    } catch (err) {
      console.error("Audit logs fetch error:", err);
      toast.error("সার্ভার থেকে অডিট লগ লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }, [role, action, moduleFilter, search, startDate, endDate, page, limit]);

  useEffect(() => {
    if (skipInitialRef.current) {
      skipInitialRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      fetchLogs();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchLogs]);

  const handleResetFilters = () => {
    setRole("all");
    setAction("all");
    setModuleFilter("all");
    setSearch("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  return (
    <div className="dashboard-container font-bornomala space-y-6 text-text-body">
      {/* Header */}
      <div className="bg-primary text-white p-6 rounded-3xl shadow-md border border-border-soft/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/15 border border-white/20 text-border-soft">
            <Shield className="w-3.5 h-3.5" />
            <span>Super Admin Exclusive</span>
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-white">
            গ্লোবাল CRUD অডিট ও অ্যাক্টিভিটি লগ
          </h1>
          <p className="text-xs text-border-soft">
            প্ল্যাটফর্মের সকল শিক্ষক, অ্যাডমিন, অ্যাকাউন্ট্যান্ট ও শিক্ষার্থীদের প্রতিটি
            CREATE, UPDATE ও DELETE পরিবর্তনের পূর্ণাঙ্গ রেকর্ড।
          </p>
        </div>

        <button
          type="button"
          onClick={fetchLogs}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer self-start sm:self-center"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>রিফ্রেশ</span>
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-card p-5 rounded-2xl border border-border-soft/50 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-text-muted">
            <span>মোট অডিট রেকর্ড</span>
            <Activity className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-primary mt-2">
            {stats.total}
          </p>
        </div>

        <div className="bg-surface-card p-5 rounded-2xl border border-border-soft/50 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
            <span>নতুন তৈরি (CREATE)</span>
            <PlusCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-600 mt-2">
            {stats.creates}
          </p>
        </div>

        <div className="bg-surface-card p-5 rounded-2xl border border-border-soft/50 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-amber-700">
            <span>পরিবর্তন (UPDATE)</span>
            <Edit3 className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-amber-600 mt-2">
            {stats.updates}
          </p>
        </div>

        <div className="bg-surface-card p-5 rounded-2xl border border-border-soft/50 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-rose-700">
            <span>মুছে ফেলা (DELETE)</span>
            <Trash2 className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-rose-600 mt-2">
            {stats.deletes}
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-surface-card p-5 rounded-3xl border border-border-soft/50 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="ইউজার, ইমেইল, টার্গেট আইডি বা এন্ডপয়েন্ট খুঁজুন..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 text-xs bg-surface-subtle border border-border-soft rounded-xl text-text-body focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-surface-subtle border border-border-soft rounded-xl text-text-body"
          >
            {ROLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-surface-subtle border border-border-soft rounded-xl text-text-body"
          >
            {ACTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-surface-subtle border border-border-soft rounded-xl text-text-body"
          >
            {MODULE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-surface-tint hover:bg-border-soft/30 text-primary text-xs font-bold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>রিসেট</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-text-muted">শুরুর তারিখ:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 bg-surface-subtle border border-border-soft rounded-xl text-xs text-text-body"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-text-muted">শেষ তারিখ:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 bg-surface-subtle border border-border-soft rounded-xl text-xs text-text-body"
            />
          </div>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-surface-card rounded-3xl border border-border-soft/50 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-text-muted">
            অডিট লগ লোড হচ্ছে...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Shield className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-text-body">
              কোনো অডিট লগ রেকর্ড পাওয়া যায়নি
            </p>
            <p className="text-xs text-text-muted">
              প্ল্যাটফর্মে যেকোনো তৈরি, হালনাগাদ বা মুছে ফেলার কাজ সম্পন্ন হলে এখানে
              স্বয়ংক্রিয়ভাবে লিপিবদ্ধ হবে।
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-surface-tint/60 text-primary font-bold border-b border-border-soft/40">
                    <th className="py-3 px-4">সময়</th>
                    <th className="py-3 px-4">অ্যাক্টর (ব্যবহারকারী)</th>
                    <th className="py-3 px-4">অ্যাকশন</th>
                    <th className="py-3 px-4">মডিউল / কালেকশন</th>
                    <th className="py-3 px-4">টার্গেট রেকর্ড</th>
                    <th className="py-3 px-4 text-center">পরিবর্তন</th>
                    <th className="py-3 px-4 text-right">বিস্তারিত</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((log) => (
                    <tr
                      key={log._id}
                      className="hover:bg-surface-subtle transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap text-text-muted font-mono text-[11px]">
                        {log.timestamp
                          ? new Date(log.timestamp).toLocaleString("bn-BD")
                          : "—"}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-text-body">
                          {log.actor?.name || "System"}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="px-1.5 py-0.5 rounded bg-surface-tint text-primary font-bold text-[10px] uppercase">
                            {log.actor?.role || "unknown"}
                          </span>
                          {log.actor?.email && (
                            <span className="text-[10px] text-text-muted font-mono truncate max-w-[160px]">
                              {log.actor.email}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black border ${getActionBadge(log.action)}`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-primary capitalize">
                          {log.module}
                        </div>
                        <div className="text-[10px] font-mono text-text-muted">
                          {log.collection}
                        </div>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-bold text-text-body truncate">
                          {log.targetSummary || "—"}
                        </div>
                        <div className="text-[10px] font-mono text-text-muted truncate">
                          {log.httpMethod} {log.endpoint}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[10px]">
                          {Array.isArray(log.changedFields)
                            ? `${log.changedFields.length} ফিল্ড`
                            : "—"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedLog(log);
                            setShowRawJson(false);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-tint hover:bg-primary hover:text-white text-primary text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Diff</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-border-soft/40">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalItems={total}
                limit={limit}
                limitOptions={[15, 25, 50, 100]}
                onPageChange={(p) => setPage(p)}
                onLimitChange={(l) => {
                  setLimit(l);
                  setPage(1);
                }}
                itemName="audit logs"
              />
            </div>
          </>
        )}
      </div>

      {/* Before / After Diff Inspector Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-surface-card rounded-3xl max-w-4xl w-full shadow-2xl border border-border-soft overflow-hidden my-auto">
            <div className="px-6 py-4 bg-primary text-white flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-black bg-white/20">
                    {selectedLog.action}
                  </span>
                  <h3 className="text-sm sm:text-base font-black">
                    অডিট রেকর্ড বিশ্লেষণ — {selectedLog.targetSummary}
                  </h3>
                </div>
                <p className="text-[11px] font-mono text-border-soft mt-0.5">
                  {selectedLog.httpMethod} {selectedLog.endpoint} • IP:{" "}
                  {selectedLog.ip || "N/A"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 max-h-[78vh] overflow-y-auto">
              {/* Actor & Target Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-surface-subtle border border-border-soft/40">
                  <span className="text-text-muted flex items-center gap-1 text-[11px]">
                    <User className="w-3.5 h-3.5 text-accent" />
                    অ্যাক্টর (Actor)
                  </span>
                  <p className="font-bold text-text-body mt-1">
                    {selectedLog.actor?.name} ({selectedLog.actor?.role})
                  </p>
                  <p className="text-[11px] font-mono text-text-muted">
                    {selectedLog.actor?.email || selectedLog.actor?.userId || "—"}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-surface-subtle border border-border-soft/40">
                  <span className="text-text-muted flex items-center gap-1 text-[11px]">
                    <Database className="w-3.5 h-3.5 text-accent" />
                    মডিউল ও কালেকশন
                  </span>
                  <p className="font-bold text-primary mt-1 capitalize">
                    {selectedLog.module} / {selectedLog.collection}
                  </p>
                  <p className="text-[11px] font-mono text-text-muted truncate">
                    Target ID: {selectedLog.targetId || "—"}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-surface-subtle border border-border-soft/40">
                  <span className="text-text-muted flex items-center gap-1 text-[11px]">
                    <Clock className="w-3.5 h-3.5 text-accent" />
                    সময়কাল (Timestamp)
                  </span>
                  <p className="font-bold text-text-body mt-1">
                    {selectedLog.timestamp
                      ? new Date(selectedLog.timestamp).toLocaleString("bn-BD")
                      : "—"}
                  </p>
                </div>
              </div>

              {/* Field-level Diff Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-primary uppercase tracking-wide">
                    পরিবর্তিত ফিল্ডসমূহ (Before vs After Diff)
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowRawJson((prev) => !prev)}
                    className="text-xs font-bold text-accent hover:underline cursor-pointer"
                  >
                    {showRawJson ? "Diff টেবিল দেখুন" : "সম্পূর্ণ Raw JSON দেখুন"}
                  </button>
                </div>

                {!showRawJson ? (
                  Array.isArray(selectedLog.changedFields) &&
                  selectedLog.changedFields.length > 0 ? (
                    <div className="overflow-x-auto border border-border-soft/50 rounded-2xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-surface-tint/60 text-primary font-bold border-b border-border-soft/40">
                            <th className="py-2.5 px-3 w-1/4">ফিল্ড (Field)</th>
                            <th className="py-2.5 px-3 w-3/8">পূর্বের মান (Before)</th>
                            <th className="py-2.5 px-3 w-3/8">নতুন মান (After)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {selectedLog.changedFields.map((diff, idx) => (
                            <tr key={`${diff.field}-${idx}`}>
                              <td className="py-2.5 px-3 font-mono font-bold text-primary align-top">
                                {diff.field}
                              </td>
                              <td className="py-2.5 px-3 bg-rose-50/40 text-rose-900 font-mono text-[11px] break-all align-top">
                                {formatCellValue(diff.before)}
                              </td>
                              <td className="py-2.5 px-3 bg-emerald-50/40 text-emerald-900 font-mono text-[11px] break-all align-top">
                                {formatCellValue(diff.after)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-xs text-text-muted bg-surface-subtle p-4 rounded-xl border border-border-soft/40">
                      এই অপারেশনের জন্য আলাদা ফিল্ড-ডিফ তালিকা নেই — সম্পূর্ণ স্ন্যাপশট
                      দেখতে &ldquo;সম্পূর্ণ Raw JSON দেখুন&rdquo; বাটনে ক্লিক করুন।
                    </p>
                  )
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-rose-700">
                        Before Snapshot
                      </span>
                      <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 text-[11px] overflow-auto max-h-64 font-mono">
                        {JSON.stringify(selectedLog.before, null, 2) || "null"}
                      </pre>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-emerald-700">
                        After Snapshot
                      </span>
                      <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 text-[11px] overflow-auto max-h-64 font-mono">
                        {JSON.stringify(selectedLog.after, null, 2) || "null"}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
