"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Calendar,
  CreditCard,
  Award,
  Clock,
  User,
  ArrowRight,
  Bell,
  AlertCircle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  FileText,
  GraduationCap,
  ShieldAlert,
  Receipt,
} from "lucide-react";
import { toast } from "react-toastify";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

const formatBnAmount = (amount) =>
  Number(amount || 0).toLocaleString("bn-BD", { maximumFractionDigits: 2 });

export default function UnifiedStudentParentDashboard({
  initialData = {},
  initialSearchParams = {},
}) {
  const initialOverview = initialData?.overview?.success
    ? initialData.overview
    : null;
  const initialChildrenList = Array.isArray(initialOverview?.children)
    ? initialOverview.children
    : [];
  const initialSelectedId =
    initialSearchParams?.studentId ||
    initialOverview?.student?.studentId ||
    initialChildrenList[0]?.studentId ||
    "";

  const [data, setData] = useState(initialOverview);
  const [children, setChildren] = useState(initialChildrenList);
  const [selectedStudentId, setSelectedStudentId] = useState(initialSelectedId);
  const [loading, setLoading] = useState(() => !initialOverview);

  const skipInitialFetchRef = useRef(Boolean(initialOverview));

  const fetchOverview = useCallback(async (studentId = "") => {
    try {
      setLoading(true);
      const url = studentId
        ? `${API_BASE}/api/portal/me?studentId=${encodeURIComponent(studentId)}`
        : `${API_BASE}/api/portal/me`;

      const res = await serverRequest(url, { cache: "no-store" });
      const json = await res.json();
      if (json?.success) {
        setData(json);
        if (Array.isArray(json.children)) {
          setChildren(json.children);
        }
      } else {
        toast.error(json?.message || "পোর্টাল ডাটা লোড করা যায়নি");
      }
    } catch (err) {
      console.error("Portal overview error:", err);
      toast.error("সার্ভার থেকে পোর্টাল তথ্য লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (skipInitialFetchRef.current) {
      skipInitialFetchRef.current = false;
      return;
    }
    fetchOverview(selectedStudentId);
  }, [selectedStudentId, fetchOverview]);

  const student = data?.student || null;
  const attendance = data?.attendance || null;
  const finance = data?.finance || null;
  const examSummary = data?.examSummary || { upcomingCount: 0, latestExamTitle: null };
  const noticesSummary = data?.noticesSummary || { total: 0, recent: [] };
  const hasDue = Boolean(finance?.hasDue && Number(finance?.totalDue || 0) > 0);

  if (!loading && data?.unlinked) {
    return (
      <div className="dashboard-container font-bornomala text-text-body">
        <div className="max-w-2xl mx-auto mt-10 bg-surface-card border border-border-soft rounded-3xl p-8 text-center shadow-sm space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-black text-primary">
            শিক্ষার্থী আইডি যুক্ত করা হয়নি
          </h1>
          <p className="text-sm text-text-muted leading-relaxed">
            {data?.message ||
              "আপনার অ্যাকাউন্টের সাথে এখনো কোনো শিক্ষার্থী আইডি যুক্ত করা হয়নি। অনুগ্রহ করে মাদরাসা অফিসে যোগাযোগ করে আপনার শিক্ষার্থী আইডি লিংক করে নিন।"}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => fetchOverview("")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>পুনরায় যাচাই করুন</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container space-y-6 font-bornomala text-text-body antialiased selection:bg-primary selection:text-white">
      {/* Top Student Identity Hero Banner */}
      <div className="bg-primary text-white p-6 sm:p-8 rounded-3xl shadow-md border border-border-soft/40 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-border-soft/50 shadow-md bg-white/10 flex-shrink-0 flex items-center justify-center">
              {student?.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={student.photo}
                  alt={student.name || "শিক্ষার্থী"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <GraduationCap className="w-9 h-9 text-white/90" />
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-surface-tint/20 text-border-soft border border-border-soft/30">
                  শিক্ষার্থী ও অভিভাবক পোর্টাল
                </span>
                {children.length > 1 && (
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="bg-black/30 text-white text-xs px-2.5 py-1 rounded-xl border border-border-soft/40 focus:outline-none cursor-pointer"
                  >
                    {children.map((c) => (
                      <option
                        key={c.studentId}
                        value={c.studentId}
                        className="text-slate-900"
                      >
                        {c.name} ({c.className}) — ID: {c.studentId}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold text-white">
                {student?.name || (loading ? "লোড হচ্ছে..." : "শিক্ষার্থী")}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-border-soft">
                <span>
                  আইডি:{" "}
                  <strong className="text-white font-mono">
                    {student?.studentId || "—"}
                  </strong>
                </span>
                <span>
                  শ্রেণি: <strong className="text-white">{student?.className || "—"}</strong>
                </span>
                <span>
                  রোল: <strong className="text-white">{student?.roll || "—"}</strong>
                </span>
                {student?.division && (
                  <span>
                    বিভাগ: <strong className="text-white">{student.division}</strong>
                  </span>
                )}
                {student?.sessionYear && (
                  <span>
                    শিক্ষাবর্ষ:{" "}
                    <strong className="text-white">{student.sessionYear}</strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => fetchOverview(selectedStudentId)}
              disabled={loading}
              className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-2xl transition-colors backdrop-blur-sm cursor-pointer disabled:opacity-50"
              title="রিফ্রেশ করুন"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? "animate-spin" : ""}`} />
            </button>

            <Link
              href={`/dashboard/parent/payments${selectedStudentId ? `?studentId=${encodeURIComponent(selectedStudentId)}` : ""}`}
              className="flex items-center gap-2 px-5 py-3 bg-accent hover:bg-accent-hover text-white font-bold text-xs sm:text-sm rounded-2xl shadow-md transition-all whitespace-nowrap"
            >
              <CreditCard className="w-4 h-4" />
              <span>ফি ও ভাউচার দেখুন</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Navigation Strip (Strictly NO ID Card or Certificate links) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {[
          {
            href: "/dashboard/parent/child-profile",
            icon: User,
            title: "ভর্তি প্রোফাইল",
            sub: "পূর্ণাঙ্গ তথ্য",
          },
          {
            href: "/dashboard/parent/payments",
            icon: Receipt,
            title: "ফি ও ভাউচার",
            sub: "বকেয়া ও রসিদ",
          },
          {
            href: "/dashboard/parent/routines",
            icon: Clock,
            title: "পরীক্ষার রুটিন",
            sub: "নিজস্ব সময়সূচি",
          },
          {
            href: "/dashboard/parent/results",
            icon: Award,
            title: "পরীক্ষার ফলাফল",
            sub: "প্রকাশিত মার্কশিট",
          },
          {
            href: "/dashboard/parent/admit-card",
            icon: FileText,
            title: "প্রবেশপত্র",
            sub: "Admit Card",
          },
          {
            href: "/dashboard/parent/attendance",
            icon: Calendar,
            title: "ডিজিটাল হাজিরা",
            sub: "উপস্থিতি রিপোর্ট",
          },
          {
            href: "/dashboard/parent/notices",
            icon: Bell,
            title: "অফিসিয়াল নোটিশ",
            sub: "বিজ্ঞপ্তি ইনবক্স",
          },
        ].map((nav) => {
          const IconComp = nav.icon;
          const query = selectedStudentId
            ? `?studentId=${encodeURIComponent(selectedStudentId)}`
            : "";
          return (
            <Link
              key={nav.href}
              href={`${nav.href}${query}`}
              className="p-3.5 bg-surface-card rounded-2xl border border-border-soft/50 hover:border-accent hover:bg-surface-tint/30 shadow-2xs flex items-center gap-2.5 transition-all group"
            >
              <div className="w-9 h-9 rounded-xl bg-surface-tint text-primary flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0 border border-border-soft/40">
                <IconComp className="w-4 h-4 text-accent" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-text-body truncate">
                  {nav.title}
                </p>
                <p className="text-[10px] text-text-muted truncate">{nav.sub}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Live Due Notice Alert Banner (if Due > 0) */}
      {hasDue && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-sm font-black text-rose-900">
                বর্তমান বকেয়া ফি: ৳ {formatBnAmount(finance?.totalDue)}
              </p>
              <p className="text-xs text-rose-700">
                ফলাফল পত্র (Result Sheet) এবং প্রবেশপত্র (Admit Card) দেখার ও প্রিন্ট করার জন্য সম্পূর্ণ বকেয়া পরিশোধ করতে হবে।
              </p>
            </div>
          </div>
          <Link
            href={`/dashboard/parent/payments${selectedStudentId ? `?studentId=${encodeURIComponent(selectedStudentId)}` : ""}#due-voucher`}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold whitespace-nowrap transition-colors"
          >
            <span>বকেয়া ভাউচার দেখুন</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Core Live Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. Live Finance & Due Status */}
        <div className="bg-surface-card p-6 rounded-3xl border border-border-soft/50 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CreditCard
                  className={`w-5 h-5 ${hasDue ? "text-rose-600" : "text-emerald-600"}`}
                />
                <h3 className="font-bold text-primary text-base">
                  আর্থিক হিসাব ও বকেয়া স্ট্যাটাস
                </h3>
              </div>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${
                  hasDue
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }`}
              >
                {hasDue ? "বকেয়া রয়েছে" : "পরিশোধিত"}
              </span>
            </div>

            <div
              className={`text-center py-4 rounded-2xl border my-2 ${
                hasDue
                  ? "bg-rose-50/60 border-rose-100"
                  : "bg-emerald-50/60 border-emerald-100"
              }`}
            >
              <p className="text-xs text-text-muted">সর্বমোট বকেয়া (Total Due)</p>
              <p
                className={`text-3xl font-black mt-1 ${
                  hasDue ? "text-rose-600" : "text-emerald-700"
                }`}
              >
                ৳ {formatBnAmount(finance?.totalDue ?? 0)}
              </p>
              <p className="text-[11px] text-text-muted mt-1">
                {hasDue
                  ? `বকেয়া মাস: ${finance?.dueMonthsCount || 0} টি${
                      finance?.sessionFeeDue > 0 ? " + সেশন ফি বকেয়া" : ""
                    }`
                  : "কোনো বকেয়া নেই — রেজাল্ট ও এডমিট কার্ড উন্মুক্ত"}
              </p>
            </div>

            <div className="space-y-1.5 text-xs text-text-muted mt-3">
              <div className="flex justify-between">
                <span>সর্বমোট পরিশোধিত ফি:</span>
                <span className="font-bold text-emerald-700">
                  ৳ {formatBnAmount(finance?.totalPaid ?? 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>মোট পরিশোধিত ভাউচার:</span>
                <span className="font-bold text-text-body">
                  {finance?.paidVouchersCount ?? 0} টি
                </span>
              </div>
              <div className="flex justify-between">
                <span>সর্বশেষ পরিশোধ:</span>
                <span className="font-semibold text-text-body">
                  {finance?.lastPaymentDate
                    ? `৳ ${formatBnAmount(finance.lastPaymentAmount)} (${finance.lastPaymentDate})`
                    : "এখনো কোনো লেনদেন নেই"}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100">
            <Link
              href={`/dashboard/parent/payments${selectedStudentId ? `?studentId=${encodeURIComponent(selectedStudentId)}` : ""}`}
              className={`w-full py-2.5 px-4 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 ${
                hasDue
                  ? "bg-rose-600 hover:bg-rose-700"
                  : "bg-primary hover:bg-primary-hover"
              }`}
            >
              <span>
                {hasDue ? "বকেয়া ভাউচার ও পেমেন্ট হিস্টোরি" : "সকল রসিদ ও হিসাব দেখুন"}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* 2. Live Attendance Card */}
        <div className="bg-surface-card p-6 rounded-3xl border border-border-soft/50 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-accent" />
                <h3 className="font-bold text-primary text-base">
                  ডিজিটাল উপস্থিতি সারাংশ
                </h3>
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-surface-tint text-primary border border-border-soft/50">
                লাইভ ডাটা
              </span>
            </div>

            {attendance && attendance.totalDays > 0 ? (
              <>
                <div className="flex items-center gap-5 my-4">
                  <div className="relative w-24 h-24 rounded-full border-4 border-accent flex flex-col items-center justify-center bg-surface-tint flex-shrink-0">
                    <span className="text-2xl font-black text-primary">
                      {attendance.percentage}%
                    </span>
                    <span className="text-[10px] text-text-muted font-medium">
                      উপস্থিতির হার
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-text-body">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>
                        উপস্থিত: <strong>{attendance.presentDays} দিন</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-text-body">
                      <XCircle className="w-4 h-4 text-rose-500" />
                      <span>
                        অনুপস্থিত: <strong>{attendance.absentDays} দিন</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-text-body">
                      <Clock className="w-4 h-4 text-amber-500" />
                      <span>
                        বিলম্ব: <strong>{attendance.lateDays} দিন</strong>
                      </span>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-text-muted bg-surface-tint/50 p-3 rounded-2xl border border-border-soft/30">
                  মোট {attendance.totalDays} কর্মদিবসের রেকর্ড সংরক্ষিত রয়েছে।
                  {attendance.lastDate ? ` সর্বশেষ তারিখ: ${attendance.lastDate}` : ""}
                </p>
              </>
            ) : (
              <div className="my-6 p-5 text-center bg-surface-subtle rounded-2xl border border-dashed border-border-soft/60">
                <Calendar className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-bold text-text-body">
                  এখনো কোনো হাজিরা রেকর্ড যুক্ত হয়নি
                </p>
                <p className="text-[11px] text-text-muted mt-1">
                  শিক্ষক হাজিরা এন্ট্রি করলে এখানে লাইভ আপডেট দেখা যাবে।
                </p>
              </div>
            )}
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100">
            <Link
              href={`/dashboard/parent/attendance${selectedStudentId ? `?studentId=${encodeURIComponent(selectedStudentId)}` : ""}`}
              className="w-full py-2.5 px-4 bg-accent hover:bg-accent-hover text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
            >
              <span>পূর্ণাঙ্গ হাজিরা রিপোর্ট দেখুন</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* 3. Live Exam & Official Notices Summary */}
        <div className="bg-surface-card p-6 rounded-3xl border border-border-soft/50 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-accent" />
                <h3 className="font-bold text-primary text-base">
                  পরীক্ষা ও সাম্প্রতিক নোটিশ
                </h3>
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-surface-tint text-primary border border-border-soft/50">
                {noticesSummary.total} টি নোটিশ
              </span>
            </div>

            {/* Upcoming Exam Routine Strip */}
            <div className="p-3.5 rounded-2xl bg-surface-tint/60 border border-border-soft/40 mb-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold text-primary">
                    নিজস্ব শ্রেণির পরীক্ষার রুটিন
                  </p>
                  <p className="text-xs font-black text-text-body mt-0.5">
                    {examSummary.latestExamTitle || "এখনো কোনো পরীক্ষার রুটিন প্রকাশিত হয়নি"}
                  </p>
                </div>
                <Link
                  href={`/dashboard/parent/routines${selectedStudentId ? `?studentId=${encodeURIComponent(selectedStudentId)}` : ""}`}
                  className="text-xs font-bold text-accent hover:text-primary whitespace-nowrap"
                >
                  দেখুন
                </Link>
              </div>
            </div>

            {/* Recent Targeted Notices */}
            <div className="space-y-2">
              {noticesSummary.recent.length > 0 ? (
                noticesSummary.recent.slice(0, 3).map((n) => (
                  <Link
                    key={n._id}
                    href={`/dashboard/parent/notices${selectedStudentId ? `?studentId=${encodeURIComponent(selectedStudentId)}` : ""}`}
                    className="block p-3 rounded-xl bg-surface-subtle hover:bg-surface-tint/40 border border-border-soft/30 transition-colors"
                  >
                    <p className="text-xs font-bold text-text-body line-clamp-1">
                      {n.title}
                    </p>
                    <p className="text-[10px] text-text-muted mt-0.5">
                      প্রেরক: {n.senderName} •{" "}
                      {n.publishDate
                        ? new Date(n.publishDate).toLocaleDateString("bn-BD")
                        : ""}
                    </p>
                  </Link>
                ))
              ) : (
                <div className="p-4 text-center rounded-2xl bg-surface-subtle border border-dashed border-border-soft/60 text-xs text-text-muted">
                  বর্তমানে কোনো অফিসিয়াল নোটিশ নেই।
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100">
            <Link
              href={`/dashboard/parent/notices${selectedStudentId ? `?studentId=${encodeURIComponent(selectedStudentId)}` : ""}`}
              className="w-full py-2.5 px-4 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
            >
              <span>সকল অফিসিয়াল নোটিশ দেখুন</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
