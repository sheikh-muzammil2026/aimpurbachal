"use client";

import React from "react";
import Image from "next/image";
import siteConfig from "@/config/siteConfig";
import PrintSocialFooter from "@/components/shared/print/PrintSocialFooter";
import { VOUCHER_FONT_FAMILY } from "@/components/dashboard/finance/VoucherSharedParts";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const toBn = (val) =>
  String(val ?? "").replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)] || d);

export default function SalaryDeductionPrintLayout({
  rows = [],
  summary = {},
  monthLabel = "",
  year = "",
  evaluatedUpTo = "",
  typeFilterLabel = "সকল শিক্ষক",
}) {
  const logoSrc = siteConfig.assets?.logo || siteConfig.branding?.iconLogo;
  const institutionNameBn =
    siteConfig.name?.headerBn || siteConfig.name?.bn || siteConfig.name?.en;
  const addressBn = siteConfig.address?.bn || "";

  return (
    <div
      className="salary-deduction-a4-sheet voucher-print-root font-bornomala bg-white text-black mx-auto box-border"
      style={{
        width: "210mm",
        maxWidth: "210mm",
        minHeight: "297mm",
        padding: "10mm 12mm",
        fontFamily: VOUCHER_FONT_FAMILY,
        color: "#000000",
        backgroundColor: "#ffffff",
      }}
    >
      {/* Institutional Header (Monochrome Office Print) */}
      <header className="flex items-center justify-between gap-3 pb-2.5 border-b-2 border-black">
        <div className="rounded-lg border border-black px-1.5 py-1 bg-white flex items-center justify-center shrink-0">
          <Image
            src={logoSrc}
            alt="Logo"
            width={180}
            height={128}
            unoptimized
            className="h-10 w-auto object-contain"
            style={{ filter: "grayscale(100%)" }}
          />
        </div>

        <div className="flex-1 text-center min-w-0">
          <h1 className="text-lg font-bold text-black leading-tight">
            {institutionNameBn}
          </h1>
          <p className="text-[10px] text-[#333333] leading-tight mt-0.5">
            {addressBn}
          </p>
          <div className="inline-block mt-1.5 px-4 py-0.5 border border-black bg-[#f3f4f6] rounded-full text-xs font-bold text-black">
            শিক্ষক হাজিরা ভিত্তিক বেতন কর্তনযোগ্য দিনের প্রতিবেদন
          </div>
        </div>

        <div className="w-12 shrink-0" />
      </header>

      {/* Report Metadata */}
      <div className="mt-2.5 mb-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] border border-black px-3 py-1.5 bg-[#f3f4f6]">
        <div>
          <span className="text-[#333333]">হিসাবকাল: </span>
          <span className="font-bold text-black">
            {monthLabel} {toBn(year)}
          </span>
        </div>
        <div>
          <span className="text-[#333333]">বিভাগ/ধরন: </span>
          <span className="font-bold text-black">{typeFilterLabel}</span>
        </div>
        <div>
          <span className="text-[#333333]">মূল্যায়ন তারিখ পর্যন্ত: </span>
          <span className="font-bold text-black">{toBn(evaluatedUpTo)}</span>
        </div>
      </div>

      {/* Policy Legend (Days Only) */}
      <div className="mb-2.5 text-[9px] text-[#333333] border border-dashed border-black px-2.5 py-1 leading-snug">
        <strong className="text-black">কর্তন নীতিমালা (শুধুমাত্র দিন সংখ্যা):</strong>{" "}
        অনুমোদিত ছুটি ব্যতীত প্রতিটি অনুপস্থিত কর্মদিবস = ১ দিন কর্তন • প্রতি ৩ দিন বিলম্বে উপস্থিতি = ১ দিন কর্তন • আবাসিক শিক্ষকের ৩ বেলার মধ্যে ২ বা ততোধিক বেলা অনুপস্থিতি = ১ পূর্ণ দিন কর্তন।
      </div>

      {/* Main Deduction Days Table (ZERO currency / money columns) */}
      <table className="w-full border-collapse border border-black text-[10px] bg-white">
        <thead>
          <tr className="bg-[#f3f4f6] text-black font-bold">
            <th className="border border-black px-1.5 py-1.5 text-center w-8">
              ক্র.
            </th>
            <th className="border border-black px-2 py-1.5 text-left">
              শিক্ষকের নাম ও আইডি
            </th>
            <th className="border border-black px-1.5 py-1.5 text-center w-20">
              ধরন
            </th>
            <th className="border border-black px-1.5 py-1.5 text-center w-14">
              অফিস দিন
            </th>
            <th className="border border-black px-1.5 py-1.5 text-center w-14">
              অনুমোদিত ছুটি
            </th>
            <th className="border border-black px-1.5 py-1.5 text-center w-16">
              অননুমোদিত অনুপস্থিতি
            </th>
            <th className="border border-black px-1.5 py-1.5 text-center w-14">
              মোট বিলম্ব
            </th>
            <th className="border border-black px-1.5 py-1.5 text-center w-16">
              বিলম্ব কর্তন
            </th>
            <th className="border border-black px-1.5 py-1.5 text-center w-20">
              মোট কর্তন (দিন)
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={9}
                className="border border-black px-3 py-6 text-center text-[#555555]"
              >
                কোনো শিক্ষকের তথ্য পাওয়া যায়নি।
              </td>
            </tr>
          ) : (
            rows.map((r, idx) => (
              <tr key={r.mongoId || idx}>
                <td className="border border-black px-1.5 py-1 text-center">
                  {toBn(idx + 1)}
                </td>
                <td className="border border-black px-2 py-1">
                  <div className="font-bold text-black">{r.teacherName}</div>
                  <div className="text-[8.5px] text-[#333333] font-mono">
                    {r.teacherId} • {r.designation}
                  </div>
                </td>
                <td className="border border-black px-1.5 py-1 text-center font-semibold">
                  {r.categoryLabelBn}
                </td>
                <td className="border border-black px-1.5 py-1 text-center">
                  {toBn(r.totalOfficeDays)}
                </td>
                <td className="border border-black px-1.5 py-1 text-center">
                  {toBn(r.approvedLeaveDays)}
                </td>
                <td className="border border-black px-1.5 py-1 text-center font-bold">
                  {toBn(r.unapprovedAbsentDays)}
                </td>
                <td className="border border-black px-1.5 py-1 text-center">
                  {toBn(r.lateDays)}
                </td>
                <td className="border border-black px-1.5 py-1 text-center font-bold">
                  {toBn(r.lateDeductionDays)}
                </td>
                <td className="border border-black px-1.5 py-1 text-center font-bold bg-[#f3f4f6] text-[11px]">
                  {toBn(r.totalDeductionDays)} দিন
                </td>
              </tr>
            ))
          )}
        </tbody>
        {rows.length > 0 && (
          <tfoot>
            <tr className="bg-[#f3f4f6] font-bold text-black">
              <td
                colSpan={5}
                className="border border-black px-2 py-1.5 text-right"
              >
                সর্বমোট ({toBn(rows.length)} জন শিক্ষক):
              </td>
              <td className="border border-black px-1.5 py-1.5 text-center">
                {toBn(summary.totalUnapprovedAbsentDays ?? 0)} দিন
              </td>
              <td className="border border-black px-1.5 py-1.5 text-center">
                {toBn(summary.totalLateDays ?? 0)} দিন
              </td>
              <td className="border border-black px-1.5 py-1.5 text-center">
                {toBn(summary.totalLateDeductionDays ?? 0)} দিন
              </td>
              <td className="border border-black px-1.5 py-1.5 text-center text-[11px]">
                {toBn(summary.totalDeductionDays ?? 0)} দিন
              </td>
            </tr>
          </tfoot>
        )}
      </table>

      {/* Signature Blocks */}
      <div className="grid grid-cols-3 gap-8 pt-14 pb-4 text-center text-[10.5px] font-bold text-black">
        <div>
          <div className="border-t border-black pt-1">প্রস্তুতকারী / হিসাবরক্ষক</div>
          <p className="text-[8.5px] text-[#555555] font-normal">স্বাক্ষর ও তারিখ</p>
        </div>
        <div>
          <div className="border-t border-black pt-1">যাচাইকারী</div>
          <p className="text-[8.5px] text-[#555555] font-normal">প্রশাসনিক কর্মকর্তা</p>
        </div>
        <div>
          <div className="border-t border-black pt-1">অনুমোদনকারী</div>
          <p className="text-[8.5px] text-[#555555] font-normal">অধ্যক্ষ / প্রিন্সিপাল</p>
        </div>
      </div>

      <PrintSocialFooter
        monochrome
        className="pt-1.5 border-t border-black mt-2"
        innerClassName="flex flex-wrap justify-center items-center gap-x-2 gap-y-0.5 text-[8px] font-semibold text-black"
      />
    </div>
  );
}
