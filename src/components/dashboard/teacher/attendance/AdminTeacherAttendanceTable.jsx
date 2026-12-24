"use client";

import React, { useState } from "react";
import {
  Clock3,
  MapPin,
  ExternalLink,
  Layers,
  ChevronDown,
  FileText,
} from "lucide-react";
import {
  RESIDENTIAL_ATTENDANCE_RULES,
  HIFZ_ATTENDANCE_RULES,
  formatDhakaTimeOnly as formatTime,
  calculateWorkDuration,
  toBengaliNumber,
} from "@/lib/attendance-config";
import { AttendanceStatusBadge } from "@/components/dashboard/teacher/attendance/AttendanceStatusBadge";

function getRowComments(item, isEn) {
  const comments = [];
  const shiftLabels = isEn
    ? { shift1: "Shift 1", shift2: "Shift 2", shift3: "Shift 3" }
    : { shift1: "১ম শিফট", shift2: "২য় শিফট", shift3: "৩য় শিফট" };

  if (item.shifts && typeof item.shifts === "object") {
    const orderedKeys = [
      "shift1",
      "shift2",
      "shift3",
      ...Object.keys(item.shifts).filter(
        (k) => !["shift1", "shift2", "shift3"].includes(k)
      ),
    ];
    orderedKeys.forEach((sKey) => {
      const s = item.shifts[sKey];
      if (!s) return;
      const title = s.name || shiftLabels[sKey] || sKey;
      if (s.checkInComment) {
        comments.push({
          type: "late",
          label: `${title} (${isEn ? "Late" : "দেরি"})`,
          comment: s.checkInComment,
        });
      }
      if (s.checkOutComment) {
        comments.push({
          type: "early",
          label: `${title} (${isEn ? "Early" : "পূর্বে প্রস্থান"})`,
          comment: s.checkOutComment,
        });
      }
    });
  }

  if (comments.length === 0) {
    if (item.checkInComment) {
      comments.push({
        type: "late",
        label: isEn ? "Late" : "দেরির কারণ",
        comment: item.checkInComment,
      });
    }
    if (item.checkOutComment) {
      comments.push({
        type: "early",
        label: isEn ? "Early" : "পূর্বে প্রস্থান",
        comment: item.checkOutComment,
      });
    }
  }

  return comments;
}

