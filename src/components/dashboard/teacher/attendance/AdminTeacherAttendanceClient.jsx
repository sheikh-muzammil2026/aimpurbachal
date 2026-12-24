"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useCallback, useMemo } from "react";
import Link from "next/link";
import siteConfig from "@/config/siteConfig";
import { useLanguage } from "@/context/LanguageContext";
import { getDhakaTime, toBengaliNumber } from "@/lib/attendance-config";
import {
  Shield,
  UserCheck,
  Users,
  UserX,
  CheckCircle2,
  AlertCircle,
  Calendar,
  CalendarDays,
  CreditCard,
  Clock,
  RefreshCw,
  Search,
  Filter,
  Briefcase,
  Info,
  Printer,
  FileText,
} from "lucide-react";
import { AttendanceStatusLegend } from "@/components/dashboard/teacher/attendance/AttendanceStatusBadge";
import AdminTeacherAttendanceTable from "@/components/dashboard/teacher/attendance/AdminTeacherAttendanceTable";
import YearlyOffDayConfigurator from "@/components/dashboard/teacher/attendance/YearlyOffDayConfigurator";
import MonthlyAttendancePrintModal from "@/components/dashboard/teacher/attendance/MonthlyAttendancePrintModal";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

export default function AdminTeacherAttendanceClient({
  initialDate,
  initialYear,
  initialAttendanceData,
  initialOffDaysData,
}) {
  const { language } = useLanguage();
  const isEn = language === "en";

  const todayStr = getDhakaTime().dateStr;
  const [activeTab, setActiveTab] = useState("daily"); // 'daily' | 'off-days'

  // Monthly Print Register Modal states (react-to-print)
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printReportType, setPrintReportType] = useState("non-residential");

  const handleOpenPrintReport = (type) => {
    setPrintReportType(type);
    setPrintModalOpen(true);
  };

  // Daily Attendance states (hydrated from Server Component props)
  const [selectedDate, setSelectedDate] = useState(initialDate || todayStr);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [teacherTypeFilter, setTeacherTypeFilter] = useState("all"); // 'all' | 'non-residential' | 'residential'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [metrics, setMetrics] = useState(
    initialAttendanceData?.metrics || {
      totalTeachers: 0,
      presentToday: 0,
      absentToday: 0,
      onTimeToday: 0,
      lateToday: 0,
      leaveToday: 0,
      offDayToday: 0,
    }
  );
  const [attendanceList, setAttendanceList] = useState(
    initialAttendanceData?.attendanceList || []
  );
  const [dayMeta, setDayMeta] = useState({
    isToday: initialAttendanceData?.isToday ?? true,
    isFriday: initialAttendanceData?.isFriday ?? false,
    isSaturday: initialAttendanceData?.isSaturday ?? false,
    isOffDay: initialAttendanceData?.isOffDay ?? false,
    offDayInfo: initialAttendanceData?.offDayInfo || null,
  });

  const fetchDailyAttendance = useCallback(
    async (dateOverride) => {
      const targetDate = dateOverride || selectedDate;
      try {
        setLoading(true);
        setError(null);
        const res = await serverRequest(
          `${API_BASE}/api/admin/teachers-attendance?date=${encodeURIComponent(targetDate)}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.message || "শিক্ষক হাজিরা তথ্য লোড করতে সমস্যা হয়েছে।");
        }
        setMetrics(
          json.metrics || {
            totalTeachers: 0,
            presentToday: 0,
            absentToday: 0,
            onTimeToday: 0,
            lateToday: 0,
            leaveToday: 0,
            offDayToday: 0,
          }
        );
        setAttendanceList(json.attendanceList || []);
        setDayMeta({
          isToday: Boolean(json.isToday),
          isFriday: Boolean(json.isFriday),
          isSaturday: Boolean(json.isSaturday),
          isOffDay: Boolean(json.isOffDay),
          offDayInfo: json.offDayInfo || null,
        });
      } catch (err) {
        console.error("Failed to fetch daily attendance:", err);
        setError(err.message || "সার্ভার থেকে তথ্য লোড করা যায়নি।");
      } finally {
        setLoading(false);
      }
    },
    [selectedDate]
  );

  const handleDateChange = (newDate) => {
    setSelectedDate(newDate);
    fetchDailyAttendance(newDate);
  };

  // Client-side instant filtering on loaded daily rows
  const filteredAttendanceList = useMemo(() => {
    let list = attendanceList;

    if (teacherTypeFilter === "non-residential") {
      list = list.filter((i) => i.teacherType !== "residential");
    } else if (teacherTypeFilter === "residential") {
      list = list.filter((i) => i.teacherType === "residential");
    }

    if (statusFilter === "present") {
      list = list.filter((i) => i.hasCheckedIn);
    } else if (statusFilter === "absent") {
      list = list.filter((i) => i.attendanceStatus === "ABSENT");
    } else if (statusFilter === "onTime") {
      list = list.filter((i) => i.attendanceStatus === "PRESENT");
    } else if (statusFilter === "late") {
      list = list.filter((i) => i.attendanceStatus === "LATE");
    } else if (statusFilter === "leave") {
      list = list.filter((i) => i.attendanceStatus === "LEAVE");
    } else if (statusFilter === "offDay") {
      list = list.filter((i) => i.attendanceStatus === "OFF_DAY");
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (i) =>
          (i.teacherName || "").toLowerCase().includes(q) ||
          (i.teacherId || "").toLowerCase().includes(q) ||
          (i.designation || "").toLowerCase().includes(q) ||
          (i.teacherEmail || "").toLowerCase().includes(q)
      );
    }

    return list;
  }, [attendanceList, teacherTypeFilter, statusFilter, searchQuery]);

  const metricCards = [
    {
      label: isEn ? "Total Teachers" : "মোট শিক্ষক",
      value: metrics.totalTeachers ?? 0,
      sub: isEn ? "Registered Faculty" : "নথিভুক্ত শিক্ষকমণ্ডলী",
      shape: "",
      icon: Users,
      accent: "bg-primary text-white",
    },
    {
      label: isEn ? "Present (On Time)" : "সময়মতো উপস্থিত",
      value: metrics.onTimeToday ?? 0,
      sub: isEn ? "■ On Time Arrival" : "■ নির্ধারিত সময়ে প্রবেশ",
      shape: "■",
      icon: CheckCircle2,
      accent: "bg-surface-tint text-primary border border-primary",
    },
    {
      label: isEn ? "Late Arrival" : "বিলম্বিত (Late)",
      value: metrics.lateToday ?? 0,
      sub: isEn ? "▲ After Cutoff" : "▲ নির্ধারিত সময়ের পরে",
      shape: "▲",
      icon: AlertCircle,
      accent: "bg-amber-50 text-amber-900 border border-amber-600",
    },
    {
      label: isEn ? "Approved Leave" : "অনুমোদিত ছুটি",
      value: metrics.leaveToday ?? 0,
      sub: isEn ? "● Advance / Resolved" : "● অগ্রিম বা অনুমোদিত",
      shape: "●",
      icon: Briefcase,
      accent: "bg-sky-50 text-primary border border-accent",
    },
    {
      label: isEn ? "Off-Day" : "বন্ধের দিন",
      value: metrics.offDayToday ?? 0,
      sub: isEn ? "◆ Holiday / Weekly Off" : "◆ ছুটি / সাপ্তাহিক বন্ধ",
      shape: "◆",
      icon: CalendarDays,
      accent: "bg-slate-100 text-slate-800 border border-slate-500",
    },
    {
      label: isEn ? "Absent" : "অনুপস্থিত",
      value: metrics.absentToday ?? 0,
      sub: isEn ? "✖ Unexcused Absence" : "✖ হাজিরা রেকর্ড নেই",
      shape: "✖",
      icon: UserX,
      accent: "bg-rose-50 text-rose-900 border-2 border-rose-700",
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Section Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white rounded-2xl w-fit border border-border-soft shadow-xs">
        <Link
          href="/dashboard/admin/teachers-management/teachers-id-card"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-600 hover:text-primary hover:bg-surface-tint transition-all"
        >
          <CreditCard className="w-4 h-4" />
          <span>{isEn ? "Teacher ID Cards" : "শিক্ষক আইডি কার্ড"}</span>
        </Link>

        <button
          type="button"
          onClick={() => setActiveTab("daily")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === "daily"
              ? "bg-primary text-white shadow-sm"
              : "text-primary hover:bg-surface-tint"
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>{isEn ? "Daily Attendance Register" : "দৈনিক শিক্ষক হাজিরা"}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("off-days")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === "off-days"
              ? "bg-primary text-white shadow-sm"
              : "text-primary hover:bg-surface-tint"
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          <span>
            {isEn ? "Yearly Off-Day Configurator" : "বাৎসরিক বন্ধের দিন সেটিংস"}
          </span>
        </button>

        <Link
          href="/dashboard/admin/teachers-management/leave-applications"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-600 hover:text-primary hover:bg-surface-tint transition-all"
        >
          <FileText className="w-4 h-4" />
          <span>{isEn ? "Leave Applications" : "ছুটির আবেদন ব্যবস্থাপনা"}</span>
        </Link>
      </div>

      {/* Institutional Blue Hero Header */}
      <div className="relative rounded-2xl bg-gradient-to-r from-primary via-accent-hover to-primary p-6 sm:p-7 text-white border border-border-soft/40 shadow-md overflow-hidden">
        <div className="absolute -top-20 -right-16 w-64 h-64 bg-accent/25 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-border-soft/40 text-xs font-bold text-surface-tint">
              <Shield className="w-3.5 h-3.5" />
              <span>
                {isEn
                  ? `${siteConfig.name.short} Administrative Attendance Control`
                  : `${siteConfig.name.bn} — প্রশাসনিক শিক্ষক হাজিরা`}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {activeTab === "off-days"
                ? isEn
                  ? "Yearly Off-Day & Holiday Calendar"
                  : "বাৎসরিক বন্ধের দিন ও ছুটির ক্যালেন্ডার"
                : isEn
                  ? "Teacher Attendance Management"
                  : "শিক্ষক হাজিরা ব্যবস্থাপনা ও পর্যবেক্ষণ"}
            </h1>
            <p className="text-xs sm:text-sm text-surface-tint/90 max-w-2xl">
              {isEn
                ? "Monitor residential (3-shift), Hifz (3-shift), and non-residential daily attendance, leaves, and institutional off-days."
                : "আবাসিক (৩ শিফট), হিফজ (৩ শিফট) ও অনাবাসিক সকল শিক্ষকের দৈনিক হাজিরা, ছুটি এবং বাৎসরিক বন্ধের দিন পরিচালনা করুন।"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenPrintReport("non-residential")}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white text-primary hover:bg-surface-tint border border-border-soft text-xs font-black shadow-sm transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4 text-primary" />
              <span>
                {isEn
                  ? "Print Non-Residential Report"
                  : "অনাবাসিক রিপোর্ট প্রিন্ট"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenPrintReport("residential")}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white border border-border-soft/50 text-xs font-black shadow-sm transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4 text-white" />
              <span>
                {isEn
                  ? "Print Residential Report"
                  : "আবাসিক ও হিফজ রিপোর্ট প্রিন্ট"}
              </span>
            </button>

            <Link
              href="/dashboard/teacher/teachers-attendance"
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-border-soft/40 text-white text-xs font-bold transition-all"
            >
              <Clock className="w-4 h-4" />
              <span>{isEn ? "Teacher Portal" : "শিক্ষক পোর্টাল"}</span>
            </Link>

            {activeTab === "daily" && (
              <button
                type="button"
                onClick={() => fetchDailyAttendance()}
                disabled={loading}
                className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-border-soft/40 text-white transition-all disabled:opacity-50 cursor-pointer"
                title={isEn ? "Refresh" : "রিফ্রেশ করুন"}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* TAB 1: DAILY ATTENDANCE REGISTER */}
      {activeTab === "daily" ? (
        <div className="space-y-5">
          {/* Active Schedule / Holiday Context Banner */}
          {dayMeta.isOffDay && dayMeta.offDayInfo ? (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-surface-tint border-2 border-primary text-primary">
              <CalendarDays className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm">
                <p className="font-black">
                  ◆{" "}
                  {isEn
                    ? `Institutional Off-Day: ${dayMeta.offDayInfo.title}`
                    : `প্রতিষ্ঠানিক বন্ধের দিন: ${dayMeta.offDayInfo.title}`}
                </p>
                <p className="text-slate-700 mt-0.5">
                  {isEn
                    ? "All teachers are automatically marked as OFF_DAY — nobody is counted as absent on this date."
                    : "এই তারিখে সকল শিক্ষক স্বয়ংক্রিয়ভাবে 'বন্ধের দিন (OFF_DAY)' হিসেবে চিহ্নিত — কাউকে অনুপস্থিত গণ্য করা হয়নি।"}
                </p>
              </div>
            </div>
          ) : dayMeta.isFriday ? (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-surface-tint/80 border border-border-soft text-primary">
              <Info className="w-5 h-5 shrink-0 mt-0.5 text-accent" />
              <div className="text-xs sm:text-sm">
                <p className="font-black">
                  {isEn
                    ? "Friday Schedule Active"
                    : "শুক্রবারের বিশেষ সময়সূচি কার্যকর"}
                </p>
                <p className="text-slate-700 mt-0.5">
                  {isEn
                    ? "Residential & Hifz teachers have 2 active terms (Morning & Evening — Term 2 is OFF). Non-Residential teachers have their weekly off-day."
                    : "আবাসিক ও হিফজ শিক্ষকদের ২টি শিফট (সকাল ও সন্ধ্যা/রাত — ২য় শিফট বন্ধ)। অনাবাসিক শিক্ষকদের সাপ্তাহিক ছুটি (OFF_DAY)।"}
                </p>
              </div>
            </div>
          ) : dayMeta.isSaturday ? (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-surface-tint/80 border border-border-soft text-primary">
              <Clock className="w-5 h-5 shrink-0 mt-0.5 text-accent" />
              <div className="text-xs sm:text-sm">
                <p className="font-black">
                  {isEn
                    ? "Saturday Rule Active (Non-Residential Cutoff: 09:00 AM)"
                    : "শনিবারের সময়সূচি কার্যকর (অনাবাসিক প্রবেশের শেষ সময় সকাল ০৯:০০ টা)"}
                </p>
                <p className="text-slate-700 mt-0.5">
                  {isEn
                    ? "Non-Residential check-ins after 09:00 AM on Saturday are automatically counted as Late."
                    : "শনিবারে সকাল ০৯:০০ টার পর অনাবাসিক শিক্ষকদের প্রবেশ হাজিরা 'বিলম্বিত (Late)' হিসেবে গণ্য হয়।"}
                </p>
              </div>
            </div>
          ) : null}

          {/* 6 Summary Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
            {metricCards.map((card, idx) => {
              const IconComp = card.icon;
              return (
                <div
                  key={idx}
                  className="card-institutional !p-4 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-600 leading-tight">
                      {card.label}
                    </span>
                    <div className={`p-2 rounded-lg shrink-0 ${card.accent}`}>
                      <IconComp className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <p className="text-2xl font-black text-primary">
                      {isEn ? card.value : toBengaliNumber(card.value)}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500 mt-0.5 truncate">
                      {card.sub}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Filter & Controls Card */}
          <div className="card-institutional !p-4 sm:!p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Date Picker + Today Button + Teacher Type Switch */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2 bg-surface-tint border border-border-soft px-3 py-2 rounded-xl">
                  <Calendar className="w-4 h-4 text-primary" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="bg-transparent text-xs sm:text-sm font-bold font-ubuntu text-primary focus:outline-none cursor-pointer"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleDateChange(todayStr)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedDate === todayStr
                      ? "bg-primary text-white"
                      : "bg-surface-tint text-primary border border-border-soft hover:bg-accent hover:text-white"
                  }`}
                >
                  {isEn ? "Today" : "আজকের তারিখ"}
                </button>

                <select
                  value={teacherTypeFilter}
                  onChange={(e) => setTeacherTypeFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-white border border-border-soft text-primary focus:outline-none focus:ring-2 focus:ring-accent/30 cursor-pointer"
                >
                  <option value="all">
                    {isEn ? "All Teacher Types" : "সকল ধরন (আবাসিক ও অনাবাসিক)"}
                  </option>
                  <option value="non-residential">
                    {isEn ? "Non-Residential Only" : "শুধুমাত্র অনাবাসিক"}
                  </option>
                  <option value="residential">
                    {isEn ? "Residential & Hifz Only" : "শুধুমাত্র আবাসিক ও হিফজ"}
                  </option>
                </select>
              </div>

              {/* Search Input */}
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-primary/60 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isEn
                      ? "Search by Name, Podobi, ID or Email..."
                      : "নাম, পদবি, আইডি বা ইমেইল দিয়ে খুঁজুন..."
                  }
                  className="input-institutional !py-2 !pl-9 text-xs sm:text-sm"
                />
              </div>
            </div>

            {/* Status Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border-soft/40">
              <span className="text-xs font-bold text-primary inline-flex items-center gap-1 mr-1">
                <Filter className="w-3.5 h-3.5 text-accent" />
                {isEn ? "Status:" : "ফিল্টার:"}
              </span>
              {[
                { key: "all", label: isEn ? "All" : "সবাই", count: metrics.totalTeachers },
                { key: "onTime", label: isEn ? "■ On Time" : "■ সময়মতো", count: metrics.onTimeToday },
                { key: "late", label: isEn ? "▲ Late" : "▲ বিলম্বিত", count: metrics.lateToday },
                { key: "leave", label: isEn ? "● Leave" : "● ছুটি", count: metrics.leaveToday },
                { key: "offDay", label: isEn ? "◆ Off-Day" : "◆ বন্ধ", count: metrics.offDayToday },
                { key: "absent", label: isEn ? "✖ Absent" : "✖ অনুপস্থিত", count: metrics.absentToday },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === tab.key
                      ? "bg-primary text-white shadow-xs"
                      : "bg-surface-tint/60 text-primary border border-border-soft hover:bg-surface-tint"
                  }`}
                >
                  {tab.label} ({isEn ? tab.count ?? 0 : toBengaliNumber(tab.count ?? 0)})
                </button>
              ))}
            </div>
          </div>

          {/* Shape-based Status Key */}
          <AttendanceStatusLegend language={language} />

          {/* Attendance Table Container */}
          <div className="card-institutional !p-0 overflow-hidden">
            <div className="px-5 py-4 bg-surface-tint/70 border-b border-border-soft flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-primary">
                  {isEn ? "Daily Attendance Register" : "দৈনিক শিক্ষক হাজিরা রেজিস্টার"}
                </h2>
                <span className="text-xs font-ubuntu font-bold px-2.5 py-0.5 rounded-md bg-white border border-border-soft text-primary">
                  {selectedDate}
                </span>
              </div>
              <span className="text-xs font-bold text-primary">
                {isEn
                  ? `Showing ${filteredAttendanceList.length} teachers`
                  : `মোট প্রদর্শিত: ${toBengaliNumber(filteredAttendanceList.length)} জন`}
              </span>
            </div>

            {loading ? (
              <div className="py-16 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
                <RefreshCw className="w-6 h-6 animate-spin text-accent" />
                <span>{isEn ? "Loading attendance records..." : "হাজিরা তথ্য লোড হচ্ছে..."}</span>
              </div>
            ) : error ? (
              <div className="py-14 text-center text-sm font-bold text-rose-700 px-4">
                {error}
              </div>
            ) : (
              <AdminTeacherAttendanceTable
                attendanceList={filteredAttendanceList}
                language={language}
                isFriday={dayMeta.isFriday}
              />
            )}
          </div>
        </div>
      ) : (
        /* TAB 2: YEARLY OFF-DAY CONFIGURATOR */
        <YearlyOffDayConfigurator
          initialYear={initialYear}
          initialOffDays={initialOffDaysData?.offDays || []}
          initialDateMap={initialOffDaysData?.dateMap || {}}
          language={language}
          onOffDaysChanged={() => fetchDailyAttendance()}
        />
      )}

      {/* Black & White Individual Monthly Attendance Print Modal (react-to-print) */}
      {printModalOpen && (
        <MonthlyAttendancePrintModal
          key={printReportType}
          initialReportType={printReportType}
          onClose={() => setPrintModalOpen(false)}
          language={language}
        />
      )}
    </div>
  );
}
