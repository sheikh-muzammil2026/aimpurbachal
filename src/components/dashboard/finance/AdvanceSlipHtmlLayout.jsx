"use client";

import React from "react";
import Image from "next/image";
import PrintSocialFooter from "@/components/shared/print/PrintSocialFooter";
import { VOUCHER_FONT_FAMILY } from "@/components/dashboard/finance/VoucherSharedParts";
import siteConfig from "@/config/siteConfig";

const BN_NUMBERS_0_99 = [
  "শূন্য", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়",
  "দশ", "এগারো", "বারো", "তেরো", "চৌদ্দ", "পনেরো", "ষোলো", "সতেরো", "আঠারো", "উনিশ",
  "বিশ", "একুশ", "বাইশ", "তেইশ", "চব্বিশ", "পঁচিশ", "ছাব্বিশ", "সাতাশ", "আটাশ", "ঊনত্রিশ",
  "ত্রিশ", "একত্রিশ", "বত্রিশ", "তেত্রিশ", "চৌত্রিশ", "পঁয়ত্রিশ", "ছত্রিশ", "সাঁইত্রিশ", "আটত্রিশ", "ঊনচল্লিশ",
  "চল্লিশ", "একচল্লিশ", "বিয়াল্লিশ", "তেতাল্লিশ", "চুয়াল্লিশ", "পঁয়তাল্লিশ", "ছেচল্লিশ", "সাতচল্লিশ", "আটচল্লিশ", "ঊনপঞ্চাশ",
  "পঞ্চাশ", "একান্ন", "বায়ান্ন", "তিপ্পান্ন", "চুয়ান্ন", "পঞ্চান্ন", "ছাপ্পান্ন", "সাতান্ন", "আটান্ন", "ঊনষাট",
  "ষাট", "একষট্টি", "বাষট্টি", "তেষট্টি", "চৌষট্টি", "পঁয়ষট্টি", "ছেষট্টি", "সাতষট্টি", "আটষট্টি", "ঊনসত্তর",
  "সত্তর", "একাত্তর", "বাহাত্তর", "তিয়াত্তর", "চুয়াত্তর", "পঁচাত্তর", "ছিয়াত্তর", "সাতাত্তর", "আটাত্তর", "ঊনআশি",
  "আশি", "একাশি", "বিরাশি", "তিরাশি", "চুরাশি", "পঁচাশি", "ছিয়াশি", "সাতাশি", "আটাশি", "ঊননব্বই",
  "নব্বই", "একানব্বই", "বিরানব্বই", "তিরানব্বই", "চুরানব্বই", "পঁচানব্বই", "ছিয়ানব্বই", "সাতানব্বই", "আটানব্বই", "নিরানব্বই",
];

function integerToBanglaWords(num) {
  let n = Math.floor(Math.abs(Number(num) || 0));
  if (n === 0) return BN_NUMBERS_0_99[0];

  const parts = [];
  if (n >= 10000000) {
    const crore = Math.floor(n / 10000000);
    parts.push(`${integerToBanglaWords(crore)} কোটি`);
    n %= 10000000;
  }
  if (n >= 100000) {
    const lakh = Math.floor(n / 100000);
    parts.push(`${BN_NUMBERS_0_99[lakh]} লক্ষ`);
    n %= 100000;
  }
  if (n >= 1000) {
    const thousand = Math.floor(n / 1000);
    parts.push(`${BN_NUMBERS_0_99[thousand]} হাজার`);
    n %= 1000;
  }
  if (n >= 100) {
    const hundred = Math.floor(n / 100);
    parts.push(`${BN_NUMBERS_0_99[hundred]} শত`);
    n %= 100;
  }
  if (n > 0) {
    parts.push(BN_NUMBERS_0_99[n]);
  }
  return parts.join(" ");
}

