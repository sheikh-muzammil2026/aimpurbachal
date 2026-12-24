"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect, useRef, useMemo } from "react";
import { useReactToPrint } from "react-to-print";
import {
  Printer,
  Calendar,
  X,
  RefreshCw,
  Users,
  Layers,
  Filter,
} from "lucide-react";
import {
  getDhakaTime,
  formatMonthBangla,
  toBengaliNumber,
} from "@/lib/attendance-config";
import {
  NonResidentialKhataReport,
  ResidentialKhataReport,
  KHATA_PRINT_PAGE_STYLE,
} from "@/components/dashboard/teacher/attendance/MonthlyKhataPrintSheets";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

export default function MonthlyAttendancePrintModal({
  initialReportType = "non-residential", // 'non-residential' | 'residential'
  onClose,
  language = "bn",
}) {
  const isEn = language === "en";
  const printContentRef = useRef(null);

  const [reportType, setReportType] = useState(initialReportType);
  const [selectedMonth, setSelectedMonth] = useState(() =>
    getDhakaTime().dateStr.slice(0, 7)
  );
  const [selectedTeacherId, setSelectedTeacherId] = useState("all");
  const [reloadTick, setReloadTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reportData, setReportData] = useState(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    serverRequest(
      `${API_BASE}/api/admin/teachers-attendance/monthly-sheet?month=${encodeURIComponent(
        selectedMonth
      )}`,
      { cache: "no-store", signal: controller.signal }
    )
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.message || "মাসিক হাজিরা শিট লোড করতে সমস্যা হয়েছে।");
        }
        if (active) {
          setReportData(json);
          setError(null);
        }
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        console.error("Monthly sheet fetch error:", err);
        if (active) {
          setError(err.message || "সার্ভার থেকে মাসিক রিপোর্ট লোড করা যায়নি।");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedMonth, reloadTick]);

  const handleMonthChange = (newMonth) => {
    setLoading(true);
    setError(null);
    setSelectedMonth(newMonth);
  };

  const handleReload = () => {
    setLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  };

  const activeGroupTeachers = useMemo(() => {
    if (!reportData) return [];
    return reportType === "residential"
      ? reportData.residentialTeachers || []
      : reportData.nonResidentialTeachers || [];
  }, [reportData, reportType]);

  const teachersToPrint = useMemo(() => {
    if (selectedTeacherId === "all") return activeGroupTeachers;
    return activeGroupTeachers.filter(
      (t) => (t.teacherId || t.mongoId) === selectedTeacherId
    );
  }, [activeGroupTeachers, selectedTeacherId]);

  const handlePrint = useReactToPrint({
    contentRef: printContentRef,
    documentTitle:
      reportType === "residential"
        ? `Residential-Teachers-Attendance-${selectedMonth}`
        : `Non-Residential-Teachers-Attendance-${selectedMonth}`,
    pageStyle: KHATA_PRINT_PAGE_STYLE,
  });

  const formattedMonth = formatMonthBangla(selectedMonth, true);
  const pageCount =
    reportType === "residential"
      ? teachersToPrint.length
      : Math.ceil(teachersToPrint.length / 2);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-xs">
      <div className="bg-white rounded-2xl w-full max-w-[96vw] max-h-[94vh] flex flex-col border-2 border-primary shadow-2xl overflow-hidden">
        {/* Top Modal Control Header */}
        <div className="px-4 sm:px-6 py-4 bg-primary text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-white/15 border border-border-soft/40">
              <Printer className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black">
                {reportType === "residential"
                  ? isEn
                    ? "Residential & Hifz Teachers Monthly Print Register (B&W)"
                    : "আবাসিক ও হিফজ শিক্ষক মাসিক হাজিরা খাতা (সাদা-কালো প্রিন্ট)"
                  : isEn
                    ? "Non-Residential Teachers Monthly Print Register (B&W)"
                    : "অনাবাসিক শিক্ষক মাসিক হাজিরা খাতা (সাদা-কালো প্রিন্ট)"}
              </h2>
              <p className="text-xs text-surface-tint">
                {isEn
                  ? "A4 Landscape • Pure Black & White Laser/Inkjet Optimized"
                  : `A4 ল্যান্ডস্কেপ • সাদা-কালো প্রিন্টের উপযোগী • ${formattedMonth}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar: Switch Report Type, Month, Teacher Filter, Print Trigger */}
        <div className="px-4 sm:px-6 py-3 bg-surface-tint border-b border-border-soft flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Report Type Switch */}
            <div className="inline-flex p-1 rounded-xl bg-white border border-border-soft">
              <button
                type="button"
                onClick={() => {
                  setReportType("non-residential");
                  setSelectedTeacherId("all");
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  reportType === "non-residential"
                    ? "bg-primary text-white"
                    : "text-primary hover:bg-surface-tint"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>
                  {isEn ? "Non-Residential (2/Page)" : "অনাবাসিক (২ জন/পৃষ্ঠা)"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setReportType("residential");
                  setSelectedTeacherId("all");
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  reportType === "residential"
                    ? "bg-primary text-white"
                    : "text-primary hover:bg-surface-tint"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>
                  {isEn ? "Residential & Hifz (1/Page)" : "আবাসিক ও হিফজ (১ জন/পৃষ্ঠা)"}
                </span>
              </button>
            </div>

            {/* Month Picker */}
            <div className="inline-flex items-center gap-2 bg-white border border-border-soft px-3 py-1.5 rounded-xl">
              <Calendar className="w-4 h-4 text-primary" />
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => handleMonthChange(e.target.value)}
                className="text-xs font-bold font-ubuntu text-primary bg-transparent focus:outline-none cursor-pointer"
              />
            </div>

            {/* Optional Single Teacher Filter */}
            <div className="inline-flex items-center gap-1.5 bg-white border border-border-soft px-3 py-1.5 rounded-xl">
              <Filter className="w-3.5 h-3.5 text-primary" />
              <select
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="text-xs font-bold text-primary bg-transparent focus:outline-none cursor-pointer max-w-[200px]"
              >
                <option value="all">
                  {isEn
                    ? `All Teachers (${activeGroupTeachers.length})`
                    : `সকল শিক্ষক (${toBengaliNumber(activeGroupTeachers.length)} জন)`}
                </option>
                {activeGroupTeachers.map((t) => (
                  <option
                    key={t.teacherId || t.mongoId}
                    value={t.teacherId || t.mongoId}
                  >
                    {t.teacherName} ({t.designation})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold text-primary">
              {isEn
                ? `${teachersToPrint.length} teachers • ${pageCount} A4 page(s)`
                : `${toBengaliNumber(teachersToPrint.length)} জন শিক্ষক • ${toBengaliNumber(pageCount)} পৃষ্ঠা`}
            </span>

            <button
              type="button"
              onClick={handleReload}
              disabled={loading}
              className="btn-secondary !py-2 !px-3"
              title={isEn ? "Reload" : "রিলোড"}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            <button
              type="button"
              onClick={() => handlePrint()}
              disabled={loading || teachersToPrint.length === 0}
              className="btn-navy !py-2 !px-4 disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              <span>
                {isEn
                  ? "Print / Save PDF (A4 Landscape)"
                  : "প্রিন্ট / PDF সংরক্ষণ করুন"}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Pure Black & White A4 Landscape Preview */}
        <div className="flex-1 overflow-auto bg-slate-200 p-4 sm:p-6">
          {loading ? (
            <div className="py-20 text-center text-sm font-bold text-primary flex flex-col items-center gap-3">
              <RefreshCw className="w-7 h-7 animate-spin text-accent" />
              <span>
                {isEn
                  ? "Generating monthly register sheets..."
                  : "মাসিক হাজিরা খাতা প্রস্তুত করা হচ্ছে..."}
              </span>
            </div>
          ) : error ? (
            <div className="py-16 text-center text-sm font-bold text-rose-700 bg-white rounded-xl border border-rose-300 max-w-lg mx-auto p-6">
              {error}
            </div>
          ) : (
            <div ref={printContentRef}>
              {reportType === "residential" ? (
                <ResidentialKhataReport
                  teachers={teachersToPrint}
                  monthStr={selectedMonth}
                />
              ) : (
                <NonResidentialKhataReport
                  teachers={teachersToPrint}
                  monthStr={selectedMonth}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
