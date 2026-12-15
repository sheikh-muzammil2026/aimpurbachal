"use client";

import React from "react";
import siteConfig from "@/config/siteConfig";
import PrintSocialFooter from "@/components/shared/print/PrintSocialFooter";
import {
  usePreloadedLogoDataUrl,
  VoucherHeader,
  VOUCHER_FONT_FAMILY,
} from "@/components/dashboard/finance/VoucherSharedParts";
import {
  LATE_FEE_LABEL,
  amountToBanglaWords,
  formatBanglaNumber,
  sanitizeFeeHeadLabel,
} from "@/lib/financeLateFee";

export default function DueVoucherHtmlLayout({ voucher }) {
  const logoSrc = siteConfig.assets?.logo || "/aimlogo1.png";
  const resolvedLogoSrc = usePreloadedLogoDataUrl(logoSrc);

  if (!voucher || !voucher.student) return null;

  const {
    student,
    voucherNo = "",
    issueDate = "",
    lastPaymentDate = "",
    items = [],
    lateFee = 0,
    subtotal = 0,
    grossAmount,
    discountAmount = 0,
    netAmount,
    grandTotal = 0,
    guardianNote = "",
  } = voucher;

  const parsedLateFee = Number(lateFee) || 0;
  const parsedSubtotal = Number(subtotal) || 0;
  const parsedGrossTotal =
    grossAmount !== undefined
      ? Number(grossAmount) || 0
      : parsedSubtotal + parsedLateFee;
  const parsedDiscount = Math.min(
    parsedGrossTotal,
    Math.max(0, Number(discountAmount) || 0),
  );
  const parsedNetTotal =
    netAmount !== undefined
      ? Math.max(0, Number(netAmount) || 0)
      : Math.max(
          0,
          parsedDiscount > 0
            ? parsedGrossTotal - parsedDiscount
            : Number(grandTotal) || parsedGrossTotal,
        );

  return (
    <div
      lang="bn"
      style={{ fontFamily: VOUCHER_FONT_FAMILY }}
      className="due-voucher-a5-sheet voucher-print-root font-bornomala relative bg-white box-border flex flex-col justify-between w-[148mm] max-w-full min-h-[209mm] mx-auto p-[6mm] text-slate-900"
    >
      {/* Institutional Gold Double-Border Frame */}
      <div className="w-full flex-1 border-[4px] border-double border-gold-accent p-3.5 flex flex-col justify-between box-border relative bg-white overflow-hidden">
        {/* Background Watermark */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 opacity-[0.06]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvedLogoSrc}
            alt="Watermark Logo"
            width={220}
            height={220}
            loading="eager"
            decoding="sync"
            className="w-[220px] h-[220px] object-contain"
          />
        </div>

        <div className="relative z-10 flex flex-col justify-between flex-1">
          <div>
            {/* Institutional Header */}
            <VoucherHeader showRightLogo showContactRow />

            {/* Voucher Title & Slip Badge */}
            <div className="flex items-center justify-between my-2.5 px-0.5">
              <div className="inline-block bg-primary text-white px-3.5 py-1 rounded-full border border-border-soft shadow-xs">
                <span className="text-[11px] font-black tracking-wide">
                  বকেয়া পরিশোধের নোটিশ / ভাউচার
                </span>
              </div>
              <span className="text-[9.5px] font-bold bg-amber-50 text-amber-900 border border-amber-300 px-2.5 py-0.5 rounded-md">
                অভিভাবক কপি
              </span>
            </div>

            {/* Student & Date Metadata */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10.5px] bg-slate-50/90 p-2.5 rounded-lg border border-slate-200 mb-3">
              <div className="flex items-center gap-1">
                <span className="font-bold text-slate-500">ভাউচার নং:</span>
                <span className="font-mono font-black text-primary">
                  {voucherNo || "DUE-SLIP"}
                </span>
              </div>
              <div className="flex items-center justify-end gap-1 text-right">
                <span className="font-bold text-slate-500">ইস্যু তারিখ:</span>
                <span className="font-bold text-slate-800">
                  {formatBanglaNumber(issueDate)}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <span className="font-bold text-slate-500">শিক্ষার্থীর নাম:</span>
                <span className="font-black text-slate-900 truncate">
                  {student.name}
                </span>
              </div>
              <div className="flex items-center justify-end gap-1 text-right">
                <span className="font-bold text-slate-500">আইডি / রোল:</span>
                <span className="font-mono font-bold text-slate-800">
                  {student.studentId}
                  {student.roll ? ` (রোল: ${formatBanglaNumber(student.roll)})` : ""}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <span className="font-bold text-slate-500">শ্রেণি ও ধরণ:</span>
                <span className="font-bold text-slate-800">
                  {student.className} ({student.residentialType || "অনাবাসিক"})
                </span>
              </div>
              <div className="flex items-center justify-end gap-1 text-right">
                <span className="font-bold text-slate-500">অভিভাবক:</span>
                <span className="font-semibold text-slate-700 truncate">
                  {student.fatherName || "সম্মানিত অভিভাবক"}
                </span>
              </div>

              {student.fatherMobile && (
                <div className="flex items-center gap-1">
                  <span className="font-bold text-slate-500">মোবাইল:</span>
                  <span className="font-mono font-semibold text-slate-700">
                    {formatBanglaNumber(student.fatherMobile)}
                  </span>
                </div>
              )}
              {lastPaymentDate && (
                <div
                  className={`flex items-center gap-1 ${
                    student.fatherMobile ? "justify-end text-right" : "col-span-2"
                  }`}
                >
                  <span className="font-bold text-rose-700">
                    পরিশোধের শেষ তারিখ:
                  </span>
                  <span className="font-black text-rose-800 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                    {formatBanglaNumber(lastPaymentDate)}
                  </span>
                </div>
              )}
            </div>

            {/* Itemized Breakdown Table */}
            <table className="w-full text-[10.5px] text-left border border-collapse border-slate-300">
              <thead>
                <tr className="bg-surface-tint/80 text-primary font-black border-b border-slate-300">
                  <th className="p-1.5 border border-slate-300 text-center w-9">
                    ক্র.
                  </th>
                  <th className="p-1.5 border border-slate-300">
                    বকেয়া খাত ও বিবরণ
                  </th>
                  <th className="p-1.5 border border-slate-300 text-right w-28">
                    পরিমাণ (টাকা)
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-200">
                    <td className="p-1.5 border border-slate-300 text-center font-semibold">
                      {formatBanglaNumber(idx + 1)}
                    </td>
                    <td className="p-1.5 border border-slate-300">
                      <div className="font-bold text-slate-800">
                        {sanitizeFeeHeadLabel(item.label)}
                      </div>
                      {item.detail && (
                        <div className="text-[9px] text-slate-500">
                          {sanitizeFeeHeadLabel(item.detail)}
                        </div>
                      )}
                    </td>
                    <td className="p-1.5 border border-slate-300 text-right font-bold text-slate-900 whitespace-nowrap">
                      ৳{" "}
                      {formatBanglaNumber(
                        Number(item.amount || 0).toLocaleString("bn-BD"),
                      )}
                    </td>
                  </tr>
                ))}

                {parsedLateFee > 0 && (
                  <>
                    <tr className="bg-slate-50/70 font-semibold text-slate-600">
                      <td
                        colSpan={2}
                        className="p-1.5 border border-slate-300 text-right"
                      >
                        উপমোট বকেয়া:
                      </td>
                      <td className="p-1.5 border border-slate-300 text-right whitespace-nowrap">
                        ৳{" "}
                        {formatBanglaNumber(
                          parsedSubtotal.toLocaleString("bn-BD"),
                        )}
                      </td>
                    </tr>
                    <tr className="bg-amber-50/70 text-amber-950 font-bold">
                      <td
                        colSpan={2}
                        className="p-1.5 border border-slate-300 text-right"
                      >
                        {LATE_FEE_LABEL}:
                      </td>
                      <td className="p-1.5 border border-slate-300 text-right whitespace-nowrap">
                        + ৳{" "}
                        {formatBanglaNumber(
                          parsedLateFee.toLocaleString("bn-BD"),
                        )}
                      </td>
                    </tr>
                  </>
                )}

                {parsedDiscount > 0 && (
                  <>
                    <tr className="bg-slate-50/90 font-bold text-slate-700">
                      <td
                        colSpan={2}
                        className="p-1.5 border border-slate-300 text-right"
                      >
                        মোট বকেয়া:
                      </td>
                      <td className="p-1.5 border border-slate-300 text-right whitespace-nowrap">
                        ৳{" "}
                        {formatBanglaNumber(
                          parsedGrossTotal.toLocaleString("bn-BD"),
                        )}
                      </td>
                    </tr>
                    <tr className="bg-emerald-50/70 text-emerald-900 font-bold">
                      <td
                        colSpan={2}
                        className="p-1.5 border border-slate-300 text-right"
                      >
                        ডিসকাউন্ট / ছাড়:
                      </td>
                      <td className="p-1.5 border border-slate-300 text-right whitespace-nowrap">
                        - ৳{" "}
                        {formatBanglaNumber(
                          parsedDiscount.toLocaleString("bn-BD"),
                        )}
                      </td>
                    </tr>
                  </>
                )}

                <tr className="bg-surface-tint font-black text-primary">
                  <td
                    colSpan={2}
                    className="p-2 border border-slate-300 text-right text-[11px]"
                  >
                    সর্বমোট বকেয়া (প্রদেয় টাকা):
                  </td>
                  <td className="p-2 border border-slate-300 text-right text-[12px] whitespace-nowrap">
                    ৳{" "}
                    {formatBanglaNumber(
                      parsedNetTotal.toLocaleString("bn-BD"),
                    )}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Amount in Bangla Words */}
            <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[10px]">
              <span className="font-bold text-slate-500">কথায়: </span>
              <span className="font-black text-slate-800">
                {amountToBanglaWords(parsedNetTotal)}
              </span>
            </div>

            {/* Polite Guardian Instruction Box */}
            <div className="mt-2.5 p-2.5 rounded-lg bg-amber-50/60 border border-amber-200/80 text-[9.5px] leading-relaxed text-slate-700">
              <p className="font-black text-amber-950 mb-0.5">
                সম্মানিত অভিভাবকের প্রতি বিনীত অনুরোধ:
              </p>
              <p>
                {sanitizeFeeHeadLabel(guardianNote) ||
                  "আপনার সন্তানের শিক্ষা কার্যক্রম নির্বিঘ্ন রাখতে নির্ধারিত তারিখের মধ্যে উল্লিখিত বকেয়া ফি মাদরাসার হিসাব শাখায় পরিশোধ করার জন্য বিনীত অনুরোধ করা যাচ্ছে। ইতিমধ্যে পরিশোধ করে থাকলে এই নোটিশটি উপেক্ষা করুন।"}
              </p>
            </div>
          </div>

          {/* Signatures & Footer */}
          <div className="pt-8">
            <div className="flex items-end justify-between gap-4 text-center text-[9.5px] font-bold text-slate-700 px-2">
              <div className="w-32 border-t border-slate-400 pt-1">
                <p>{siteConfig.roles?.accountant || "হিসাবরক্ষক"}</p>
                <span className="text-[7.5px] text-slate-400 font-normal block">
                  স্বাক্ষর ও তারিখ
                </span>
              </div>
              <div className="w-32 border-t border-slate-400 pt-1">
                <p>{siteConfig.roles?.principal || "প্রিন্সিপাল"}</p>
                <span className="text-[7.5px] text-slate-400 font-normal block">
                  {siteConfig.name.short}
                </span>
              </div>
            </div>

            <PrintSocialFooter className="pt-1.5 border-t border-slate-300 mt-3" />
          </div>
        </div>
      </div>
    </div>
  );
}