function amountToBanglaWords(amount) {
  const numeric = Number(amount) || 0;
  const whole = Math.floor(Math.abs(numeric));
  const poisha = Math.round((Math.abs(numeric) - whole) * 100);
  const wholeText = integerToBanglaWords(whole);
  if (poisha > 0 && poisha < 100) {
    return `${wholeText} টাকা ${BN_NUMBERS_0_99[poisha]} পয়সা মাত্র`;
  }
  return `${wholeText} টাকা মাত্র`;
}

const PAYMENT_METHOD_BN = {
  Cash: "নগদ",
  Bank: "ব্যাংক",
  Cheque: "চেক",
  Bkash: "বিকাশ",
  Nagad: "নগদ (মোবাইল)",
  "Mobile Banking": "মোবাইল ব্যাংকিং",
};

export default function AdvanceSlipHtmlLayout({
  advance,
  formatBanglaNumber,
  mode = "auto", // "issue" | "settlement" | "auto"
}) {
  if (!advance) return null;

  const isSettled =
    mode === "settlement" || (mode === "auto" && advance.status === "settled");
  const linkedVouchers = Array.isArray(advance.linkedVouchers)
    ? advance.linkedVouchers
    : [];

  const advanceAmount = Number(advance.advanceAmount) || 0;
  const adjustedAmount = Number(advance.adjustedAmount) || 0;
  const returnedAmount = Number(advance.returnedAmount) || 0;
  const extraPaidAmount = Number(advance.extraPaidAmount) || 0;
  const remainingBalance = Number(advance.remainingBalance) || 0;

  const title = isSettled
    ? "অগ্রিম চূড়ান্ত সমন্বয় স্লিপ"
    : "অগ্রিম প্রদান ভাউচার";

  const logoSrc = siteConfig.assets?.logo || siteConfig.branding?.iconLogo;
  const bannerSrc =
    siteConfig.assets?.banner || siteConfig.branding?.banner || "/banner.png";
  const institutionNameEn =
    siteConfig.name?.en ||
    siteConfig.institution?.nameEn ||
    siteConfig.name?.short ||
    "Institution";
  const bannerAlt =
    siteConfig.branding?.bannerAlt ||
    `${siteConfig.name?.short || "AIM"} Banner`;
  const addressBn =
    siteConfig.address?.bn || siteConfig.contact?.addressBn || "";
  const phoneDisplay =
    siteConfig.contact?.phoneDisplay || siteConfig.contact?.phone || "";
  const emailDisplay = siteConfig.contact?.email || "";
  const addressContactLine = [addressBn, phoneDisplay, emailDisplay]
    .filter(Boolean)
    .join("  •  ");
  const websiteUrl =
    siteConfig.contact?.websiteUrl ||
    siteConfig.url ||
    siteConfig.branding?.website ||
    "";
  const facebookUrl = siteConfig.social?.facebook || "";
  const youtubeUrl = siteConfig.social?.youtube || "";

  const paymentMethodLabel =
    PAYMENT_METHOD_BN[advance.paymentMethod] || advance.paymentMethod || "নগদ";

  const formatAmt = (val) =>
    formatBanglaNumber(Number(val || 0).toLocaleString("en-US"));

  return (
    <div
      className="advance-slip-a5-sheet font-bornomala relative bg-white text-slate-900 mx-auto box-border"
      style={{
        width: "148mm",
        maxWidth: "148mm",
        minHeight: "209mm",
        padding: "6mm",
        fontFamily: VOUCHER_FONT_FAMILY,
        lineHeight: 1.35,
      }}
    >
      {/* Double gold ceremonial border */}
      <div className="relative h-full min-h-[197mm] border-2 border-gold-accent p-[2.5px] flex flex-col justify-between overflow-hidden">
        <div className="relative flex-1 border border-gold-accent/70 px-3.5 py-3 flex flex-col justify-between">
          {/* Watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0"
          >
            <div className="flex items-center justify-center opacity-[0.07]">
              <Image
                src={logoSrc}
                alt=""
                width={220}
                height={156}
                unoptimized
                className="h-[135px] w-auto object-contain"
              />
            </div>
          </div>

          {/* TOP SECTION */}
          <div className="relative z-10 flex flex-col">
            {/* Institutional Header */}
            <header className="text-center pb-1.5 border-b border-primary/25">
              <div className="flex justify-center">
                <Image
                  src={bannerSrc}
                  alt={bannerAlt}
                  width={360}
                  height={62}
                  unoptimized
                  className="h-[46px] w-auto max-w-[94%] object-contain"
                />
              </div>
              <p className="text-[11px] font-bold tracking-wider uppercase text-primary mt-0.5 leading-tight">
                {institutionNameEn}
              </p>
              <p className="text-[9px] text-slate-600 mt-0.5 leading-tight">
                {addressContactLine}
              </p>

              {/* Title Pill */}
              <div className="mt-1.5 flex items-center justify-center gap-2">
                <span className="h-[1px] flex-1 max-w-[44px] bg-gradient-to-r from-transparent to-gold-accent" />
                <h1 className="inline-block px-3.5 py-0.5 rounded-full bg-primary text-white text-[12px] font-bold tracking-wide">
                  {title}
                </h1>
                <span className="h-[1px] flex-1 max-w-[44px] bg-gradient-to-l from-transparent to-gold-accent" />
              </div>
            </header>

            {/* Metadata Box */}
            <section className="mt-2.5 bg-slate-50/90 border border-slate-300 rounded px-2.5 py-2 text-[11px] space-y-1">
              <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-200">
                <div>
                  <span className="text-slate-500">অগ্রিম ভাউচার নং: </span>
                  <span className="font-bold text-primary font-mono text-[11.5px]">
                    {advance.advanceNo}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">
                    {isSettled ? "সমন্বয় তারিখ: " : "প্রদানের তারিখ: "}
                  </span>
                  <span className="font-bold text-slate-900">
                    {formatBanglaNumber(
                      isSettled
                        ? advance.settledDate || advance.issueDate
                        : advance.issueDate,
                    )}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                <div>
                  <span className="text-slate-500">প্রাপকের নাম: </span>
                  <span className="font-bold text-slate-900">
                    {advance.recipientName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">পদবি / মোবাইল: </span>
                  <span className="font-semibold text-slate-800">
                    {[advance.recipientRole, advance.phone]
                      .filter(Boolean)
                      .join(" • ") || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">ফান্ড / হিসাব: </span>
                  <span className="font-semibold text-slate-800">
                    {advance.fundNameBn || advance.fundName || "জেনারেল ফান্ড"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">পরিশোধের মাধ্যম: </span>
                  <span className="font-semibold text-slate-800">
                    {paymentMethodLabel}
                  </span>
                </div>
              </div>

              {advance.purpose && (
                <div className="pt-0.5 border-t border-slate-200/70">
                  <span className="text-slate-500">অগ্রিমের উদ্দেশ্য: </span>
                  <span className="font-semibold text-slate-800">
                    {advance.purpose}
                  </span>
                </div>
              )}
            </section>

            {/* Primary Amount Highlight (Issue Mode) OR Linked Vouchers Table (Settlement / Active Progress) */}
            {!isSettled && linkedVouchers.length === 0 ? (
              <section className="mt-3 border border-primary/30 bg-emerald-50/40 rounded-lg p-3 text-center">
                <p className="text-[10.5px] font-semibold text-slate-600">
                  অগ্রিম প্রদানের পরিমাণ
                </p>
                <p className="text-[22px] font-bold text-primary leading-tight mt-0.5">
                  ৳ {formatAmt(advanceAmount)} টাকা
                </p>
                <p className="text-[10.5px] text-slate-700 mt-1 border-t border-primary/15 pt-1">
                  <span className="font-bold text-primary">কথায়: </span>
                  {amountToBanglaWords(advanceAmount)}
                </p>
                {advance.notes && (
                  <p className="text-[10px] text-slate-600 mt-1.5 text-left bg-white/80 rounded px-2 py-1 border border-slate-200">
                    <span className="font-bold">মন্তব্য: </span>
                    {advance.notes}
                  </p>
                )}
              </section>
            ) : (
              <section className="mt-2.5">
                <p className="text-[10.5px] font-bold text-primary mb-1">
                  সংযুক্ত ব্যয় ভাউচারসমূহের বিবরণ ({formatBanglaNumber(linkedVouchers.length)}টি)
                </p>
                <table className="w-full border-collapse text-[10.5px]">
                  <thead>
                    <tr className="bg-primary text-white">
                      <th className="border border-primary px-1.5 py-1 text-center w-[24px] font-bold">
                        ক্র.
                      </th>
                      <th className="border border-primary px-1.5 py-1 text-left font-bold">
                        ভাউচার ও তারিখ
                      </th>
                      <th className="border border-primary px-1.5 py-1 text-left font-bold">
                        ব্যয়ের খাত
                      </th>
                      <th className="border border-primary px-1.5 py-1 text-right w-[74px] font-bold">
                        টাকা
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {linkedVouchers.length > 0 ? (
                      linkedVouchers.map((v, idx) => {
                        const headSummary = Array.isArray(v.items)
                          ? v.items.map((it) => it.head).join(", ")
                          : "ব্যয়";
                        return (
                          <tr
                            key={v._id || idx}
                            className={idx % 2 === 1 ? "bg-slate-50/70" : ""}
                          >
                            <td className="border border-slate-300 px-1.5 py-1 text-center">
                              {formatBanglaNumber(idx + 1)}
                            </td>
                            <td className="border border-slate-300 px-1.5 py-1">
                              <div className="font-bold font-mono text-[9.5px] text-slate-800">
                                {v.voucherNo}
                              </div>
                              <div className="text-[9px] text-slate-500">
                                {formatBanglaNumber(v.date)}
                              </div>
                            </td>
                            <td className="border border-slate-300 px-1.5 py-1 text-slate-800">
                              {headSummary}
                            </td>
                            <td className="border border-slate-300 px-1.5 py-1 text-right font-bold">
                              ৳ {formatAmt(v.totalExpense)}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={4}
                          className="border border-slate-300 px-2 py-2 text-center text-slate-500"
                        >
                          কোনো ব্যয় ভাউচার সংযুক্ত হয়নি।
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </section>
            )}

            {/* Financial Reconciliation Box */}
            <section className="mt-2.5 border border-slate-300 rounded overflow-hidden text-[10.5px]">
              <div className="bg-slate-100 px-2.5 py-1 font-bold text-slate-800 border-b border-slate-300 flex items-center justify-between">
                <span>অগ্রিম হিসাবের সারসংক্ষেপ</span>
                <span
                  className={`px-2 py-0.5 rounded text-[9.5px] font-bold ${
                    advance.status === "settled"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {advance.status === "settled" ? "চূড়ান্ত সমন্বিত" : "চলমান"}
                </span>
              </div>
              <div className="px-2.5 py-1.5 space-y-1 bg-white">
                <div className="flex justify-between">
                  <span className="text-slate-600">মোট অগ্রিম গৃহীত:</span>
                  <span className="font-bold text-slate-900">
                    ৳ {formatAmt(advanceAmount)} টাকা
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">মোট সমন্বয়কৃত ব্যয় (ভাউচার):</span>
                  <span className="font-bold text-rose-700">
                    ৳ {formatAmt(adjustedAmount)} টাকা
                  </span>
                </div>
                {advance.status === "settled" ? (
                  <>
                    {returnedAmount > 0 && (
                      <div className="flex justify-between pt-1 border-t border-slate-200 text-emerald-800">
                        <span className="font-bold">ক্যাশে নগদ ফেরত জমা:</span>
                        <span className="font-bold">
                          ৳ {formatAmt(returnedAmount)} টাকা
                        </span>
                      </div>
                    )}
                    {extraPaidAmount > 0 && (
                      <div className="flex justify-between pt-1 border-t border-slate-200 text-amber-800">
                        <span className="font-bold">অতিরিক্ত ব্যয় পরিশোধ (প্রাপককে):</span>
                        <span className="font-bold">
                          ৳ {formatAmt(extraPaidAmount)} টাকা
                        </span>
                      </div>
                    )}
                    {returnedAmount === 0 && extraPaidAmount === 0 && (
                      <div className="flex justify-between pt-1 border-t border-slate-200 text-emerald-800">
                        <span className="font-bold">চূড়ান্ত নিষ্পত্তি:</span>
                        <span className="font-bold">সম্পূর্ণ সমান (০ টাকা)</span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex justify-between pt-1 border-t border-slate-200">
                    <span className="font-bold text-primary">
                      {remainingBalance >= 0
                        ? "অবশিষ্ট অগ্রিম ব্যালেন্স:"
                        : "অগ্রিমের চেয়ে অতিরিক্ত ব্যয়:"}
                    </span>
                    <span
                      className={`font-bold ${
                        remainingBalance >= 0 ? "text-primary" : "text-amber-700"
                      }`}
                    >
                      ৳ {formatAmt(Math.abs(remainingBalance))} টাকা
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* Settlement Note & Words */}
            {(isSettled || linkedVouchers.length > 0) && (
              <div className="mt-2 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-[10px] space-y-0.5">
                <div>
                  <span className="font-bold text-primary">মোট অগ্রিম কথায়: </span>
                  <span className="text-slate-800">
                    {amountToBanglaWords(advanceAmount)}
                  </span>
                </div>
                {advance.settlementNote && (
                  <div>
                    <span className="font-bold text-slate-700">সমন্বয় নোট: </span>
                    <span className="text-slate-700">{advance.settlementNote}</span>
                  </div>
                )}
              </div>
            )}

            {/* Undertaking line */}
            <p className="mt-2.5 text-[9.5px] text-slate-600 text-center italic">
              {isSettled
                ? "উপর্যুক্ত অগ্রিম ও সংযুক্ত ব্যয় ভাউচারসমূহ যাচাইপূর্বক চূড়ান্তভাবে সমন্বয় ও নিষ্পত্তি করা হলো।"
                : "আমি উপর্যুক্ত পরিমাণ অগ্রিম অর্থ গ্রহণ করলাম এবং ব্যয় সম্পন্ন হলে প্রামাণ্য ভাউচারসহ হিসাব সমন্বয় করবো।"}
            </p>
          </div>

          {/* BOTTOM SECTION: Signatures + Social Footer */}
          <div className="relative z-10 pt-5 mt-auto">
            <div className="grid grid-cols-3 gap-3 text-center text-[10px]">
              <div className="pt-5">
                <div className="border-t border-slate-600 pt-1 font-bold text-slate-800">
                  প্রাপকের স্বাক্ষর
                </div>
                <p className="text-[8.5px] text-slate-500">
                  ({advance.recipientName})
                </p>
              </div>
              <div className="pt-5">
                <div className="border-t border-slate-600 pt-1 font-bold text-slate-800">
                  হিসাবরক্ষক
                </div>
                <p className="text-[8.5px] text-slate-500">হিসাব বিভাগ</p>
              </div>
              <div className="pt-5">
                <div className="border-t border-slate-600 pt-1 font-bold text-slate-800">
                  অধ্যক্ষ / অনুমোদনকারী
                </div>
                <p className="text-[8.5px] text-slate-500">সিল ও স্বাক্ষর</p>
              </div>
            </div>

            <div className="mt-2 pt-1.5 border-t border-slate-200">
              <PrintSocialFooter
                websiteUrl={websiteUrl}
                facebookUrl={facebookUrl}
                youtubeUrl={youtubeUrl}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
