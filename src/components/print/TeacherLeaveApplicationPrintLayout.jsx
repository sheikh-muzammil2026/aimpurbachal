"use client";

import React, { useRef } from "react";
import siteConfig from "@/config/siteConfig";
import {
  VOUCHER_FONT_FAMILY,
  buildVoucherPageStyle,
  useReliablePrint,
} from "@/components/print/VoucherSharedParts";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const BN_WEEKDAYS = [
  "রবিবার",
  "সোমবার",
  "মঙ্গলবার",
  "বুধবার",
  "বৃহস্পতিবার",
  "শুক্রবার",
  "শনিবার",
];

export const DEFAULT_YEARLY_CASUAL_LEAVE_DAYS =
  Number(siteConfig.academics?.yearlyCasualLeaveDays) || 5;

export const DEFAULT_LEAVE_SUBJECTS = {
  advance: "অগ্রিম ছুটির জন্য আবেদন।",
  past: "অতিবাহিত/অনুপস্থিত ছুটির অনুমোদনের জন্য আবেদন।",
};

/**
 * Converts English digits (0-9) into Bengali digits (০-৯).
 */
export function toBengaliDigits(val) {
  return String(val ?? "").replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)] || d);
}

/**
 * Formats an integer as 2-digit Bengali numerals (e.g., 5 -> "০৫", 12 -> "১২").
 */
export function toPaddedBengaliDays(num) {
  const safe = Math.max(0, Math.floor(Number(num) || 0));
  return toBengaliDigits(String(safe).padStart(2, "0"));
}

/**
 * Parses an ISO date string ("YYYY-MM-DD") into a UTC Date safely (avoids local TZ shift).
 */
function parseIsoDateSafe(dateVal) {
  if (!dateVal) return null;
  if (dateVal instanceof Date && !Number.isNaN(dateVal.getTime())) {
    return dateVal;
  }
  const str = String(dateVal).trim();
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const [, y, m, d] = match;
    return new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  }
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Formats an ISO date ("YYYY-MM-DD") to Bengali "DD/MM/YYYY" (e.g., "১৯/১২/২০২৬").
 */
export function formatBengaliDate(dateVal) {
  if (!dateVal) return "";
  const str = String(dateVal).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return toBengaliDigits(`${d}/${m}/${y}`);
  }
  return toBengaliDigits(str);
}

/**
 * Resolves Bengali weekday name ("শনিবার" .. "শুক্রবার") from an ISO date or Date.
 */
export function getBengaliWeekday(dateVal) {
  const dt = parseIsoDateSafe(dateVal);
  if (!dt) return "";
  return BN_WEEKDAYS[dt.getUTCDay()] || "";
}

/**
 * Computes the 6-column yearly casual leave summary.
 */
export function computeCasualLeaveSummary({
  yearlyLimit = DEFAULT_YEARLY_CASUAL_LEAVE_DAYS,
  usedDays = 0,
  approvedDays = null,
  isApproved = false,
  totalDays = 0,
} = {}) {
  const limit = Math.max(
    0,
    Number(yearlyLimit) || DEFAULT_YEARLY_CASUAL_LEAVE_DAYS,
  );
  const used = Math.max(0, Number(usedDays) || 0);

  const hasExplicitApproved =
    approvedDays !== null && approvedDays !== undefined && approvedDays !== "";
  const approvedNumeric = hasExplicitApproved
    ? Math.max(0, Number(approvedDays) || 0)
    : isApproved
      ? Math.max(0, Number(totalDays) || 0)
      : 0;

  const totalUsedWithCurrent = used + approvedNumeric;
  const remainingDays = Math.max(0, limit - totalUsedWithCurrent);
  const exceededDays = Math.max(0, totalUsedWithCurrent - limit);

  return {
    yearlyLimit: limit,
    usedDays: used,
    approvedDays: isApproved || hasExplicitApproved ? approvedNumeric : null,
    totalUsedWithCurrent,
    remainingDays,
    exceededDays,
  };
}

/**
 * Returns the exact A4 portrait black-and-white @page CSS for react-to-print.
 */
