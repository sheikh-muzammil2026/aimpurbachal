"use client";

import React, { useState, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { serverRequest } from "@/lib/serverActionClient";
import siteConfig from "@/config/siteConfig";
import TeacherLeaveApplicationPrintLayout, {
  DEFAULT_LEAVE_SUBJECTS,
  DEFAULT_YEARLY_CASUAL_LEAVE_DAYS,
  formatBengaliDate,
  getBengaliWeekday,
  toBengaliDigits,
  toPaddedBengaliDays,
} from "@/components/print/TeacherLeaveApplicationPrintLayout";
import { useReliablePrint } from "@/components/print/VoucherSharedParts";
import {
  FileText,
  CreditCard,
  UserCheck,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  Edit3,
  Trash2,
  Printer,
  Eye,
  X,
  Save,
  Check,
  Ban,
} from "lucide-react";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

function calcInclusiveDays(fromStr, toStr) {
  if (!fromStr || !toStr || toStr < fromStr) return 0;
  const [y1, m1, d1] = fromStr.split("-").map(Number);
  const [y2, m2, d2] = toStr.split("-").map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 0;
  return Math.floor((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / (24 * 60 * 60 * 1000)) + 1;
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

export default function AdminLeaveApplicationsClient({ initialData = null }) {
  const [applications, setApplications] = useState(
    Array.isArray(initialData?.data) ? initialData.data : [],
  );
  const [metrics, setMetrics] = useState(
    initialData?.metrics || { total: 0, pending: 0, approved: 0, rejected: 0 },
  );
  const [loading, setLoading] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState("all");
  const [leaveTypeFilter, setLeaveTypeFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [teacherFilter, setTeacherFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Action states
  const [busyId, setBusyId] = useState(null);
  const [editingApp, setEditingApp] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // A4 Print Modal
  const [previewApp, setPreviewApp] = useState(null);
  const modalPrintRef = useRef(null);

  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      const res = await serverRequest(
        `${API_BASE}/api/admin/leave-applications`,
        { cache: "no-store" },
      );
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "ছুটির আবেদন লোড করা যায়নি।");
      }
      setApplications(Array.isArray(json.data) ? json.data : []);
      if (json.metrics) setMetrics(json.metrics);
    } catch (err) {
      console.error("Admin fetch leave applications error:", err);
      toast.error(err.message || "ডাটা লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }, []);

  // Derive distinct teachers and years for filter dropdowns
  const teacherOptions = useMemo(() => {
    const map = new Map();
    applications.forEach((a) => {
      if (a.teacherEmail && !map.has(a.teacherEmail)) {
        map.set(a.teacherEmail, {
          email: a.teacherEmail,
          name: a.teacherName || a.teacherEmail,
          teacherId: a.teacherId || "",
        });
      }
    });
    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [applications]);

  const yearOptions = useMemo(() => {
    const set = new Set([Number(siteConfig.academicSession.currentEn)]);
    applications.forEach((a) => {
      if (a.year) set.add(Number(a.year));
    });
    return Array.from(set)
      .filter(Boolean)
      .sort((a, b) => b - a);
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter !== "all" && app.status !== statusFilter) return false;
      if (leaveTypeFilter !== "all" && app.leaveType !== leaveTypeFilter)
        return false;
      if (yearFilter !== "all" && String(app.year) !== String(yearFilter))
        return false;
      if (teacherFilter !== "all" && app.teacherEmail !== teacherFilter)
        return false;
      if (q) {
        const hay = [
          app.teacherName,
          app.teacherId,
          app.teacherEmail,
          app.application_no,
          app.department,
          app.reason,
          app.subject,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    applications,
    statusFilter,
    leaveTypeFilter,
    yearFilter,
    teacherFilter,
    searchQuery,
  ]);

  // Open Edit Modal with all fields editable
  const handleOpenEdit = (app) => {
    setEditingApp(app);
    setEditForm({
      leaveType: app.leaveType || "advance",
      applicationDate: app.applicationDate || "",
      subject: app.subject || DEFAULT_LEAVE_SUBJECTS[app.leaveType || "advance"],
      department: app.department || "",
      reason: app.reason || "",
      fromDate: app.fromDate || "",
      toDate: app.toDate || "",
      totalDays: String(app.totalDays || 1),
      approvedDays:
        app.approvedDays !== null && app.approvedDays !== undefined
          ? String(app.approvedDays)
          : String(app.totalDays || 1),
      teacherName: app.teacherName || "",
      teacherId: app.teacherId || "",
      adminRemarks: app.adminRemarks || "",
    });
  };

  const handleSaveEdit = async (e, alsoApprove = false) => {
    if (e) e.preventDefault();
    if (!editingApp || !editForm) return;

    if (editForm.toDate < editForm.fromDate) {
      toast.error("শেষের তারিখ শুরুর তারিখের আগে হতে পারবে না।");
      return;
    }

    try {
      setSavingEdit(true);
      const putRes = await serverRequest(
        `${API_BASE}/api/admin/leave-applications/${editingApp._id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...editForm,
            totalDays: parseInt(editForm.totalDays, 10) || 1,
            approvedDays:
              editForm.approvedDays !== ""
                ? parseInt(editForm.approvedDays, 10)
                : undefined,
            fromDay: getBengaliWeekday(editForm.fromDate),
            toDay: getBengaliWeekday(editForm.toDate),
          }),
        },
      );
      const putJson = await putRes.json();
      if (!putRes.ok || !putJson?.success) {
        throw new Error(putJson?.message || "আবেদন আপডেট করা যায়নি।");
      }

      if (alsoApprove) {
        const approveRes = await serverRequest(
          `${API_BASE}/api/admin/leave-applications/${editingApp._id}/approve`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              approvedDays:
                parseInt(editForm.approvedDays, 10) ||
                parseInt(editForm.totalDays, 10) ||
                1,
              adminRemarks: editForm.adminRemarks || "",
            }),
          },
        );
        const approveJson = await approveRes.json();
        if (!approveRes.ok || !approveJson?.success) {
          throw new Error(approveJson?.message || "অনুমোদন করা যায়নি।");
        }
        toast.success(
          approveJson.message || "আবেদন হালনাগাদ ও অনুমোদিত হয়েছে!",
        );
      } else {
        toast.success(putJson.message || "আবেদন সফলভাবে হালনাগাদ হয়েছে।");
      }

      setEditingApp(null);
      setEditForm(null);
      await fetchApplications();
    } catch (err) {
      console.error("Save/Approve edit error:", err);
      toast.error(err.message || "সমস্যা হয়েছে।");
    } finally {
      setSavingEdit(false);
    }
  };

  // Direct Approve (generates unique application_no + auto-syncs LEAVE to teacherattendance)
  const handleQuickApprove = async (app) => {
    const ok = window.confirm(
      `${app.teacherName}-এর ${toBengaliDigits(app.totalDays)} দিনের ছুটির আবেদন অনুমোদন করতে চান? অনুমোদনের সাথে সাথে আবেদন নম্বর তৈরি হবে এবং হাজিরায় ছুটি যুক্ত হবে।`,
    );
    if (!ok) return;

    try {
      setBusyId(app._id);
      const res = await serverRequest(
        `${API_BASE}/api/admin/leave-applications/${app._id}/approve`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            approvedDays: app.approvedDays ?? app.totalDays,
            adminRemarks: app.adminRemarks || "",
          }),
        },
      );
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "অনুমোদন করা যায়নি।");
      }
      toast.success(json.message || "ছুটির আবেদন অনুমোদিত হয়েছে!");
      await fetchApplications();
    } catch (err) {
      toast.error(err.message || "অনুমোদনে সমস্যা হয়েছে।");
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (app) => {
    const reasonInput = window.prompt(
      "প্রত্যাখ্যানের কারণ লিখুন (ঐচ্ছিক):",
      app.adminRemarks || "",
    );
    if (reasonInput === null) return;

    try {
      setBusyId(app._id);
      const res = await serverRequest(
        `${API_BASE}/api/admin/leave-applications/${app._id}/reject`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ adminRemarks: reasonInput.trim() }),
        },
      );
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "প্রত্যাখ্যান করা যায়নি।");
      }
      toast.info(json.message || "আবেদন প্রত্যাখ্যান করা হয়েছে।");
      await fetchApplications();
    } catch (err) {
      toast.error(err.message || "সমস্যা হয়েছে।");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (app) => {
    const ok = window.confirm(
      `${app.teacherName}-এর ছুটির আবেদন${app.application_no ? ` (${app.application_no})` : ""} স্থায়ীভাবে মুছে ফেলতে চান?`,
    );
    if (!ok) return;

    try {
      setBusyId(app._id);
      const res = await serverRequest(
        `${API_BASE}/api/admin/leave-applications/${app._id}`,
        { method: "DELETE" },
      );
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "মুছে ফেলা যায়নি।");
      }
      toast.success(json.message || "আবেদন মুছে ফেলা হয়েছে।");
      await fetchApplications();
    } catch (err) {
      toast.error(err.message || "মুছে ফেলতে সমস্যা হয়েছে।");
    } finally {
      setBusyId(null);
    }
  };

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

  return (
    <div className="space-y-6 pb-12 font-bornomala">
      {/* 1. Top Section Navigation Pills */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white rounded-2xl w-fit border border-border-soft shadow-xs">
        <Link
          href="/dashboard/admin/teachers-management/teachers-id-card"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-600 hover:text-primary hover:bg-surface-tint transition-all"
        >
          <CreditCard className="w-4 h-4" />
          <span>শিক্ষক আইডি কার্ড</span>
        </Link>

        <Link
          href="/dashboard/admin/teachers-management/attendance"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-600 hover:text-primary hover:bg-surface-tint transition-all"
        >
          <UserCheck className="w-4 h-4" />
          <span>দৈনিক শিক্ষক হাজিরা</span>
        </Link>

        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-primary text-white shadow-sm">
          <FileText className="w-4 h-4" />
          <span>ছুটির আবেদন ব্যবস্থাপনা</span>
        </span>
      </div>

      {/* 2. Header & KPI Cards */}
      <div className="bg-white rounded-2xl border border-border-soft p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-primary">
              শিক্ষক ছুটির আবেদন ব্যবস্থাপনা ও অনুমোদন
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              সকল অগ্রিম ও অতীতের ছুটির আবেদন পর্যালোচনা, সম্পাদনা, অনুমোদন (স্বয়ংক্রিয় আবেদন নং ও হাজিরা সিঙ্ক সহ) এবং অফিসিয়াল A4 প্রিন্ট করুন।
            </p>
          </div>

          <button
            type="button"
            onClick={fetchApplications}
            disabled={loading}
            className="btn-secondary !py-2 !px-4 text-xs self-start md:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>তালিকা রিফ্রেশ</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-primary text-white">
            <p className="text-xs font-bold opacity-85">মোট আবেদন</p>
            <p className="text-2xl font-black mt-1">
              {toBengaliDigits(metrics.total || 0)}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900">
            <p className="text-xs font-bold">অপেক্ষমাণ (Pending)</p>
            <p className="text-2xl font-black mt-1">
              {toBengaliDigits(metrics.pending || 0)}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900">
            <p className="text-xs font-bold">অনুমোদিত (Approved)</p>
            <p className="text-2xl font-black mt-1">
              {toBengaliDigits(metrics.approved || 0)}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-900">
            <p className="text-xs font-bold">প্রত্যাখ্যাত (Rejected)</p>
            <p className="text-2xl font-black mt-1">
              {toBengaliDigits(metrics.rejected || 0)}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Filter Bar */}
      <div className="bg-white rounded-2xl border border-border-soft p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="নাম, আইডি, আবেদন নং, বিভাগ বা কারণ খুঁজুন..."
            className="input-institutional !pl-9 !py-2 text-xs sm:text-sm"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-institutional !py-2 text-xs sm:text-sm font-bold"
        >
          <option value="all">সকল অবস্থা</option>
          <option value="pending">অপেক্ষমাণ (Pending)</option>
          <option value="approved">অনুমোদিত (Approved)</option>
          <option value="rejected">প্রত্যাখ্যাত (Rejected)</option>
        </select>

        <select
          value={teacherFilter}
          onChange={(e) => setTeacherFilter(e.target.value)}
          className="input-institutional !py-2 text-xs sm:text-sm font-bold"
        >
          <option value="all">সকল শিক্ষক</option>
          {teacherOptions.map((t) => (
            <option key={t.email} value={t.email}>
              {t.name} {t.teacherId ? `(${t.teacherId})` : ""}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="input-institutional !py-2 text-xs font-bold"
          >
            <option value="all">সকল বছর</option>
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {toBengaliDigits(y)}
              </option>
            ))}
          </select>

          <select
            value={leaveTypeFilter}
            onChange={(e) => setLeaveTypeFilter(e.target.value)}
            className="input-institutional !py-2 text-xs font-bold"
          >
            <option value="all">সকল ধরন</option>
            <option value="advance">অগ্রিম</option>
            <option value="past">অতীতের</option>
          </select>
        </div>
      </div>

      {/* 4. Applications Table */}
      <div className="bg-white rounded-2xl border border-border-soft shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm font-bold text-slate-500">
            তথ্য লোড হচ্ছে...
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            ফিল্টার অনুযায়ী কোনো ছুটির আবেদন পাওয়া যায়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-surface-tint/70 border-b border-border-soft text-primary font-black">
                <tr>
                  <th className="px-4 py-3">শিক্ষক ও আইডি</th>
                  <th className="px-4 py-3">ধরন ও আবেদন নং</th>
                  <th className="px-4 py-3">তারিখ ও দিন</th>
                  <th className="px-4 py-3">কারণ ও বিভাগ</th>
                  <th className="px-4 py-3">বাৎসরিক হিসাব (০৫ দিন)</th>
                  <th className="px-4 py-3">অবস্থা</th>
                  <th className="px-4 py-3 text-right">ব্যবস্থাপনা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredApplications.map((app) => {
                  const isBusy = busyId === app._id;
                  const summary = app.leaveSummary || {
                    yearlyLimit: DEFAULT_YEARLY_CASUAL_LEAVE_DAYS,
                    usedDays: 0,
                    totalUsedWithCurrent: 0,
                    remainingDays: DEFAULT_YEARLY_CASUAL_LEAVE_DAYS,
                    exceededDays: 0,
                  };

                  return (
                    <tr key={app._id} className="hover:bg-slate-50/70 align-top">
                      <td className="px-4 py-3">
                        <p className="font-black text-slate-900">
                          {app.teacherName}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          আইডি: {app.teacherId}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          বিভাগ: {app.department}
                        </p>
                      </td>

                      <td className="px-4 py-3 space-y-1">
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded bg-surface-tint text-primary font-bold text-[11px]">
                            {app.leaveType === "past"
                              ? "অতীতের ছুটি মঞ্জুর"
                              : "অগ্রিম ছুটি"}
                          </span>
                        </div>
                        {app.application_no ? (
                          <div className="inline-block px-2 py-0.5 rounded bg-primary text-white font-mono font-bold text-xs">
                            #{app.application_no}
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-400">
                            নম্বর অনির্ধারিত
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-bold text-slate-900">
                          {formatBengaliDate(app.fromDate)} →{" "}
                          {formatBengaliDate(app.toDate)}
                        </p>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          আবেদন: {toBengaliDigits(app.totalDays)} দিন
                          {app.approvedDays !== null &&
                          app.approvedDays !== undefined
                            ? ` • অনুমোদিত: ${toBengaliDigits(app.approvedDays)} দিন`
                            : ""}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          জমা: {formatBengaliDate(app.applicationDate)}
                        </p>
                      </td>

                      <td className="px-4 py-3 max-w-[220px]">
                        <p className="font-semibold text-slate-800 line-clamp-2">
                          {app.reason}
                        </p>
                        {app.adminRemarks && (
                          <p className="text-[11px] text-primary mt-0.5 line-clamp-1">
                            নোট: {app.adminRemarks}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3 text-[11px] whitespace-nowrap space-y-0.5">
                        <p className="text-slate-700 font-semibold">
                          ভোগকৃত: {toPaddedBengaliDays(summary.usedDays)} দিন
                        </p>
                        <p className="text-emerald-700 font-bold">
                          অবশিষ্ট: {toPaddedBengaliDays(summary.remainingDays)} দিন
                        </p>
                        {summary.exceededDays > 0 && (
                          <p className="text-rose-700 font-black">
                            অতিরিক্ত: {toPaddedBengaliDays(summary.exceededDays)} দিন
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge status={app.status} />
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewApp(app)}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                            title="A4 প্রিভিউ ও প্রিন্ট"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEdit(app)}
                            disabled={isBusy}
                            className="p-1.5 rounded-lg border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 cursor-pointer disabled:opacity-50"
                            title="সম্পাদনা করুন"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {app.status !== "approved" && (
                            <button
                              type="button"
                              onClick={() => handleQuickApprove(app)}
                              disabled={isBusy}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                              title="অনুমোদন করুন ও আবেদন নং তৈরি করুন"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>অনুমোদন</span>
                            </button>
                          )}

                          {app.status !== "rejected" && (
                            <button
                              type="button"
                              onClick={() => handleReject(app)}
                              disabled={isBusy}
                              className="p-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 cursor-pointer disabled:opacity-50"
                              title="প্রত্যাখ্যান করুন"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDelete(app)}
                            disabled={isBusy}
                            className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white cursor-pointer disabled:opacity-50"
                            title="মুছে ফেলুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* 5. Admin Full-Field Edit Modal */}
      {editingApp && editForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-5 py-4 bg-primary text-white flex items-center justify-between">
              <div className="flex items-center gap-2 font-black text-sm sm:text-base">
                <Edit3 className="w-4 h-4" />
                <span>
                  ছুটির আবেদন সম্পাদনা
                  {editingApp.application_no
                    ? ` (#${editingApp.application_no})`
                    : ""}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingApp(null);
                  setEditForm(null);
                }}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => handleSaveEdit(e, false)}
              className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-primary mb-1">
                    শিক্ষকের নাম
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.teacherName}
                    onChange={(e) =>
                      setEditForm({ ...editForm, teacherName: e.target.value })
                    }
                    className="input-institutional !py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-primary mb-1">
                    আইডি নং
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.teacherId}
                    onChange={(e) =>
                      setEditForm({ ...editForm, teacherId: e.target.value })
                    }
                    className="input-institutional !py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-primary mb-1">
                    আবেদনের ধরন
                  </label>
                  <select
                    value={editForm.leaveType}
                    onChange={(e) =>
                      setEditForm({ ...editForm, leaveType: e.target.value })
                    }
                    className="input-institutional !py-2 text-sm"
                  >
                    <option value="advance">অগ্রিম ছুটি (Advance)</option>
                    <option value="past">অতীতের ছুটি মঞ্জুর (Past)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-primary mb-1">
                    আবেদনের তারিখ
                  </label>
                  <input
                    type="date"
                    value={editForm.applicationDate}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        applicationDate: e.target.value,
                      })
                    }
                    className="input-institutional !py-2 text-sm font-ubuntu"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-primary mb-1">
                    বিভাগ
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.department}
                    onChange={(e) =>
                      setEditForm({ ...editForm, department: e.target.value })
                    }
                    className="input-institutional !py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-primary mb-1">
                  বিষয়
                </label>
                <input
                  type="text"
                  required
                  value={editForm.subject}
                  onChange={(e) =>
                    setEditForm({ ...editForm, subject: e.target.value })
                  }
                  className="input-institutional !py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-primary mb-1">
                  ছুটির কারণ
                </label>
                <input
                  type="text"
                  required
                  value={editForm.reason}
                  onChange={(e) =>
                    setEditForm({ ...editForm, reason: e.target.value })
                  }
                  className="input-institutional !py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-primary mb-1">
                    শুরুর তারিখ
                  </label>
                  <input
                    type="date"
                    required
                    value={editForm.fromDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      const days = calcInclusiveDays(val, editForm.toDate);
                      setEditForm({
                        ...editForm,
                        fromDate: val,
                        totalDays: days > 0 ? String(days) : editForm.totalDays,
                      });
                    }}
                    className="input-institutional !py-2 text-sm font-ubuntu"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-primary mb-1">
                    শেষের তারিখ
                  </label>
                  <input
                    type="date"
                    required
                    min={editForm.fromDate || undefined}
                    value={editForm.toDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      const days = calcInclusiveDays(editForm.fromDate, val);
                      setEditForm({
                        ...editForm,
                        toDate: val,
                        totalDays: days > 0 ? String(days) : editForm.totalDays,
                      });
                    }}
                    className="input-institutional !py-2 text-sm font-ubuntu"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-primary mb-1">
                    মোট দিন
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    required
                    value={editForm.totalDays}
                    onChange={(e) =>
                      setEditForm({ ...editForm, totalDays: e.target.value })
                    }
                    className="input-institutional !py-2 text-sm font-ubuntu font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-emerald-800 mb-1">
                    অনুমোদিত দিন
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={editForm.approvedDays}
                    onChange={(e) =>
                      setEditForm({ ...editForm, approvedDays: e.target.value })
                    }
                    className="input-institutional !py-2 text-sm font-ubuntu font-bold border-emerald-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-primary mb-1">
                  এডমিন মন্তব্য (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={editForm.adminRemarks}
                  onChange={(e) =>
                    setEditForm({ ...editForm, adminRemarks: e.target.value })
                  }
                  className="input-institutional !py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setEditingApp(null);
                    setEditForm(null);
                  }}
                  className="btn-secondary !py-2 !px-4 text-xs"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="btn-primary !py-2 !px-4 text-xs disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingEdit ? "সংরক্ষণ হচ্ছে..." : "পরিবর্তন সংরক্ষণ"}</span>
                </button>
                {editingApp.status !== "approved" && (
                  <button
                    type="button"
                    disabled={savingEdit}
                    onClick={() => handleSaveEdit(null, true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>সংরক্ষণ ও অনুমোদন</span>
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. A4 Print Preview Modal */}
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
                  A4 ছুটির আবেদন — {previewApp.teacherName}
                  {previewApp.application_no
                    ? ` (আবেদন নং: ${previewApp.application_no})`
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
