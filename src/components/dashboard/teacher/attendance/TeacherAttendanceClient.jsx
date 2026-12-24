"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { toast } from "react-toastify";
import siteConfig from "@/config/siteConfig";
import { useLanguage } from "@/context/LanguageContext";
import { useAttendanceGeolocation } from "@/hooks/useAttendanceGeolocation";
import {
  MADRASA_LOCATION,
  RESIDENTIAL_ATTENDANCE_RULES,
  HIFZ_ATTENDANCE_RULES,
  formatDhakaTimeWithSeconds,
  formatDhakaTimeOnly,
  formatDhakaDateBangla,
  toBengaliNumber,
} from "@/lib/attendance-config";
import {
  Clock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  CalendarDays,
  RefreshCw,
  LogIn,
  LogOut,
  History,
  Layers,
  ChevronDown,
  Lock,
  Info,
  MessageSquare,
  Send,
  X,
  FileText,
} from "lucide-react";
import { AttendanceStatusBadge, AttendanceStatusLegend } from "@/components/dashboard/teacher/attendance/AttendanceStatusBadge";
import PreviousDayAbsenceModal from "@/components/dashboard/teacher/attendance/PreviousDayAbsenceModal";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

function deriveHistoryStatus(item) {
  if (!item) return "ABSENT";
  if (item.status === "LEAVE" || item.isLeave) return "LEAVE";
  if (item.status === "OFF_DAY") return "OFF_DAY";
  if (item.status === "ABSENT" && !item.checkInTime) return "ABSENT";

  const shiftVals = item.shifts
    ? Object.values(item.shifts).filter((s) => Boolean(s?.checkInTime))
    : [];
  if (shiftVals.length > 0) {
    return shiftVals.some((s) => s.checkInStatus === "Late") ? "LATE" : "PRESENT";
  }
  if (item.checkInTime) {
    return item.checkInStatus === "Late" ? "LATE" : "PRESENT";
  }
  return "ABSENT";
}