export function buildLeaveApplicationPageStyle(originOverride) {
  return buildVoucherPageStyle({
    size: "A4 portrait",
    margin: "0mm",
    origin: originOverride,
    extraCss: `
      html,
      body {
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
        background: #ffffff !important;
        color: #000000 !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
    `,
  });
}

/**
 * Exact Black & White A4 Print Layout for Teacher Leave Applications.
 * Supports:
 * - Version A ("advance"): অগ্রিম ছুটি (Advance / Upcoming Leave)
 * - Version B ("past" | "post_facto" | "absence_resolution"): অতীতের ছুটি মঞ্জুর (Past Leave Approval)
 *
 * Institution name and address read strictly from `siteConfig`.
 */
export default function TeacherLeaveApplicationPrintLayout({
  leaveType = "advance",
  applicationDate = "",
  subject = "",
  department = "",
  reason = "",
  fromDate = "",
  fromDay = "",
  toDate = "",
  toDay = "",
  totalDays = "",
  teacherName = "",
  teacherId = "",
  status = "pending",
  applicationNumber = "",
  application_no = "",
  leaveSummary = null,
  usedDays = 0,
  approvedDays = null,
  yearlyCasualLeaveDays = DEFAULT_YEARLY_CASUAL_LEAVE_DAYS,
}) {
  const normalizedType = String(leaveType || "advance").trim().toLowerCase();
  const isPastLeave =
    normalizedType === "past" ||
    normalizedType === "post_facto" ||
    normalizedType === "absence_resolution";

  const isApproved =
    String(status || "").trim().toLowerCase() === "approved";

  const institutionNameBn = siteConfig.name?.headerBn || "";
  const institutionAddressBn = siteConfig.address?.prospectusBn || "";

  const displayApplicationDate = formatBengaliDate(applicationDate);
  const displaySubject =
    String(subject || "").trim() ||
    (isPastLeave ? DEFAULT_LEAVE_SUBJECTS.past : DEFAULT_LEAVE_SUBJECTS.advance);

  const displayDepartment = String(department || "").trim();
  const displayReason = String(reason || "").trim();
  const displayFromDate = formatBengaliDate(fromDate);
  const displayFromDay = String(fromDay || "").trim() || getBengaliWeekday(fromDate);
  const displayToDate = formatBengaliDate(toDate);
  const displayToDay = String(toDay || "").trim() || getBengaliWeekday(toDate);
  const displayTotalDays =
    totalDays !== "" && totalDays !== null && totalDays !== undefined
      ? toBengaliDigits(totalDays)
      : "";

  const displayTeacherName = String(teacherName || "").trim();
  const displayTeacherId = toBengaliDigits(String(teacherId || "").trim());
  const displayApplicationNumber = toBengaliDigits(
    String(applicationNumber || application_no || "").trim(),
  );

  const computedSummary = computeCasualLeaveSummary({
    yearlyLimit:
      leaveSummary?.yearlyLimit ??
      leaveSummary?.totalCasualLeave ??
      yearlyCasualLeaveDays,
    usedDays: leaveSummary?.usedDays ?? usedDays,
    approvedDays:
      leaveSummary?.approvedDays !== undefined
        ? leaveSummary.approvedDays
        : approvedDays,
    isApproved,
    totalDays,
  });

  const summaryYearlyText = toPaddedBengaliDays(computedSummary.yearlyLimit);
  const summaryUsedText = toPaddedBengaliDays(computedSummary.usedDays);
  const summaryApprovedText =
    computedSummary.approvedDays === null
      ? "\u00A0\u00A0\u00A0\u00A0"
      : toPaddedBengaliDays(computedSummary.approvedDays);
  const summaryTotalText = toPaddedBengaliDays(
    leaveSummary?.totalUsedWithCurrent ?? computedSummary.totalUsedWithCurrent,
  );
  const summaryRemainingText = toPaddedBengaliDays(
    leaveSummary?.remainingDays ?? computedSummary.remainingDays,
  );
  const summaryExceededText = toPaddedBengaliDays(
    leaveSummary?.exceededDays ?? computedSummary.exceededDays,
  );

  return (
    <div
      dir="ltr"
      lang="bn"
      className="teacher-leave-a4-sheet voucher-print-root font-bornomala bg-white text-black mx-auto box-border flex flex-col justify-between"
      style={{
        width: "210mm",
        maxWidth: "210mm",
        minHeight: "297mm",
        padding: "22mm 20mm 18mm 20mm",
        fontFamily: VOUCHER_FONT_FAMILY,
        color: "#000000",
        backgroundColor: "#ffffff",
      }}
    >
      {/* Top & Main Application Letter Content */}
      <div className="space-y-6 text-[15px] leading-[1.9] text-black">
        {/* 1. Header Block (Left-Aligned) */}
        <header className="space-y-4 text-left">
          <p className="text-[15px] text-black">
            তারিখ: {displayApplicationDate || "\u00A0"}
          </p>

          <div className="leading-[1.75] text-black">
            <p>বরাবর,</p>
            <p>প্রিন্সিপাল,</p>
            <p className="font-bold">{institutionNameBn}</p>
            <p>{institutionAddressBn}</p>
          </div>

          <p className="pt-1 font-bold text-black">
            বিষয় : {displaySubject}
          </p>
        </header>

        {/* 2. Body Block (Version A: Advance Leave | Version B: Past Leave Approval) */}
        <section className="space-y-4 text-justify text-black">
          <p>জনাব,</p>

          {isPastLeave ? (
            <>
              <p className="indent-10">
                যথাবিহীত সম্মান প্রদর্শনপূর্বক নিবেদন এই যে, আমি আপনার মাদ্রাসার{" "}
                <span className="font-semibold">
                  {displayDepartment || "\u00A0\u00A0\u00A0\u00A0"}
                </span>{" "}
                বিভাগের একজন শিক্ষক। আমার{" "}
                <span className="font-semibold">
                  {displayReason || "\u00A0\u00A0\u00A0\u00A0"}
                </span>{" "}
                জন্য গত{" "}
                <span className="font-semibold">
                  {displayFromDate || "\u00A0\u00A0\u00A0\u00A0"}
                </span>{" "}
                ইং তারিখ রোজ{" "}
                <span className="font-semibold">
                  {displayFromDay || "\u00A0\u00A0\u00A0\u00A0"}
                </span>{" "}
                হইতে{" "}
                <span className="font-semibold">
                  {displayToDate || "\u00A0\u00A0\u00A0\u00A0"}
                </span>{" "}
                ইং তারিখ রোজ{" "}
                <span className="font-semibold">
                  {displayToDay || "\u00A0\u00A0\u00A0\u00A0"}
                </span>{" "}
                পর্যন্ত মাদ্রাসায় উপস্থিত থাকতে পারিনি।
              </p>

              <div className="pt-2 space-y-1">
                <p>অতএব,</p>
                <p className="indent-10">
                  মহোদয়ের নিকট বিনীত নিবেদন এই যে, উক্ত বিষয়টি বিবেচনা করে
                  আমাকে উপরোক্ত{" "}
                  <span className="font-semibold">
                    {displayTotalDays || "\u00A0\u00A0"}
                  </span>{" "}
                  দিনের ছুটি মঞ্জুর করতে আপনার একান্ত সুমর্জি কামনা করছি।
                </p>
              </div>
            </>
          ) : (
            <>
              <p className="indent-10">
                যথাবিহীত সম্মান প্রদর্শনপূর্বক নিবেদন এই যে, আমি আপনার মাদ্রাসার{" "}
                <span className="font-semibold">
                  {displayDepartment || "\u00A0\u00A0\u00A0\u00A0"}
                </span>{" "}
                বিভাগের একজন শিক্ষক। আমার{" "}
                <span className="font-semibold">
                  {displayReason || "\u00A0\u00A0\u00A0\u00A0"}
                </span>{" "}
                জন্য আগামী{" "}
                <span className="font-semibold">
                  {displayFromDate || "\u00A0\u00A0\u00A0\u00A0"}
                </span>{" "}
                ইং তারিখ রোজ{" "}
                <span className="font-semibold">
                  {displayFromDay || "\u00A0\u00A0\u00A0\u00A0"}
                </span>{" "}
                হইতে{" "}
                <span className="font-semibold">
                  {displayToDate || "\u00A0\u00A0\u00A0\u00A0"}
                </span>{" "}
                ইং তারিখ রোজ{" "}
                <span className="font-semibold">
                  {displayToDay || "\u00A0\u00A0\u00A0\u00A0"}
                </span>{" "}
                পর্যন্ত ছুটি প্রয়োজন।
              </p>

              <div className="pt-2 space-y-1">
                <p>অতএব,</p>
                <p className="indent-10">
                  মহোদয়ের নিকট বিনীত নিবেদন এই যে, উক্ত বিষয়টি বিবেচনা করে
                  আমাকে উপরোক্ত{" "}
                  <span className="font-semibold">
                    {displayTotalDays || "\u00A0\u00A0"}
                  </span>{" "}
                  দিনের ছুটি প্রদান করতে আপনার একান্ত সুমর্জি কামনা করছি।
                </p>
              </div>
            </>
          )}
        </section>

        {/* 3. Applicant Signature & ID Block */}
        <section className="pt-8 text-left text-black">
          <p>বিনীত</p>

          <div className="pt-10 pb-2">
            <p className="font-bold text-[15px] leading-snug">
              {displayTeacherName || "\u00A0"}
            </p>
          </div>

          <div className="space-y-0.5 text-[14.5px] leading-relaxed">
            <p>আইডি নং: {displayTeacherId || "\u00A0"}</p>
            {isApproved && displayApplicationNumber && (
              <p className="text-[13.5px]">
                আবেদন নং: {displayApplicationNumber}
              </p>
            )}
          </div>
        </section>
      </div>

      {/* 4. Bottom Summary Table (1-Row, 6 Bordered Columns — Plain Black & White) */}
      <footer className="mt-auto pt-10">
        <table className="w-full border-collapse border border-black text-black text-[11.5px] leading-snug">
          <tbody>
            <tr>
              <td className="border border-black px-1.5 py-2 text-center align-middle whitespace-nowrap">
                নৈমিত্তিক মোট ছুটি = {summaryYearlyText} দিন
              </td>
              <td className="border border-black px-1.5 py-2 text-center align-middle whitespace-nowrap">
                ভোগকৃত = {summaryUsedText} দিন
              </td>
              <td className="border border-black px-1.5 py-2 text-center align-middle whitespace-nowrap">
                অনুমোদিত = {summaryApprovedText} দিন
              </td>
              <td className="border border-black px-1.5 py-2 text-center align-middle whitespace-nowrap">
                মোট = {summaryTotalText} দিন
              </td>
              <td className="border border-black px-1.5 py-2 text-center align-middle whitespace-nowrap">
                অবশিষ্ট = {summaryRemainingText} দিন
              </td>
              <td className="border border-black px-1.5 py-2 text-center align-middle whitespace-nowrap">
                অতিরিক্ত = {summaryExceededText} দিন
              </td>
            </tr>
          </tbody>
        </table>
      </footer>
    </div>
  );
}

/**
 * Self-contained react-to-print trigger wrapper for TeacherLeaveApplicationPrintLayout.
 */
export function TeacherLeavePrintButton({
  applicationProps = {},
  label = "প্রিন্ট করুন",
  className = "",
  documentTitle,
  children,
}) {
  const printRef = useRef(null);

  const safeTitle =
    documentTitle ||
    `Leave-Application-${
      applicationProps.applicationNumber ||
      applicationProps.application_no ||
      applicationProps.teacherId ||
      applicationProps.fromDate ||
      "A4"
    }`;

  const handlePrint = useReliablePrint({
    contentRef: printRef,
    documentTitle: safeTitle,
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
    <>
      <button
        type="button"
        onClick={handlePrint}
        className={
          className ||
          "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 text-xs font-bold cursor-pointer transition-colors"
        }
      >
        {children || label}
      </button>

      <div className="hidden" aria-hidden="true">
        <div ref={printRef}>
          <TeacherLeaveApplicationPrintLayout {...applicationProps} />
        </div>
      </div>
    </>
  );
}