export default function AdminTeacherAttendanceTable({
  attendanceList = [],
  language = "bn",
  isFriday = false,
}) {
  const [expandedKey, setExpandedKey] = useState(null);
  const isEn = language === "en";

  if (!attendanceList || attendanceList.length === 0) {
    return (
      <div className="py-16 text-center text-slate-500 text-sm">
        {isEn
          ? "No teacher attendance records found for this filter."
          : "নির্বাচিত তারিখ বা ফিল্টারে কোনো শিক্ষকের হাজিরার তথ্য পাওয়া যায়নি।"}
      </div>
    );
  }

  return (
    <>
      {/* Mobile & Tablet Cards (< lg) */}
      <div className="block lg:hidden divide-y divide-border-soft/40">
        {attendanceList.map((item) => {
          const teacherKey = item.teacherId || item.teacherEmail || item.mongoId;
          const isExpanded = expandedKey === teacherKey;
          const isMultiShift =
            item.category === "residential" ||
            item.category === "hifz" ||
            item.teacherType === "residential";
          const disabledShifts = Array.isArray(item.disabledShifts)
            ? item.disabledShifts
            : isFriday && isMultiShift
              ? ["shift2"]
              : [];
          const expectedShifts = isMultiShift ? 3 - disabledShifts.length : 1;
          const completedShifts = item.shifts
            ? Object.entries(item.shifts).filter(
                ([k, s]) => !disabledShifts.includes(k) && Boolean(s?.checkInTime)
              ).length
            : 0;
          const comments = getRowComments(item, isEn);

          const statusSub =
            item.attendanceStatus === "LEAVE" && item.leaveApplicationNo
              ? item.leaveApplicationNo
              : item.attendanceStatus === "OFF_DAY" && item.offDayTitle
                ? item.offDayTitle
                : "";

          return (
            <div key={teacherKey} className="p-4 space-y-3 hover:bg-surface-tint/30 transition-colors">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-primary text-white font-bold flex items-center justify-center shrink-0 text-xs overflow-hidden border border-border-soft">
                    {item.profileImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.profileImage}
                        alt={item.teacherName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (item.teacherName || "T").slice(0, 2)
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-black text-sm text-primary leading-snug truncate">
                      {item.teacherName}
                    </p>
                    <p className="text-[11px] font-ubuntu text-slate-500">
                      {item.teacherId}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-surface-tint text-primary border border-border-soft">
                        {item.designation}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300">
                        {item.category === "hifz"
                          ? isEn
                            ? "Hifz (3-Shift)"
                            : "হিফজ (৩ শিফট)"
                          : item.category === "residential"
                            ? isEn
                              ? "Residential (3-Shift)"
                              : "আবাসিক (৩ শিফট)"
                            : isEn
                              ? "Non-Residential"
                              : "অনাবাসিক"}
                      </span>
                    </div>
                  </div>
                </div>

                <AttendanceStatusBadge
                  status={item.attendanceStatus}
                  language={language}
                  compact
                  subText={statusSub}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 bg-surface-tint/50 p-3 rounded-xl border border-border-soft/70 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-primary/70 block">
                    {isEn ? "Check-In" : "প্রবেশ (আগমন)"}
                  </span>
                  {item.hasCheckedIn ? (
                    <span className="font-ubuntu font-bold text-slate-900 inline-flex items-center gap-1 mt-0.5">
                      <Clock3 className="w-3.5 h-3.5 text-accent" />
                      {formatTime(item.checkInTime)}
                    </span>
                  ) : (
                    <span className="text-slate-500 font-semibold">—</span>
                  )}
                </div>

                <div className="border-l border-border-soft/60 pl-2.5">
                  <span className="text-[10px] font-bold text-primary/70 block">
                    {isEn ? "Check-Out" : "প্রস্থান"}
                  </span>
                  {item.hasCheckedOut ? (
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="font-ubuntu font-bold text-slate-900">
                        {formatTime(item.checkOutTime)}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                          item.checkOutStatus === "Early"
                            ? "bg-amber-50 text-amber-900 border-amber-400"
                            : "bg-surface-tint text-primary border-border-soft"
                        }`}
                      >
                        {item.checkOutStatus === "Early"
                          ? isEn
                            ? "Early"
                            : "আর্লি"
                          : isEn
                            ? "On Time"
                            : "সময়মতো"}
                      </span>
                    </div>
                  ) : (
                    <span className="text-slate-500 font-semibold">—</span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-600">
                  <strong className="text-primary">
                    {isEn ? "Duration:" : "কর্মঘণ্টা:"}
                  </strong>{" "}
                  {calculateWorkDuration(item.checkInTime, item.checkOutTime) || "—"}
                </span>

                {isMultiShift && (
                  <button
                    type="button"
                    onClick={() => setExpandedKey(isExpanded ? null : teacherKey)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-surface-tint text-primary border border-border-soft hover:bg-accent hover:text-white transition-colors cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>
                      {isEn ? "Shifts" : "শিফট বিবরণ"} ({completedShifts}/{expectedShifts})
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                )}
              </div>

              {comments.length > 0 && (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                  {comments.map((c, idx) => (
                    <div key={idx} className="text-slate-700">
                      <strong className="text-primary">{c.label}:</strong> {c.comment}
                    </div>
                  ))}
                </div>
              )}

              {isExpanded && isMultiShift && (
                <ShiftBreakdownPanel
                  item={item}
                  disabledShifts={disabledShifts}
                  isEn={isEn}
                  onClose={() => setExpandedKey(null)}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop Table (>= lg) */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="table-institutional min-w-[1020px]">
          <thead>
            <tr>
              <th>{isEn ? "Teacher (Name & Podobi)" : "শিক্ষক (নাম, পদবি ও আইডি)"}</th>
              <th>{isEn ? "Type" : "ধরন"}</th>
              <th>{isEn ? "Status" : "অবস্থা (Status)"}</th>
              <th>{isEn ? "Check-In" : "প্রবেশ (আগমন)"}</th>
              <th>{isEn ? "Check-Out" : "প্রস্থান"}</th>
              <th>{isEn ? "Work Hours" : "কর্মঘণ্টা"}</th>
              <th>{isEn ? "Remarks / Reasons" : "কারণ / আবেদন নং"}</th>
              <th>{isEn ? "Location" : "অবস্থান"}</th>
            </tr>
          </thead>
          <tbody>
            {attendanceList.map((item) => {
              const teacherKey = item.teacherId || item.teacherEmail || item.mongoId;
              const isExpanded = expandedKey === teacherKey;
              const isMultiShift =
                item.category === "residential" ||
                item.category === "hifz" ||
                item.teacherType === "residential";
              const disabledShifts = Array.isArray(item.disabledShifts)
                ? item.disabledShifts
                : isFriday && isMultiShift
                  ? ["shift2"]
                  : [];
              const expectedShifts = isMultiShift ? 3 - disabledShifts.length : 1;
              const completedShifts = item.shifts
                ? Object.entries(item.shifts).filter(
                    ([k, s]) => !disabledShifts.includes(k) && Boolean(s?.checkInTime)
                  ).length
                : 0;
              const comments = getRowComments(item, isEn);

              return (
                <React.Fragment key={teacherKey}>
                  <tr>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-primary text-white font-bold flex items-center justify-center shrink-0 text-xs overflow-hidden border border-border-soft">
                          {item.profileImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.profileImage}
                              alt={item.teacherName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            (item.teacherName || "T").slice(0, 2)
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-black text-primary leading-snug">
                            {item.teacherName}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span className="text-[11px] font-bold text-slate-700 bg-surface-tint px-1.5 py-0.5 rounded border border-border-soft">
                              {item.designation}
                            </span>
                            <span className="text-[11px] font-ubuntu text-slate-500">
                              {item.teacherId}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                            isMultiShift
                              ? "bg-primary text-white border-primary"
                              : "bg-white text-primary border-border-soft"
                          }`}
                        >
                          {item.category === "hifz"
                            ? isEn
                              ? "Hifz (3-Shift)"
                              : "হিফজ (৩ শিফট)"
                            : item.category === "residential"
                              ? isEn
                                ? "Residential"
                                : "আবাসিক"
                              : isEn
                                ? "Non-Residential"
                                : "অনাবাসিক"}
                        </span>
                        {isMultiShift && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedKey(isExpanded ? null : teacherKey)
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-surface-tint text-primary border border-border-soft hover:bg-accent hover:text-white transition-colors cursor-pointer"
                          >
                            <Layers className="w-3 h-3" />
                            <span>
                              {isEn ? "Shifts" : "শিফট"} ({toBengaliNumber(completedShifts)}/
                              {toBengaliNumber(expectedShifts)})
                            </span>
                            <ChevronDown
                              className={`w-3 h-3 transition-transform ${
                                isExpanded ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="whitespace-nowrap">
                      <AttendanceStatusBadge
                        status={item.attendanceStatus}
                        language={language}
                      />
                    </td>

                    <td className="font-ubuntu text-xs whitespace-nowrap">
                      {item.hasCheckedIn ? (
                        <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                          <Clock3 className="w-3.5 h-3.5 text-accent" />
                          {formatTime(item.checkInTime)}
                        </span>
                      ) : (
                        <span className="text-slate-400">--:--</span>
                      )}
                    </td>

                    <td className="font-ubuntu text-xs whitespace-nowrap">
                      {item.hasCheckedOut ? (
                        <div className="flex flex-col gap-0.5">
                          <span className="font-bold text-slate-900">
                            {formatTime(item.checkOutTime)}
                          </span>
                          <span
                            className={`text-[10px] font-bold w-fit px-1.5 py-0.5 rounded border ${
                              item.checkOutStatus === "Early"
                                ? "bg-amber-50 text-amber-900 border-amber-400"
                                : "bg-surface-tint text-primary border-border-soft"
                            }`}
                          >
                            {item.checkOutStatus === "Early"
                              ? isEn
                                ? "▲ Early"
                                : "▲ আর্লি প্রস্থান"
                              : isEn
                                ? "■ On Time"
                                : "■ সময়মতো"}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">--:--</span>
                      )}
                    </td>

                    <td className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                      {calculateWorkDuration(item.checkInTime, item.checkOutTime) || "—"}
                    </td>

                    <td className="text-xs text-slate-700 max-w-xs">
                      <div className="space-y-1">
                        {item.attendanceStatus === "OFF_DAY" && item.offDayTitle && (
                          <div className="font-bold text-primary">
                            ◆ {item.offDayTitle}
                          </div>
                        )}
                        {item.leaveApplicationNo && (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-tint border border-border-soft text-primary font-bold text-[11px]">
                            <FileText className="w-3 h-3" />
                            <span>
                              {isEn ? "App No:" : "আবেদন নং:"} {item.leaveApplicationNo}
                            </span>
                          </div>
                        )}
                        {comments.map((c, idx) => (
                          <div key={idx} className="leading-snug break-words">
                            <strong className="text-primary">{c.label}:</strong>{" "}
                            {c.comment}
                          </div>
                        ))}
                        {!item.offDayTitle &&
                          !item.leaveApplicationNo &&
                          comments.length === 0 && (
                            <span className="text-slate-400">—</span>
                          )}
                      </div>
                    </td>

                    <td className="whitespace-nowrap text-xs">
                      {item.checkInLocation ? (
                        <a
                          href={`https://maps.google.com/?q=${item.checkInLocation.lat},${item.checkInLocation.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:text-accent hover:underline font-ubuntu font-semibold"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>
                            {item.checkInLocation.lat.toFixed(4)},{" "}
                            {item.checkInLocation.lng.toFixed(4)}
                          </span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>

                  {isExpanded && isMultiShift && (
                    <tr className="!bg-surface-tint/40">
                      <td colSpan={8} className="!p-4">
                        <ShiftBreakdownPanel
                          item={item}
                          disabledShifts={disabledShifts}
                          isEn={isEn}
                          onClose={() => setExpandedKey(null)}
                        />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function ShiftBreakdownPanel({ item, disabledShifts = [], isEn, onClose }) {
  const rulesSet =
    item.category === "hifz" ? HIFZ_ATTENDANCE_RULES : RESIDENTIAL_ATTENDANCE_RULES;

  return (
    <div className="space-y-3 bg-white border border-border-soft rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft/50 pb-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-primary" />
          <h4 className="text-xs sm:text-sm font-black text-primary">
            {item.teacherName} ({item.designation}) —{" "}
            {isEn ? "Daily Shift Breakdown" : "দৈনিক শিফট বিস্তারিত"}
          </h4>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-bold text-slate-500 hover:text-primary cursor-pointer"
        >
          {isEn ? "Close ✕" : "বন্ধ করুন ✕"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {["shift1", "shift2", "shift3"].map((shiftKey) => {
          const rule = rulesSet[shiftKey];
          const isDisabled = disabledShifts.includes(shiftKey);
          const sRec = item.shifts?.[shiftKey];
          const hasIn = Boolean(sRec?.checkInTime);
          const hasOut = Boolean(sRec?.checkOutTime);

          let shiftStatus = "ABSENT";
          if (isDisabled) shiftStatus = "OFF";
          else if (hasIn) shiftStatus = sRec.checkInStatus === "Late" ? "LATE" : "PRESENT";
          else if (item.attendanceStatus === "OFF_DAY") shiftStatus = "OFF_DAY";
          else if (item.attendanceStatus === "LEAVE") shiftStatus = "LEAVE";

          return (
            <div
              key={shiftKey}
              className={`p-3 rounded-xl border text-xs space-y-2 ${
                isDisabled
                  ? "bg-slate-100 border-dashed border-slate-400 opacity-85"
                  : "bg-surface-tint/25 border-border-soft"
              }`}
            >
              <div className="flex items-center justify-between border-b border-border-soft/40 pb-1.5">
                <div>
                  <p className="font-black text-primary">{rule?.name}</p>
                  <p className="text-[10px] text-slate-500">{rule?.nameEnglish}</p>
                </div>
                <AttendanceStatusBadge
                  status={shiftStatus}
                  language={isEn ? "en" : "bn"}
                  compact
                />
              </div>

              {isDisabled ? (
                <p className="text-[11px] font-bold text-slate-600 py-2">
                  {isEn
                    ? "Disabled on Fridays (2-Term Friday Rule: Morning & Evening only)."
                    : "শুক্রবারে ২য় শিফট স্বয়ংক্রিয়ভাবে বন্ধ (OFF) থাকে — অনুপস্থিত গণ্য হবে না।"}
                </p>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">
                      {isEn ? "Check-In:" : "প্রবেশ:"}
                    </span>
                    <span className="font-ubuntu font-bold text-slate-900">
                      {hasIn ? formatTime(sRec.checkInTime) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">
                      {isEn ? "Check-Out:" : "প্রস্থান:"}
                    </span>
                    <span className="font-ubuntu font-bold text-slate-900">
                      {hasOut ? formatTime(sRec.checkOutTime) : "—"}
                    </span>
                  </div>
                  {sRec?.checkInComment && (
                    <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-300 rounded px-2 py-1">
                      <strong>{isEn ? "Late Reason:" : "দেরির কারণ:"}</strong>{" "}
                      {sRec.checkInComment}
                    </p>
                  )}
                  {sRec?.checkOutComment && (
                    <p className="text-[11px] text-primary bg-surface-tint border border-border-soft rounded px-2 py-1">
                      <strong>{isEn ? "Early Reason:" : "আর্লি কারণ:"}</strong>{" "}
                      {sRec.checkOutComment}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