export default function TeacherAttendanceClient({
  initialEmail = "",
  initialTodayPayload = null,
  initialHistory = [],
}) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const { data: session } = authClient.useSession();

  const effectiveEmail = (session?.user?.email || initialEmail || "").trim().toLowerCase();
  const loadedEmailRef = useRef(initialTodayPayload ? initialEmail.trim().toLowerCase() : "");

  // Server-hydrated attendance state
  const [todayPayload, setTodayPayload] = useState(initialTodayPayload);
  const [historyList, setHistoryList] = useState(initialHistory);
  const [loadingToday, setLoadingToday] = useState(!initialTodayPayload);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Action & modal states
  const [submittingAction, setSubmittingAction] = useState(null); // 'in' | 'out' | 'shift1-in' | etc.
  const [commentModal, setCommentModal] = useState({
    open: false,
    mode: "check-in", // 'check-in' | 'check-out'
    shiftId: null,
    promptMessage: "",
  });
  const [commentText, setCommentText] = useState("");
  const [expandedHistoryId, setExpandedHistoryId] = useState(null);

  // Live clock & GPS geofence
  const {
    currentTime,
    currentCoords,
    locationError,
    isLocating,
    geofenceStatus,
    requestLocation,
  } = useAttendanceGeolocation();

  const refreshAllData = useCallback(async (emailToUse) => {
    const targetEmail = (emailToUse || effectiveEmail || "").trim().toLowerCase();
    if (!targetEmail) return;
    try {
      setLoadingToday(true);
      setLoadingHistory(true);
      const [todayRes, histRes] = await Promise.all([
        serverRequest(
          `${API_BASE}/api/attendance/today?email=${encodeURIComponent(targetEmail)}`,
          { cache: "no-store", headers: { "x-user-email": targetEmail } }
        ),
        serverRequest(
          `${API_BASE}/api/attendance/history?email=${encodeURIComponent(targetEmail)}&limit=15`,
          { cache: "no-store", headers: { "x-user-email": targetEmail } }
        ),
      ]);
      const [todayJson, histJson] = await Promise.all([
        todayRes.json(),
        histRes.json(),
      ]);
      if (todayRes.ok && todayJson.success) {
        setTodayPayload(todayJson);
        loadedEmailRef.current = targetEmail;
      }
      if (histRes.ok && histJson.success) {
        setHistoryList(histJson.history || []);
      }
    } catch (err) {
      console.error("Failed to refresh teacher attendance:", err);
    } finally {
      setLoadingToday(false);
      setLoadingHistory(false);
    }
  }, [effectiveEmail]);

  // Sync if client session resolves an email different from SSR initialEmail
  useEffect(() => {
    if (!effectiveEmail || loadedEmailRef.current === effectiveEmail) return;
    let active = true;
    const controller = new AbortController();

    Promise.all([
      serverRequest(
        `${API_BASE}/api/attendance/today?email=${encodeURIComponent(effectiveEmail)}`,
        {
          cache: "no-store",
          headers: { "x-user-email": effectiveEmail },
          signal: controller.signal,
        }
      ).then((r) => r.json()),
      serverRequest(
        `${API_BASE}/api/attendance/history?email=${encodeURIComponent(effectiveEmail)}&limit=15`,
        {
          cache: "no-store",
          headers: { "x-user-email": effectiveEmail },
          signal: controller.signal,
        }
      ).then((r) => r.json()),
    ])
      .then(([todayJson, histJson]) => {
        if (!active) return;
        if (todayJson?.success) {
          setTodayPayload(todayJson);
          loadedEmailRef.current = effectiveEmail;
        }
        if (histJson?.success) {
          setHistoryList(histJson.history || []);
        }
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          console.error("Client sync teacher attendance error:", err);
        }
      })
      .finally(() => {
        if (active) {
          setLoadingToday(false);
          setLoadingHistory(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [effectiveEmail]);

  // Derived data from Express server payload
  const teacherUser = todayPayload?.user || {
    name: session?.user?.name || "শিক্ষক",
    email: effectiveEmail,
    designation: "শিক্ষক",
    teacherId: "",
  };
  const category = todayPayload?.category || "regular";
  const isMultiShift = category === "residential" || category === "hifz";
  const shiftRules =
    todayPayload?.shiftRules ||
    (category === "hifz"
      ? HIFZ_ATTENDANCE_RULES
      : category === "residential"
        ? RESIDENTIAL_ATTENDANCE_RULES
        : null);
  const activeShiftId = todayPayload?.activeShiftId || null;
  const disabledShifts = Array.isArray(todayPayload?.disabledShifts)
    ? todayPayload.disabledShifts
    : [];
  const todayAttendance = todayPayload?.attendance || null;
  const isFriday = Boolean(todayPayload?.isFriday);
  const isSaturday = Boolean(todayPayload?.isSaturday);
  const isOffDay = Boolean(todayPayload?.isOffDay);
  const offDayInfo = todayPayload?.offDayInfo || null;
  const effectiveCutoff = todayPayload?.effectiveCheckInCutoff || {
    labelBn: isSaturday ? "সকাল ০৯:০০ টা" : "সকাল ০৮:৪০ টা",
    labelEn: isSaturday ? "09:00 AM" : "08:40 AM",
    isSaturday,
  };
  const absenceResolution = todayPayload?.absenceResolution || {
    required: false,
    missingDates: [],
    missingCount: 0,
  };
  const isLocked = Boolean(
    absenceResolution?.required && absenceResolution?.missingDates?.length > 0
  );
  const madrasaLoc = todayPayload?.madrasaLocation || MADRASA_LOCATION;

  // Unified Check-In / Check-Out handler (all schedule/late/absence rules enforced by Express)
  const submitAttendanceAction = async ({ mode, shiftId = null, comment = "" }) => {
    if (!effectiveEmail) {
      toast.error(isEn ? "Please sign in first." : "অনুগ্রহ করে লগইন করুন।");
      return;
    }

    if (mode === "check-in" && isLocked) {
      toast.error(
        isEn
          ? "Resolve previous working-day absence first."
          : "আগে পূর্ববর্তী কার্যদিবসের অনুপস্থিতির তথ্য জমা দিন।"
      );
      return;
    }

    if (!currentCoords) {
      toast.info(
        isEn ? "Locating your GPS position..." : "আপনার অবস্থান যাচাই করা হচ্ছে..."
      );
      requestLocation();
      return;
    }

    const actionKey = `${shiftId || "single"}-${mode}`;
    const endpoint =
      mode === "check-in"
        ? `${API_BASE}/api/attendance/check-in`
        : `${API_BASE}/api/attendance/check-out`;

    try {
      setSubmittingAction(actionKey);
      const res = await serverRequest(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": effectiveEmail,
        },
        body: JSON.stringify({
          lat: currentCoords.lat,
          lng: currentCoords.lng,
          teacherEmail: effectiveEmail,
          teacherName: teacherUser.name,
          shiftId: shiftId || undefined,
          checkInComment: mode === "check-in" ? comment : undefined,
          checkOutComment: mode === "check-out" ? comment : undefined,
        }),
      });

      const data = await res.json();

      if (res.status === 401) {
        toast.error(
          isEn
            ? "Your session has expired. Please log in again."
            : "আপনার লগইন সেশনের মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে পুনরায় লগইন করুন।",
        );
        window.location.replace("/login");
        return;
      }

      // Server-enforced previous-day absence lock
      if (data.requiresAbsenceResolution) {
        setTodayPayload((prev) => ({
          ...(prev || {}),
          absenceResolution: {
            required: true,
            missingDates: data.missingDates || [],
            missingCount: data.missingCount || (data.missingDates || []).length,
          },
        }));
        toast.warning(data.message);
        return;
      }

      // Server-enforced Late Check-In or Early Check-Out reason comment
      if (data.requiresComment) {
        setCommentText("");
        setCommentModal({
          open: true,
          mode,
          shiftId,
          promptMessage: data.message || "",
        });
        return;
      }

      if (!res.ok || !data.success) {
        toast.error(data.message || "হাজিরা সাবমিট ব্যর্থ হয়েছে।");
        return;
      }

      toast.success(data.message || "হাজিরা সফলভাবে নিশ্চিত হয়েছে!");
      setCommentModal({ open: false, mode: "check-in", shiftId: null, promptMessage: "" });
      setCommentText("");
      await refreshAllData(effectiveEmail);
    } catch (err) {
      console.error("Attendance submit error:", err);
      toast.error(
        isEn
          ? "Failed to communicate with the server."
          : "সার্ভারের সাথে যোগাযোগে সমস্যা হয়েছে।"
      );
    } finally {
      setSubmittingAction(null);
    }
  };

  const handleCommentModalSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) {
      toast.error(
        isEn ? "Please enter a valid reason." : "অনুগ্রহ করে কারণ উল্লেখ করুন।"
      );
      return;
    }
    await submitAttendanceAction({
      mode: commentModal.mode,
      shiftId: commentModal.shiftId,
      comment: commentText.trim(),
    });
  };

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto">
      {/* 1. Institutional Blue Hero Header */}
      <div className="relative rounded-2xl bg-gradient-to-r from-primary via-accent-hover to-primary p-6 sm:p-7 text-white border border-border-soft/40 shadow-md overflow-hidden">
        <div className="absolute -top-20 -right-16 w-64 h-64 bg-accent/25 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-border-soft/40 text-xs font-bold text-surface-tint">
                <Clock className="w-3.5 h-3.5" />
                {isEn
                  ? `${siteConfig.name.short} Teacher Attendance Portal`
                  : `${siteConfig.name.bn} — শিক্ষক হাজিরা পোর্টাল`}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-accent text-white text-[11px] font-black">
                {category === "hifz"
                  ? isEn
                    ? "Hifz (3 Shifts)"
                    : "হিফজ বিভাগ (৩ শিফট)"
                  : category === "residential"
                    ? isEn
                      ? "Residential (3 Shifts)"
                      : "আবাসিক শিক্ষক (৩ শিফট)"
                    : isEn
                      ? "Non-Residential"
                      : "অনাবাসিক শিক্ষক"}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white">
              {isEn ? "Daily Teacher Attendance" : "দৈনিক শিক্ষক হাজিরা ও ছুটি ব্যবস্থাপনা"}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-surface-tint">
              <span>
                <strong>{isEn ? "Name:" : "নাম:"}</strong> {teacherUser.name}
              </span>
              <span>
                <strong>{isEn ? "Podobi:" : "পদবি:"}</strong> {teacherUser.designation}
              </span>
              {teacherUser.teacherId && (
                <span className="font-ubuntu">
                  <strong>ID:</strong> {teacherUser.teacherId}
                </span>
              )}
            </div>
          </div>

          {/* Live BST Clock */}
          <div className="bg-white/10 border border-border-soft/40 rounded-2xl px-5 py-3.5 text-left lg:text-right shrink-0">
            <p className="text-[11px] font-bold text-surface-tint/85 uppercase tracking-wider">
              {isEn ? "Bangladesh Standard Time (BST)" : "বাংলাদেশ সময় (BST)"}
            </p>
            <p className="text-2xl sm:text-3xl font-black font-ubuntu text-white tracking-tight mt-0.5">
              {formatDhakaTimeWithSeconds(currentTime)}
            </p>
            <p className="text-xs font-semibold text-surface-tint mt-0.5">
              {formatDhakaDateBangla(currentTime)}
            </p>
          </div>
        </div>
      </div>

      {/* 2. Friday / Saturday / Institutional Off-Day / Lock Banners */}
      {isLocked && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 border-2 border-rose-700 text-rose-950">
          <Lock className="w-5 h-5 shrink-0 mt-0.5 text-rose-700" />
          <div className="text-xs sm:text-sm">
            <p className="font-black">
              {isEn
                ? "Today's Attendance is Locked — Previous Working Day Absence Unresolved"
                : "আজকের হাজিরা সাময়িকভাবে বন্ধ — পূর্ববর্তী কার্যদিবসের অনুপস্থিতি নিষ্পত্তি প্রয়োজন"}
            </p>
            <p className="mt-0.5">
              {isEn
                ? `Missing Date(s): ${absenceResolution.missingDates.join(", ")}. Submit leave resolution to unlock check-in.`
                : `অনুপস্থিত তারিখ: ${absenceResolution.missingDates.join(", ")}। ছুটির আবেদন তথ্য জমা দেওয়ার সাথে সাথে আজকের হাজিরা উন্মুক্ত হবে।`}
            </p>
          </div>
        </div>
      )}

      {isOffDay && offDayInfo && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-surface-tint border-2 border-primary text-primary">
          <CalendarDays className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm">
            <p className="font-black">
              ◆ {offDayInfo.title}
            </p>
            <p className="text-slate-700 mt-0.5">
              {offDayInfo.isWeeklyOff
                ? isEn
                  ? "Today is Friday — Weekly off-day for Non-Residential teachers. You will not be marked absent."
                  : "আজ শুক্রবার — অনাবাসিক শিক্ষকদের সাপ্তাহিক ছুটি (OFF_DAY)। আজ অনুপস্থিত গণ্য হবে না।"
                : isEn
                  ? "Today is a configured Institutional Off-Day (OFF_DAY). Attendance is not required."
                  : "আজ প্রতিষ্ঠানিক বন্ধের দিন (OFF_DAY)। আজ হাজিরা দেওয়া বাধ্যতামূলক নয় এবং অনুপস্থিত গণ্য হবে না।"}
            </p>
          </div>
        </div>
      )}

      {/* Friday 2-Term UI Feedback for Residential & Hifz Teachers */}
      {isFriday && isMultiShift && !isOffDay && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-surface-tint border-2 border-accent text-primary">
          <Info className="w-5 h-5 shrink-0 mt-0.5 text-primary" />
          <div className="text-xs sm:text-sm">
            <p className="font-black">
              {isEn
                ? "Friday 2-Term Schedule Active (Term 2 is OFF)"
                : "শুক্রবারের বিশেষ সময়সূচি: শুধুমাত্র ২টি শিফট সক্রিয় (২য় শিফট বন্ধ / OFF)"}
            </p>
            <p className="text-slate-700 mt-0.5">
              {isEn
                ? "On Fridays, Residential & Hifz teachers only submit Term 1 (Morning) and Term 3 (Evening/Night). Term 2 (Noon/Class) is disabled and will NOT be counted as absent."
                : "শুক্রবারে আবাসিক ও হিফজ শিক্ষকদের জন্য শুধুমাত্র ১ম শিফট (সকাল) এবং ৩য় শিফট (সন্ধ্যা/রাত) প্রযোজ্য। ২য় শিফট (দুপুর/ক্লাস) স্বয়ংক্রিয়ভাবে বন্ধ (OFF) থাকবে এবং অনুপস্থিত গণ্য হবে না।"}
            </p>
          </div>
        </div>
      )}

      {/* Saturday 09:00 AM UI Feedback for Non-Residential Teachers */}
      {isSaturday && !isMultiShift && !isOffDay && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-surface-tint border-2 border-accent text-primary">
          <Clock className="w-5 h-5 shrink-0 mt-0.5 text-primary" />
          <div className="text-xs sm:text-sm">
            <p className="font-black">
              {isEn
                ? "Saturday Schedule Active — On-Time Check-In Deadline is 09:00 AM"
                : "শনিবারের সময়সূচি কার্যকর — সময়মতো প্রবেশের শেষ সময় সকাল ০৯:০০ টা"}
            </p>
            <p className="text-slate-700 mt-0.5">
              {isEn
                ? "For Non-Residential teachers on Saturdays, check-in up to 09:00 AM is On Time. Any check-in after 09:00 AM is marked Late."
                : "শনিবারে অনাবাসিক শিক্ষকদের সকাল ০৯:০০ টা পর্যন্ত প্রবেশ 'সময়মতো (On Time)' হিসেবে গণ্য হবে। ০৯:০০ টার পরে প্রবেশ করলে 'বিলম্বিত (Late)' গণ্য হবে।"}
            </p>
          </div>
        </div>
      )}

      {/* 3. Geofence Status Card */}
      <div className="card-institutional !p-4 sm:!p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`p-2.5 rounded-xl shrink-0 border ${
              geofenceStatus?.isInside
                ? "bg-surface-tint text-primary border-primary"
                : "bg-amber-50 text-amber-800 border-amber-400"
            }`}
          >
            <MapPin className="w-5 h-5" />
          </div>
          <div className="space-y-1 text-xs sm:text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-black text-primary">
                {isEn ? "Campus Geofence Verification" : "মাদরাসা ক্যাম্পাস জিওফেন্স যাচাই"}
              </h2>
              {isLocating ? (
                <span className="px-2 py-0.5 rounded-full bg-surface-tint text-primary text-[11px] font-bold">
                  {isEn ? "Locating..." : "অবস্থান খোঁজা হচ্ছে..."}
                </span>
              ) : geofenceStatus?.isInside ? (
                <span className="px-2.5 py-0.5 rounded-full bg-primary text-white text-[11px] font-bold">
                  ■ {isEn ? "Inside Campus" : "ক্যাম্পাসের ভেতরে আছেন"}
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-400 text-[11px] font-bold">
                  ✖ {isEn ? "Outside Campus / Waiting GPS" : "ক্যাম্পাসের বাইরে / GPS অপেক্ষমান"}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600">
              {madrasaLoc.NAME} •{" "}
              {isEn ? "Allowed Radius:" : "অনুমোদিত পরিধি:"}{" "}
              <strong>
                {toBengaliNumber(madrasaLoc.RADIUS_METERS || 200)}{" "}
                {isEn ? "m" : "মিটার"}
              </strong>
              {geofenceStatus?.isValidCoords && (
                <>
                  {" "}
                  • {isEn ? "Your Distance:" : "আপনার দূরত্ব:"}{" "}
                  <strong className="font-ubuntu">
                    {geofenceStatus.distance} m
                  </strong>
                </>
              )}
            </p>
            {locationError && (
              <p className="text-xs font-bold text-rose-700 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                {locationError}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => requestLocation()}
          disabled={isLocating}
          className="btn-secondary !py-2 !px-3.5 text-xs shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${isLocating ? "animate-spin" : ""}`} />
          <span>{isEn ? "Refresh GPS" : "অবস্থান রিফ্রেশ"}</span>
        </button>
      </div>

      {/* 4. Check-In & Check-Out Controls */}
      {loadingToday && !todayPayload ? (
        <div className="card-institutional py-14 text-center text-sm text-primary flex flex-col items-center gap-2">
          <RefreshCw className="w-6 h-6 animate-spin text-accent" />
          <span>{isEn ? "Loading attendance status..." : "আজকের হাজিরা তথ্য লোড হচ্ছে..."}</span>
        </div>
      ) : isMultiShift && shiftRules ? (
        /* Multi-Shift (Residential & Hifz — 3 Terms, Term 2 disabled on Friday) */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-black text-primary flex items-center gap-2">
              <Layers className="w-5 h-5 text-accent" />
              <span>
                {category === "hifz"
                  ? isEn
                    ? "Hifz Department 3-Term Attendance"
                    : "হিফজ বিভাগীয় দৈনিক শিফট হাজিরা"
                  : isEn
                    ? "Residential Teacher 3-Term Attendance"
                    : "আবাসিক শিক্ষক দৈনিক শিফট হাজিরা"}
              </span>
            </h2>
            {isFriday && (
              <span className="badge-accent">
                {isEn ? "Friday: 2 Terms Active" : "শুক্রবার: ২টি শিফট চালু (২য় শিফট OFF)"}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {["shift1", "shift2", "shift3"].map((shiftKey) => {
              const rule = shiftRules[shiftKey];
              const isDisabledToday = disabledShifts.includes(shiftKey);
              const shiftData = todayAttendance?.shifts?.[shiftKey] || null;
              const hasIn = Boolean(shiftData?.checkInTime);
              const hasOut = Boolean(shiftData?.checkOutTime);
              const isActiveNow = !isDisabledToday && activeShiftId === shiftKey;

              let shiftBadgeStatus = "ABSENT";
              if (isDisabledToday) shiftBadgeStatus = "OFF";
              else if (hasIn)
                shiftBadgeStatus =
                  shiftData.checkInStatus === "Late" ? "LATE" : "PRESENT";
              else if (isOffDay) shiftBadgeStatus = "OFF_DAY";
              else if (todayAttendance?.isLeave || todayAttendance?.status === "LEAVE")
                shiftBadgeStatus = "LEAVE";

              return (
                <div
                  key={shiftKey}
                  className={`card-institutional !p-5 flex flex-col justify-between gap-4 ${
                    isDisabledToday
                      ? "!bg-slate-100 !border-dashed !border-slate-400 opacity-85"
                      : isActiveNow
                        ? "ring-2 ring-accent"
                        : ""
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2 border-b border-border-soft/50 pb-2.5">
                      <div>
                        <p className="font-black text-primary text-sm">
                          {rule?.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {rule?.nameEnglish}
                        </p>
                      </div>
                      {isDisabledToday ? (
                        <AttendanceStatusBadge status="OFF" language={language} compact />
                      ) : hasIn ? (
                        <AttendanceStatusBadge
                          status={shiftBadgeStatus}
                          language={language}
                          compact
                        />
                      ) : isActiveNow ? (
                        <span className="px-2 py-0.5 rounded-md bg-accent text-white text-[10px] font-bold">
                          {isEn ? "Active" : "চলমান"}
                        </span>
                      ) : null}
                    </div>

                    {isDisabledToday ? (
                      <div className="p-3 rounded-xl bg-white border border-dashed border-slate-400 text-xs font-bold text-slate-700">
                        {isEn
                          ? "Term 2 is inactive on Fridays. Only Morning & Evening shifts are required today."
                          : "শুক্রবারে ২য় শিফট স্বয়ংক্রিয়ভাবে বন্ধ (OFF) থাকে। আজ এই শিফটে হাজিরা দিতে হবে না এবং অনুপস্থিত গণ্য হবে না।"}
                      </div>
                    ) : (
                      <div className="space-y-2 text-xs">
                        <div className="p-2.5 rounded-lg bg-surface-tint/60 border border-border-soft/60 space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-600">
                              {isEn ? "In Window:" : "প্রবেশ সময়:"}
                            </span>
                            <span className="font-bold text-primary">
                              {rule?.checkInWindowLabel}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-600">
                              {isEn ? "Out Window:" : "প্রস্থান সময়:"}
                            </span>
                            <span className="font-bold text-primary">
                              {rule?.checkOutWindowLabel}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1 pt-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">
                              {isEn ? "Recorded In:" : "প্রবেশ রেকর্ড:"}
                            </span>
                            <span className="font-ubuntu font-bold text-slate-900">
                              {hasIn ? formatDhakaTimeOnly(shiftData.checkInTime) : "—"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">
                              {isEn ? "Recorded Out:" : "প্রস্থান রেকর্ড:"}
                            </span>
                            <span className="font-ubuntu font-bold text-slate-900">
                              {hasOut ? formatDhakaTimeOnly(shiftData.checkOutTime) : "—"}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Shift Action Buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border-soft/40">
                    <button
                      type="button"
                      disabled={
                        isDisabledToday ||
                        hasIn ||
                        isLocked ||
                        submittingAction === `${shiftKey}-check-in`
                      }
                      onClick={() =>
                        submitAttendanceAction({ mode: "check-in", shiftId: shiftKey })
                      }
                      className="btn-navy !py-2 !px-2 text-xs disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      {submittingAction === `${shiftKey}-check-in` ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : hasIn ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <LogIn className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isDisabledToday
                          ? "OFF"
                          : hasIn
                            ? isEn
                              ? "Done"
                              : "সম্পন্ন"
                            : isEn
                              ? "Check In"
                              : "প্রবেশ"}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={
                        isDisabledToday ||
                        !hasIn ||
                        hasOut ||
                        submittingAction === `${shiftKey}-check-out`
                      }
                      onClick={() =>
                        submitAttendanceAction({ mode: "check-out", shiftId: shiftKey })
                      }
                      className="btn-secondary !py-2 !px-2 text-xs disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      {submittingAction === `${shiftKey}-check-out` ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : hasOut ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <LogOut className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isDisabledToday
                          ? "OFF"
                          : hasOut
                            ? isEn
                              ? "Done"
                              : "সম্পন্ন"
                            : isEn
                              ? "Check Out"
                              : "প্রস্থান"}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Non-Residential (Single Shift: Sat 09:00 AM cutoff, Sun-Thu 08:40 AM cutoff) */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Check-In Card */}
          <div className="card-institutional !p-5 sm:!p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-black text-primary">
                    {isEn ? "Morning Check-In" : "প্রবেশ হাজিরা (Check-In)"}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {isSaturday
                      ? isEn
                        ? "Saturday rule: Check-in up to 09:00 AM is On Time; after 09:00 AM is Late."
                        : "শনিবারের নিয়ম: সকাল ০৯:০০ টা পর্যন্ত প্রবেশ 'সময়মতো', এর পরে 'বিলম্বিত (Late)'।"
                      : isEn
                        ? "Sun–Thu rule: Check-in up to 08:40 AM is On Time; after 08:40 AM is Late."
                        : "রবি–বৃহঃ নিয়ম: সকাল ০৮:৪০ পর্যন্ত প্রবেশ 'সময়মতো', এর পরে 'বিলম্বিত (Late)'।"}
                  </p>
                </div>
                {todayAttendance?.checkInTime ? (
                  <AttendanceStatusBadge
                    status={
                      todayAttendance.checkInStatus === "Late" ? "LATE" : "PRESENT"
                    }
                    language={language}
                    compact
                  />
                ) : todayAttendance?.isLeave || todayAttendance?.status === "LEAVE" ? (
                  <AttendanceStatusBadge status="LEAVE" language={language} compact />
                ) : isOffDay ? (
                  <AttendanceStatusBadge status="OFF_DAY" language={language} compact />
                ) : null}
              </div>

              <div className="p-3.5 rounded-xl bg-surface-tint/60 border border-border-soft space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    {isEn ? "Today's Deadline:" : "আজকের শেষ সময়:"}
                  </span>
                  <span className="font-black text-primary">
                    {isEn ? effectiveCutoff.labelEn : effectiveCutoff.labelBn}
                    {isSaturday ? (isEn ? " (Saturday)" : " (শনিবার)") : ""}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    {isEn ? "Recorded Time:" : "রেকর্ডকৃত সময়:"}
                  </span>
                  <span className="font-ubuntu font-bold text-slate-900">
                    {todayAttendance?.checkInTime
                      ? formatDhakaTimeOnly(todayAttendance.checkInTime)
                      : "—"}
                  </span>
                </div>
                {todayAttendance?.checkInComment && (
                  <p className="pt-1 border-t border-border-soft/50 text-amber-900">
                    <strong>{isEn ? "Late Reason:" : "দেরির কারণ:"}</strong>{" "}
                    {todayAttendance.checkInComment}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={
                Boolean(todayAttendance?.checkInTime) ||
                isLocked ||
                submittingAction === "single-check-in"
              }
              onClick={() => submitAttendanceAction({ mode: "check-in" })}
              className="btn-navy w-full !py-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submittingAction === "single-check-in" ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : todayAttendance?.checkInTime ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : isLocked ? (
                <Lock className="w-4 h-4" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              <span>
                {todayAttendance?.checkInTime
                  ? isEn
                    ? "Today's Check-In Completed"
                    : "আজকের প্রবেশ হাজিরা সম্পন্ন হয়েছে"
                  : isLocked
                    ? isEn
                      ? "Locked — Resolve Previous Absence"
                      : "লক আছে — পূর্ববর্তী অনুপস্থিতি নিষ্পত্তি করুন"
                    : isEn
                      ? "Confirm Check-In"
                      : "প্রবেশ হাজিরা নিশ্চিত করুন (Check In)"}
              </span>
            </button>
          </div>

          {/* Check-Out Card */}
          <div className="card-institutional !p-5 sm:!p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-black text-primary">
                    {isEn ? "Departure Check-Out" : "প্রস্থান হাজিরা (Check-Out)"}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {isEn
                      ? "Check-out at or after 12:30 PM is On Time; before 12:30 PM requires an early exit reason."
                      : "দুপুর ১২:৩০ বা তার পরে প্রস্থান 'সময়মতো'; ১২:৩০ এর পূর্বে প্রস্থান করলে কারণ উল্লেখ বাধ্যতামূলক।"}
                  </p>
                </div>
                {todayAttendance?.checkOutTime && (
                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                      todayAttendance.checkOutStatus === "Early"
                        ? "bg-amber-50 text-amber-900 border-amber-500"
                        : "bg-surface-tint text-primary border-primary"
                    }`}
                  >
                    {todayAttendance.checkOutStatus === "Early"
                      ? isEn
                        ? "▲ Early"
                        : "▲ আর্লি প্রস্থান"
                      : isEn
                        ? "■ On Time"
                        : "■ সময়মতো"}
                  </span>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-surface-tint/60 border border-border-soft space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    {isEn ? "Scheduled Departure:" : "নির্ধারিত প্রস্থান:"}
                  </span>
                  <span className="font-black text-primary">
                    {isEn ? "12:30 PM or Later" : "দুপুর ১২:৩০ টা বা পরে"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    {isEn ? "Recorded Departure:" : "রেকর্ডকৃত প্রস্থান:"}
                  </span>
                  <span className="font-ubuntu font-bold text-slate-900">
                    {todayAttendance?.checkOutTime
                      ? formatDhakaTimeOnly(todayAttendance.checkOutTime)
                      : "—"}
                  </span>
                </div>
                {todayAttendance?.checkOutComment && (
                  <p className="pt-1 border-t border-border-soft/50 text-amber-900">
                    <strong>{isEn ? "Early Reason:" : "আর্লি প্রস্থানের কারণ:"}</strong>{" "}
                    {todayAttendance.checkOutComment}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={
                !todayAttendance?.checkInTime ||
                Boolean(todayAttendance?.checkOutTime) ||
                submittingAction === "single-check-out"
              }
              onClick={() => submitAttendanceAction({ mode: "check-out" })}
              className="btn-primary w-full !py-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submittingAction === "single-check-out" ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : todayAttendance?.checkOutTime ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              <span>
                {todayAttendance?.checkOutTime
                  ? isEn
                    ? "Today's Check-Out Completed"
                    : "আজকের প্রস্থান হাজিরা সম্পন্ন হয়েছে"
                  : !todayAttendance?.checkInTime
                    ? isEn
                      ? "Complete Check-In First"
                      : "আগে প্রবেশ হাজিরা দিন"
                    : isEn
                      ? "Confirm Check-Out"
                      : "প্রস্থান হাজিরা নিশ্চিত করুন (Check Out)"}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* 5. Teacher Leave Application Portal Shortcut */}
      <div className="card-institutional !p-4 sm:!p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="text-sm sm:text-base font-black text-primary flex items-center gap-2">
            <FileText className="w-4 h-4 text-accent" />
            <span>
              {isEn ? "Leave Applications" : "ছুটির আবেদন (অগ্রিম ও অতীতের ছুটি)"}
            </span>
          </h2>
          <p className="text-xs text-slate-600">
            {isEn
              ? "Submit advance or past leave applications and print official A4 forms from the Leave Application portal."
              : "অগ্রিম ছুটি অথবা অতীতের ছুটি মঞ্জুরের আবেদন জমা দিতে ও A4 প্রিন্ট করতে ছুটির আবেদন পাতায় যান। এডমিন অনুমোদন করলে ছুটি স্বয়ংক্রিয়ভাবে হাজিরায় যুক্ত হবে।"}
          </p>
        </div>
        <Link
          href="/dashboard/teacher/leave-application"
          className="btn-primary !py-2 !px-4 text-xs shrink-0"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>{isEn ? "Open Leave Applications" : "ছুটির আবেদন পাতায় যান"}</span>
        </Link>
      </div>

      {/* 6. Status Key & Recent Attendance History */}
      <AttendanceStatusLegend language={language} />

      <div className="card-institutional !p-0 overflow-hidden">
        <div className="px-5 py-4 bg-surface-tint/70 border-b border-border-soft flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-primary flex items-center gap-2">
            <History className="w-4 h-4 text-accent" />
            <span>
              {isEn ? "Your Recent Attendance Log" : "আপনার সাম্প্রতিক হাজিরা ও ছুটির লগ"}
            </span>
          </h2>
          <button
            type="button"
            onClick={() => refreshAllData(effectiveEmail)}
            disabled={loadingHistory}
            className="btn-secondary !py-1.5 !px-3 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? "animate-spin" : ""}`} />
            <span>{isEn ? "Refresh" : "রিফ্রেশ"}</span>
          </button>
        </div>

        {historyList.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            {isEn
              ? "No attendance history found yet."
              : "এখনও কোনো হাজিরার রেকর্ড পাওয়া যায়নি।"}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-institutional">
              <thead>
                <tr>
                  <th>{isEn ? "Date" : "তারিখ"}</th>
                  <th>{isEn ? "Status" : "অবস্থা"}</th>
                  <th>{isEn ? "Check-In" : "প্রবেশ"}</th>
                  <th>{isEn ? "Check-Out" : "প্রস্থান"}</th>
                  <th>{isEn ? "Remarks / Application No." : "কারণ / আবেদন নং"}</th>
                </tr>
              </thead>
              <tbody>
                {historyList.map((row) => {
                  const rowKey = row._id || row.date;
                  const rowStatus = deriveHistoryStatus(row);
                  const hasShifts =
                    row.shifts && Object.keys(row.shifts).length > 0;
                  const isExp = expandedHistoryId === rowKey;

                  return (
                    <React.Fragment key={rowKey}>
                      <tr>
                        <td className="font-ubuntu font-bold text-primary whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-accent" />
                            <span>{row.date}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap">
                          <AttendanceStatusBadge
                            status={rowStatus}
                            language={language}
                            compact
                          />
                        </td>
                        <td className="font-ubuntu text-xs whitespace-nowrap">
                          {row.checkInTime
                            ? formatDhakaTimeOnly(row.checkInTime)
                            : "—"}
                        </td>
                        <td className="font-ubuntu text-xs whitespace-nowrap">
                          {row.checkOutTime
                            ? formatDhakaTimeOnly(row.checkOutTime)
                            : "—"}
                        </td>
                        <td className="text-xs text-slate-700">
                          <div className="flex flex-wrap items-center gap-2">
                            {row.leaveApplicationNo && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-tint border border-border-soft text-primary font-bold text-[11px]">
                                <FileText className="w-3 h-3" />
                                {row.leaveApplicationNo}
                              </span>
                            )}
                            {row.checkInComment && (
                              <span>
                                <strong className="text-primary">
                                  {isEn ? "Late:" : "দেরি:"}
                                </strong>{" "}
                                {row.checkInComment}
                              </span>
                            )}
                            {row.checkOutComment && (
                              <span>
                                <strong className="text-primary">
                                  {isEn ? "Early:" : "আর্লি:"}
                                </strong>{" "}
                                {row.checkOutComment}
                              </span>
                            )}
                            {hasShifts && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedHistoryId(isExp ? null : rowKey)
                                }
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-tint text-primary border border-border-soft font-bold text-[10px] cursor-pointer"
                              >
                                <span>{isEn ? "Shifts" : "শিফট"}</span>
                                <ChevronDown
                                  className={`w-3 h-3 transition-transform ${
                                    isExp ? "rotate-180" : ""
                                  }`}
                                />
                              </button>
                            )}
                            {!row.leaveApplicationNo &&
                              !row.checkInComment &&
                              !row.checkOutComment &&
                              !hasShifts && <span className="text-slate-400">—</span>}
                          </div>
                        </td>
                      </tr>

                      {isExp && hasShifts && (
                        <tr className="!bg-surface-tint/40">
                          <td colSpan={5} className="!p-3">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                              {["shift1", "shift2", "shift3"].map((sKey) => {
                                const sRec = row.shifts?.[sKey];
                                return (
                                  <div
                                    key={sKey}
                                    className="p-2.5 rounded-lg bg-white border border-border-soft space-y-1"
                                  >
                                    <p className="font-black text-primary">
                                      {sRec?.name ||
                                        (sKey === "shift1"
                                          ? "১ম শিফট"
                                          : sKey === "shift2"
                                            ? "২য় শিফট"
                                            : "৩য় শিফট")}
                                    </p>
                                    <p className="font-ubuntu">
                                      In:{" "}
                                      {sRec?.checkInTime
                                        ? formatDhakaTimeOnly(sRec.checkInTime)
                                        : "—"}{" "}
                                      | Out:{" "}
                                      {sRec?.checkOutTime
                                        ? formatDhakaTimeOnly(sRec.checkOutTime)
                                        : "—"}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 7. Late Check-In / Early Check-Out Reason Modal */}
      {commentModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl w-full max-w-md border-2 border-primary shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-primary text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                <h3 className="font-black text-base">
                  {commentModal.mode === "check-in"
                    ? isEn
                      ? "Late Arrival Reason Required"
                      : "দেরিতে উপস্থিতির কারণ উল্লেখ করুন"
                    : isEn
                      ? "Early Departure Reason Required"
                      : "সময়ের পূর্বে প্রস্থানের কারণ উল্লেখ করুন"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  setCommentModal({
                    open: false,
                    mode: "check-in",
                    shiftId: null,
                    promptMessage: "",
                  })
                }
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCommentModalSubmit} className="p-5 space-y-4">
              {commentModal.promptMessage && (
                <p className="text-xs font-bold text-primary bg-surface-tint border border-border-soft p-3 rounded-xl">
                  {commentModal.promptMessage}
                </p>
              )}

              <div>
                <label className="block text-xs font-bold text-primary mb-1">
                  {isEn ? "Reason / Remarks *" : "কারণ / মন্তব্য লিখুন *"}
                </label>
                <textarea
                  rows={3}
                  required
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={
                    isEn
                      ? "Enter your specific reason..."
                      : "সুনির্দিষ্ট কারণ লিখুন (এটি প্রশাসন প্যানেলে সংরক্ষিত হবে)..."
                  }
                  className="input-institutional text-sm resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCommentModal({
                      open: false,
                      mode: "check-in",
                      shiftId: null,
                      promptMessage: "",
                    })
                  }
                  className="btn-secondary !py-2 !px-4 text-xs"
                >
                  {isEn ? "Cancel" : "বাতিল"}
                </button>
                <button
                  type="submit"
                  disabled={Boolean(submittingAction)}
                  className="btn-navy !py-2 !px-4 text-xs"
                >
                  {submittingAction ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>{isEn ? "Submit & Confirm" : "জমা দিন ও নিশ্চিত করুন"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. Mandatory Blocking Previous-Day Absence Resolution Modal */}
      {isLocked && (
        <PreviousDayAbsenceModal
          key={absenceResolution.missingDates.join(",")}
          isOpen={true}
          missingDates={absenceResolution.missingDates}
          teacherEmail={effectiveEmail}
          language={language}
          onResolved={() => refreshAllData(effectiveEmail)}
        />
      )}
    </div>
  );
}
