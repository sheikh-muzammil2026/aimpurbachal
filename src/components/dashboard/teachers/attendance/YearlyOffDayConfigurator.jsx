"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useMemo, useCallback } from "react";
import { toast } from "react-toastify";
import {
  Calendar,
  CalendarDays,
  Plus,
  Trash2,
  Pencil,
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Info,
} from "lucide-react";
import { toBengaliNumber } from "@/lib/attendance-config";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:5000";

const BN_MONTHS = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
];

const BN_WEEKDAYS_SHORT = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"];

const OFF_DAY_TYPES = [
  { value: "holiday", labelBn: "সরকারি / ধর্মীয় ছুটি", labelEn: "Public / Religious Holiday" },
  { value: "institutional_off", labelBn: "প্রতিষ্ঠানিক বন্ধ", labelEn: "Institutional Off-Day" },
  { value: "vacation", labelBn: "বার্ষিক / মৌসুমি ছুটি", labelEn: "Seasonal Vacation" },
  { value: "special", labelBn: "বিশেষ বন্ধ", labelEn: "Special Closure" },
];

function getTypeLabel(type, language) {
  const found = OFF_DAY_TYPES.find((t) => t.value === type) || OFF_DAY_TYPES[0];
  return language === "en" ? found.labelEn : found.labelBn;
}

export default function YearlyOffDayConfigurator({
  initialYear,
  initialOffDays = [],
  initialDateMap = {},
  language = "bn",
  onOffDaysChanged,
}) {
  const defaultYear = Number(initialYear) || new Date().getFullYear();

  const [selectedYear, setSelectedYear] = useState(defaultYear);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date().getMonth()); // 0-11
  const [offDays, setOffDays] = useState(initialOffDays);
  const [dateMap, setDateMap] = useState(initialDateMap);
  const [loading, setLoading] = useState(false);

  // Form states
  const [editingId, setEditingId] = useState(null);
  const [isRangeMode, setIsRangeMode] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [title, setTitle] = useState("");
  const [reason, setReason] = useState("");
  const [type, setType] = useState("holiday");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const isEn = language === "en";

  const fetchOffDaysForYear = useCallback(
    async (yr) => {
      try {
        setLoading(true);
        const res = await serverRequest(
          `${API_BASE}/api/admin/attendance/off-days?year=${yr}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.message || "বন্ধের দিন লোড করা যায়নি।");
        }
        setOffDays(json.offDays || []);
        setDateMap(json.dateMap || {});
      } catch (err) {
        console.error("Failed to fetch off-days:", err);
        toast.error(err.message || "বন্ধের দিন লোড করতে সমস্যা হয়েছে।");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const handleYearChange = (newYear) => {
    setSelectedYear(newYear);
    fetchOffDaysForYear(newYear);
  };

  const resetForm = () => {
    setEditingId(null);
    setIsRangeMode(false);
    setStartDate("");
    setEndDate("");
    setTitle("");
    setReason("");
    setType("holiday");
  };

  const handleStartEdit = (item) => {
    setEditingId(item.id || item._id);
    const range = Boolean(item.endDate && item.endDate !== item.startDate);
    setIsRangeMode(range);
    setStartDate(item.startDate || "");
    setEndDate(range ? item.endDate : "");
    setTitle(item.title || "");
    setReason(item.reason || "");
    setType(item.type || "holiday");
  };

  const handleCalendarDateClick = (dateStr) => {
    if (!isRangeMode) {
      setStartDate(dateStr);
      setEndDate("");
    } else if (!startDate || (startDate && endDate)) {
      setStartDate(dateStr);
      setEndDate("");
    } else if (dateStr >= startDate) {
      setEndDate(dateStr);
    } else {
      setEndDate(startDate);
      setStartDate(dateStr);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error(isEn ? "Please enter holiday title." : "বন্ধের দিনের শিরোনাম লিখুন।");
      return;
    }
    if (!startDate) {
      toast.error(isEn ? "Please select a date." : "অনুগ্রহ করে তারিখ নির্বাচন করুন।");
      return;
    }

    const effectiveEnd = isRangeMode && endDate ? endDate : startDate;
    if (effectiveEnd < startDate) {
      toast.error(
        isEn
          ? "End date cannot be earlier than start date."
          : "শেষের তারিখ শুরুর তারিখের আগে হতে পারবে না।"
      );
      return;
    }

    try {
      setSubmitting(true);
      const url = editingId
        ? `${API_BASE}/api/admin/attendance/off-days/${editingId}`
        : `${API_BASE}/api/admin/attendance/off-days`;
      const method = editingId ? "PUT" : "POST";

      const res = await serverRequest(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          reason: reason.trim(),
          type,
          startDate,
          endDate: effectiveEnd,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "সংরক্ষণ ব্যর্থ হয়েছে।");
      }

      toast.success(
        editingId
          ? isEn
            ? "Off-day updated successfully."
            : "বন্ধের দিন সফলভাবে আপডেট হয়েছে।"
          : isEn
            ? "Off-day added successfully."
            : "বন্ধের দিন সফলভাবে যুক্ত হয়েছে।"
      );

      const entryYear = Number(startDate.slice(0, 4)) || selectedYear;
      if (entryYear !== selectedYear) {
        setSelectedYear(entryYear);
      }
      resetForm();
      await fetchOffDaysForYear(entryYear);
      if (typeof onOffDaysChanged === "function") {
        onOffDaysChanged();
      }
    } catch (err) {
      toast.error(err.message || "সার্ভারের সাথে যোগাযোগে সমস্যা হয়েছে।");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, itemTitle) => {
    const confirmed = window.confirm(
      isEn
        ? `Delete "${itemTitle}" from the off-day calendar?`
        : `"${itemTitle}" বন্ধের দিনটি তালিকা থেকে মুছে ফেলতে চান?`
    );
    if (!confirmed) return;

    try {
      setDeletingId(id);
      const res = await serverRequest(`${API_BASE}/api/admin/attendance/off-days/${id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "মুছতে ব্যর্থ হয়েছে।");
      }
      toast.success(isEn ? "Off-day deleted." : "বন্ধের দিন মুছে ফেলা হয়েছে।");
      if (editingId === id) resetForm();
      await fetchOffDaysForYear(selectedYear);
      if (typeof onOffDaysChanged === "function") {
        onOffDaysChanged();
      }
    } catch (err) {
      toast.error(err.message || "মুছে ফেলতে সমস্যা হয়েছে।");
    } finally {
      setDeletingId(null);
    }
  };

  // Build interactive month calendar cells
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(
      Date.UTC(selectedYear, calendarMonth, 1)
    ).getUTCDay();
    const daysInMonth = new Date(
      Date.UTC(selectedYear, calendarMonth + 1, 0)
    ).getUTCDate();

    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(calendarMonth + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      const dateStr = `${selectedYear}-${mm}-${dd}`;
      const dow = new Date(Date.UTC(selectedYear, calendarMonth, d)).getUTCDay();
      cells.push({
        day: d,
        dateStr,
        isFriday: dow === 5,
        isSaturday: dow === 6,
        offDay: dateMap[dateStr] || null,
      });
    }
    return cells;
  }, [selectedYear, calendarMonth, dateMap]);

  const totalConfiguredDates = Object.keys(dateMap).length;
  const yearOptions = [
    defaultYear - 1,
    defaultYear,
    defaultYear + 1,
    defaultYear + 2,
  ];

  return (
    <div className="space-y-6">
      {/* Top Info & Year Selector Bar */}
      <div className="card-institutional !p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="badge-accent">
              <CalendarDays className="w-3.5 h-3.5" />
              {isEn ? "Yearly Holiday Calendar" : "বাৎসরিক বন্ধের দিন ক্যালেন্ডার"}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-primary">
            {isEn
              ? `Institutional Off-Days Configuration (${selectedYear})`
              : `প্রতিষ্ঠানিক বন্ধের দিন নির্ধারণ (${toBengaliNumber(selectedYear)})`}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            {isEn
              ? "Dates configured here are automatically marked as OFF_DAY across the system — teachers and staff are never marked absent on these dates."
              : "এখানে নির্ধারিত তারিখসমূহ স্বয়ংক্রিয়ভাবে 'বন্ধের দিন (OFF_DAY)' হিসেবে গণ্য হবে — আবাসিক/অনাবাসিক কোনো শিক্ষক বা স্টাফকে অনুপস্থিত দেখানো হবে না।"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 bg-surface-tint border border-border-soft px-3 py-2 rounded-xl">
            <Calendar className="w-4 h-4 text-primary" />
            <label htmlFor="offday-year-select" className="text-xs font-bold text-primary">
              {isEn ? "Year:" : "বছর:"}
            </label>
            <select
              id="offday-year-select"
              value={selectedYear}
              onChange={(e) => handleYearChange(Number(e.target.value))}
              className="bg-transparent text-sm font-black text-primary focus:outline-none cursor-pointer"
            >
              {yearOptions.map((yr) => (
                <option key={yr} value={yr}>
                  {isEn ? yr : toBengaliNumber(yr)}
                </option>
              ))}
            </select>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold">
            {isEn
              ? `${offDays.length} Entries (${totalConfiguredDates} Days)`
              : `মোট ${toBengaliNumber(offDays.length)}টি এন্ট্রি (${toBengaliNumber(totalConfiguredDates)} দিন)`}
          </div>

          <button
            type="button"
            onClick={() => fetchOffDaysForYear(selectedYear)}
            disabled={loading}
            className="btn-secondary !py-2 !px-3"
            title={isEn ? "Refresh" : "রিফ্রেশ"}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Main 2-Column Layout: Form + Interactive Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Add / Edit Form */}
        <div className="lg:col-span-5 card-institutional !p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border-soft/50 pb-3">
            <h3 className="text-base font-black text-primary flex items-center gap-2">
              {editingId ? (
                <>
                  <Pencil className="w-4 h-4 text-accent" />
                  <span>{isEn ? "Edit Off-Day" : "বন্ধের দিন সম্পাদনা করুন"}</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 text-accent" />
                  <span>{isEn ? "Add Off-Day / Holiday" : "নতুন বন্ধের দিন যুক্ত করুন"}</span>
                </>
              )}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-bold text-slate-500 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                {isEn ? "Cancel" : "বাতিল"}
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Single Date vs Range Toggle */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-surface-tint rounded-xl border border-border-soft">
              <button
                type="button"
                onClick={() => {
                  setIsRangeMode(false);
                  setEndDate("");
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  !isRangeMode
                    ? "bg-primary text-white shadow-xs"
                    : "text-primary hover:bg-white/70"
                }`}
              >
                {isEn ? "Single Date" : "একক তারিখ"}
              </button>
              <button
                type="button"
                onClick={() => setIsRangeMode(true)}
                className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isRangeMode
                    ? "bg-primary text-white shadow-xs"
                    : "text-primary hover:bg-white/70"
                }`}
              >
                {isEn ? "Date Range" : "তারিখের পরিসীমা (Range)"}
              </button>
            </div>

            <div className={`grid gap-3 ${isRangeMode ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
              <div>
                <label className="block text-xs font-bold text-primary mb-1">
                  {isRangeMode
                    ? isEn
                      ? "Start Date *"
                      : "শুরুর তারিখ *"
                    : isEn
                      ? "Date *"
                      : "তারিখ *"}
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input-institutional !py-2.5 text-sm font-ubuntu"
                />
              </div>

              {isRangeMode && (
                <div>
                  <label className="block text-xs font-bold text-primary mb-1">
                    {isEn ? "End Date *" : "শেষের তারিখ *"}
                  </label>
                  <input
                    type="date"
                    required
                    min={startDate || undefined}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="input-institutional !py-2.5 text-sm font-ubuntu"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-primary mb-1">
                {isEn ? "Holiday / Off-Day Title *" : "ছুটি / বন্ধের দিনের শিরোনাম *"}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isEn
                    ? "e.g., Eid-ul-Fitr Holiday, Victory Day"
                    : "যেমন: ঈদুল ফিতরের ছুটি, স্বাধীনতা দিবস, শীতকালীন বন্ধ"
                }
                className="input-institutional !py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-primary mb-1">
                {isEn ? "Category" : "বন্ধের ধরন"}
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="input-institutional !py-2.5 text-sm"
              >
                {OFF_DAY_TYPES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {isEn ? opt.labelEn : opt.labelBn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-primary mb-1">
                {isEn ? "Notes / Reason (Optional)" : "বিস্তারিত কারণ / মন্তব্য (ঐচ্ছিক)"}
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  isEn
                    ? "Optional circular reference or remarks..."
                    : "প্রয়োজনে নোটিশ নম্বর বা অতিরিক্ত বিবরণ লিখুন..."
                }
                className="input-institutional !py-2 text-sm resize-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="btn-navy w-full !py-2.5 disabled:opacity-60"
              >
                {submitting ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : editingId ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>
                  {submitting
                    ? isEn
                      ? "Saving..."
                      : "সংরক্ষণ হচ্ছে..."
                    : editingId
                      ? isEn
                        ? "Update Off-Day"
                        : "আপডেট সংরক্ষণ করুন"
                      : isEn
                        ? "Save Off-Day"
                        : "বন্ধের দিন সংরক্ষণ করুন"}
                </span>
              </button>
            </div>
          </form>
        </div>

        {/* Right: Interactive Calendar Picker */}
        <div className="lg:col-span-7 card-institutional !p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft/50 pb-3">
            <div>
              <h3 className="text-base font-black text-primary">
                {BN_MONTHS[calendarMonth]} {toBengaliNumber(selectedYear)}
              </h3>
              <p className="text-xs text-slate-500">
                {isEn
                  ? "Click any date on the calendar to populate the form."
                  : "ফর্মে তারিখ বসাতে ক্যালেন্ডারের যেকোনো তারিখে ক্লিক করুন।"}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (calendarMonth === 0) {
                    setCalendarMonth(11);
                    handleYearChange(selectedYear - 1);
                  } else {
                    setCalendarMonth((m) => m - 1);
                  }
                }}
                className="p-2 rounded-lg border border-border-soft bg-surface-tint text-primary hover:bg-accent hover:text-white transition-colors cursor-pointer"
                aria-label="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <select
                value={calendarMonth}
                onChange={(e) => setCalendarMonth(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-lg border border-border-soft bg-white text-xs font-bold text-primary"
              >
                {BN_MONTHS.map((mName, idx) => (
                  <option key={mName} value={idx}>
                    {mName}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  if (calendarMonth === 11) {
                    setCalendarMonth(0);
                    handleYearChange(selectedYear + 1);
                  } else {
                    setCalendarMonth((m) => m + 1);
                  }
                }}
                className="p-2 rounded-lg border border-border-soft bg-surface-tint text-primary hover:bg-accent hover:text-white transition-colors cursor-pointer"
                aria-label="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {BN_WEEKDAYS_SHORT.map((dayName, idx) => (
              <div
                key={dayName}
                className={`py-1.5 text-xs font-black rounded-lg ${
                  idx === 5
                    ? "bg-slate-200 text-slate-800"
                    : idx === 6
                      ? "bg-surface-tint text-primary"
                      : "bg-slate-100 text-slate-700"
                }`}
              >
                {dayName}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-14 rounded-lg bg-slate-50/50" />;
              }

              const isSelectedStart = startDate === cell.dateStr;
              const isSelectedEnd = endDate === cell.dateStr;
              const isInSelectedRange =
                isRangeMode &&
                startDate &&
                endDate &&
                cell.dateStr >= startDate &&
                cell.dateStr <= endDate;

              const isConfiguredOff = Boolean(cell.offDay);

              let cellStyle =
                "bg-white border-slate-200 text-slate-800 hover:border-accent hover:bg-surface-tint/40";
              if (isSelectedStart || isSelectedEnd) {
                cellStyle =
                  "bg-primary border-primary text-white shadow-sm ring-2 ring-accent/50";
              } else if (isInSelectedRange) {
                cellStyle = "bg-accent/20 border-accent text-primary";
              } else if (isConfiguredOff) {
                cellStyle =
                  "bg-surface-tint border-2 border-primary text-primary font-bold";
              } else if (cell.isFriday) {
                cellStyle =
                  "bg-slate-100 border-slate-300 text-slate-600 hover:border-accent";
              }

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => handleCalendarDateClick(cell.dateStr)}
                  title={
                    cell.offDay
                      ? `${cell.dateStr} — ${cell.offDay.title}`
                      : cell.isFriday
                        ? `${cell.dateStr} — শুক্রবার (অনাবাসিক বন্ধ / আবাসিক ২ শিফট)`
                        : cell.dateStr
                  }
                  className={`h-14 p-1.5 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${cellStyle}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-black">
                      {toBengaliNumber(cell.day)}
                    </span>
                    {isConfiguredOff && (
                      <span
                        className={`text-[10px] leading-none ${
                          isSelectedStart || isSelectedEnd
                            ? "text-white"
                            : "text-primary"
                        }`}
                      >
                        ◆
                      </span>
                    )}
                  </div>

                  {isConfiguredOff ? (
                    <span
                      className={`text-[9px] leading-tight line-clamp-1 font-bold ${
                        isSelectedStart || isSelectedEnd
                          ? "text-white/95"
                          : "text-primary"
                      }`}
                    >
                      {cell.offDay.title}
                    </span>
                  ) : cell.isFriday ? (
                    <span className="text-[9px] opacity-75">শুক্র</span>
                  ) : cell.isSaturday ? (
                    <span className="text-[9px] text-accent font-semibold">
                      ৯:০০
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border-soft/40 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-surface-tint border-2 border-primary inline-flex items-center justify-center text-[8px] text-primary">
                ◆
              </span>
              {isEn ? "Configured Institutional Off-Day" : "নির্ধারিত প্রতিষ্ঠানিক বন্ধ"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-slate-200 border border-slate-400 inline-block" />
              {isEn
                ? "Friday (Non-Res Off / Res & Hifz 2 Terms)"
                : "শুক্রবার (অনাবাসিক বন্ধ / আবাসিক ও হিফজ ২ শিফট)"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-accent" />
              {isEn ? "Saturday: 09:00 AM Non-Res Cutoff" : "শনিবার: অনাবাসিক প্রবেশ ৯:০০ টা"}
            </span>
          </div>
        </div>
      </div>

      {/* Configured Off-Days Table for Selected Year */}
      <div className="card-institutional !p-0 overflow-hidden">
        <div className="px-5 py-4 bg-surface-tint/70 border-b border-border-soft flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-black text-primary">
            {isEn
              ? `All Configured Off-Days in ${selectedYear}`
              : `${toBengaliNumber(selectedYear)} সালের সকল নির্ধারিত বন্ধের দিন`}
          </h3>
          <span className="text-xs font-bold text-primary">
            {isEn
              ? `${offDays.length} items`
              : `মোট ${toBengaliNumber(offDays.length)}টি তালিকা`}
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-accent" />
            <span>{isEn ? "Loading off-days..." : "বন্ধের দিনের তালিকা লোড হচ্ছে..."}</span>
          </div>
        ) : offDays.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 px-4">
            {isEn
              ? `No institutional off-days configured for ${selectedYear} yet. Use the form above to add holidays.`
              : `${toBengaliNumber(selectedYear)} সালের জন্য এখনো কোনো প্রতিষ্ঠানিক বন্ধের দিন যুক্ত করা হয়নি। উপরের ফর্ম থেকে যুক্ত করুন।`}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-institutional">
              <thead>
                <tr>
                  <th className="w-12 text-center">{isEn ? "SL" : "ক্র."}</th>
                  <th>{isEn ? "Title" : "শিরোনাম"}</th>
                  <th>{isEn ? "Date / Range" : "তারিখ / সময়সীমা"}</th>
                  <th className="text-center">{isEn ? "Days" : "দিন সংখ্যা"}</th>
                  <th>{isEn ? "Category" : "ধরন"}</th>
                  <th>{isEn ? "Reason / Note" : "কারণ / বিবরণ"}</th>
                  <th className="text-right">{isEn ? "Actions" : "অ্যাকশন"}</th>
                </tr>
              </thead>
              <tbody>
                {offDays.map((item, idx) => {
                  const id = item.id || item._id;
                  const isSingle = !item.endDate || item.endDate === item.startDate;
                  return (
                    <tr key={id}>
                      <td className="text-center font-bold text-primary">
                        {isEn ? idx + 1 : toBengaliNumber(idx + 1)}
                      </td>
                      <td className="font-bold text-primary">
                        <span className="inline-flex items-center gap-1.5">
                          <span aria-hidden="true">◆</span>
                          <span>{item.title}</span>
                        </span>
                      </td>
                      <td className="font-ubuntu font-semibold text-xs whitespace-nowrap">
                        {isSingle
                          ? item.startDate
                          : `${item.startDate} → ${item.endDate}`}
                      </td>
                      <td className="text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-surface-tint text-primary border border-border-soft text-xs font-black">
                          {isEn
                            ? `${item.totalDays || 1}d`
                            : `${toBengaliNumber(item.totalDays || 1)} দিন`}
                        </span>
                      </td>
                      <td className="text-xs font-semibold text-slate-700">
                        {getTypeLabel(item.type, language)}
                      </td>
                      <td className="text-xs text-slate-600 max-w-xs break-words">
                        {item.reason || "—"}
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(item)}
                            className="p-1.5 rounded-lg border border-border-soft bg-surface-tint text-primary hover:bg-accent hover:text-white transition-colors cursor-pointer"
                            title={isEn ? "Edit" : "সম্পাদনা"}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === id}
                            onClick={() => handleDelete(id, item.title)}
                            className="p-1.5 rounded-lg border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
                            title={isEn ? "Delete" : "মুছে ফেলুন"}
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
    </div>
  );
}
