"use client";

import React from "react";
import PrintSocialFooter from "@/components/shared/print/PrintSocialFooter";
import {
  resolveVoucherParty,
  usePreloadedLogoDataUrl,
  VOUCHER_FONT_FAMILY,
} from "@/components/dashboard/finance/VoucherSharedParts";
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

export default function ExpenseVoucherHtmlLayout({
  tx,
  formatBanglaNumber,
  parsePayerName,
}) {
  const logoSrc =
    siteConfig.assets?.logo || siteConfig.branding?.iconLogo || "/aimlogo1.png";
  const bannerSrc =
    siteConfig.assets?.banner || siteConfig.branding?.banner || "/banner.png";
  const resolvedLogoSrc = usePreloadedLogoDataUrl(logoSrc);
  const resolvedBannerSrc = usePreloadedLogoDataUrl(bannerSrc);

  if (!tx) return null;

  const { isIncome, isStudent, parsed } = resolveVoucherParty(
    tx,
    parsePayerName,
  );

  const title = isIncome ? "আয় আদায় রসিদ" : "ব্যয় পরিশোধ ভাউচার";
  const idLabel = isIncome ? "রসিদ নং" : "ভাউচার নং";
  const idValue = isIncome ? tx.receiptNo : tx.voucherNo;
  const dateValue = tx.date;
  const totalAmount = Number(isIncome ? tx.totalIncome : tx.totalExpense) || 0;
  const isAdvanceLinked = !isIncome && Boolean(tx.advanceNo);
  const advanceSnap = tx.advanceSnapshot || {};
  const linkedAdvanceTotal = Number(
    advanceSnap.advanceAmount ?? tx.advanceAmount ?? 0,
  );
  const linkedPrevAdjusted = Number(advanceSnap.previousAdjusted ?? 0);
  const linkedCurrentVoucher = Number(
    advanceSnap.currentVoucherAmount ?? totalAmount,
  );
  const linkedRemainingBalance =
    advanceSnap.remainingAfterVoucher !== undefined
      ? Number(advanceSnap.remainingAfterVoucher)
      : linkedAdvanceTotal - linkedPrevAdjusted - linkedCurrentVoucher;
  const advanceAmount = Number(tx.advanceAmount) || 0;
  const deficit =
    !isIncome && !isAdvanceLinked && totalAmount > advanceAmount
      ? totalAmount - advanceAmount
      : 0;
  const fundLabel = tx.fundNameBn || tx.fundName || "";
  const institutionNameEn =
    siteConfig.name?.en ||
    siteConfig.institution?.nameEn ||
    siteConfig.name?.short ||
    "Institution";
  const bannerAlt =
    siteConfig.branding?.bannerAlt || `${siteConfig.name?.short || "AIM"} Banner`;
  const addressBn =
    siteConfig.address?.bn || siteConfig.contact?.addressBn || "";

  return (
    <div
      lang="bn"
      style={{
        fontFamily: VOUCHER_FONT_FAMILY,
        color: "#000000",
        backgroundColor: "#ffffff",
      }}
      className="expense-voucher-a5-sheet voucher-print-root font-bornomala relative bg-white box-border flex flex-col justify-between w-[148mm] max-w-full min-h-[210mm] mx-auto p-[8mm] print:p-0 print:w-full print:min-h-[193mm] print:h-[193mm] text-black"
    >
      {/* Strict Black & White Double Border Frame */}
      <div
        className="w-full flex-1 flex flex-col bg-white box-border relative overflow-hidden"
        style={{
          border: "1.5px solid #000000",
          padding: "2px",
          backgroundColor: "#ffffff",
        }}
      >
        <div
          className="w-full flex-1 flex flex-col justify-between box-border relative bg-white overflow-hidden"
          style={{
            border: "0.75px solid #000000",
            padding: "3.5mm 4mm",
            backgroundColor: "#ffffff",
          }}
        >
          {/* Subtle Grayscale Watermark */}
          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 opacity-[0.04]"
            style={{ filter: "grayscale(100%)" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolvedLogoSrc}
              alt="Watermark Logo"
              width={200}
              height={200}
              loading="eager"
              decoding="sync"
              className="w-[200px] h-[200px] object-contain"
            />
          </div>

          {/* Main Content Layer */}
          <div className="relative z-10 flex-1 flex flex-col justify-between overflow-hidden">
            {/* Top Block: Header + Title Pill + Metadata */}
            <div className="space-y-1.5 flex-shrink-0">
              {/* 1. Institutional Header (Strict Grayscale Monochrome) */}
              <div className="flex justify-between items-center relative gap-2 flex-shrink-0 w-full overflow-hidden">
                <div className="w-14 h-14 rounded-full overflow-hidden flex-shrink-0 relative flex items-center justify-center bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvedLogoSrc}
                    alt={institutionNameEn}
                    width={96}
                    height={96}
                    loading="eager"
                    decoding="sync"
                    className="w-full h-full object-contain"
                    style={{ filter: "grayscale(100%)" }}
                  />
                </div>

                <div className="flex-1 text-center min-w-0">
                  <div className="w-full text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolvedBannerSrc}
                      alt={bannerAlt}
                      width={1200}
                      height={240}
                      loading="eager"
                      decoding="sync"
                      className="w-full h-auto max-h-14 object-contain mx-auto"
                      style={{ filter: "grayscale(100%)" }}
                    />
                  </div>
                  <p className="text-[9px] font-semibold text-[#333333] leading-tight mt-0.5">
                    {addressBn}
                  </p>
                </div>
              </div>

              {/* 2. Black Divider & Strict B&W Title Pill (White fill + Crisp Black Border) */}
              <div
                className="pt-1.5 text-center"
                style={{ borderTop: "1.5px solid #000000" }}
              >
                <div
                  className="inline-block bg-white text-black px-4 py-0.5 rounded-full mb-0.5"
                  style={{ border: "1.25px solid #000000" }}
                >
                  <h2 className="text-[11px] font-bold tracking-wider leading-tight text-black">
                    {title}
                  </h2>
                </div>
                {(fundLabel || tx.month) && (
                  <p className="text-[9.5px] font-semibold text-[#333333] leading-tight">
                    {fundLabel}
                    {fundLabel && tx.month ? " • " : ""}
                    {tx.month ? `হিসাব মাস: ${formatBanglaNumber(tx.month)}` : ""}
                  </p>
                )}
              </div>

              {/* 3. Metadata Section (2-Column Dotted Underline Grid) */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 my-1 text-[10px] font-semibold px-0.5 flex-shrink-0 text-black">
                {/* বাম কলাম */}
                <div className="space-y-1">
                  {isIncome ? (
                    isStudent ? (
                      <>
                        <div className="flex items-baseline">
                          <span className="w-22 text-[#333333] flex-shrink-0">
                            শিক্ষার্থীর নাম:
                          </span>
                          <span className="font-bold text-black flex-1 border-b border-dotted border-[#555555] pb-0.5 truncate">
                            {tx.studentName || parsed.donorName || "N/A"}
                          </span>
                        </div>
                        <div className="flex items-baseline">
                          <span className="w-22 text-[#333333] flex-shrink-0">
                            আইডি ও শ্রেণি:
                          </span>
                          <span className="font-bold text-black flex-1 border-b border-dotted border-[#555555] pb-0.5 truncate font-ubuntu">
                            {tx.studentId || parsed.studentId || "N/A"} (
                            {tx.className || "N/A"})
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-baseline">
                          <span className="w-22 text-[#333333] flex-shrink-0">
                            দাতার নাম:
                          </span>
                          <span className="font-bold text-black flex-1 border-b border-dotted border-[#555555] pb-0.5 truncate">
                            {tx.donorName || parsed.donorName || "N/A"}
                          </span>
                        </div>
                        <div className="flex items-baseline">
                          <span className="w-22 text-[#333333] flex-shrink-0">
                            ধরণ:
                          </span>
                          <span className="font-bold text-black flex-1 border-b border-dotted border-[#555555] pb-0.5 truncate">
                            দাতা / অনুদানকারী
                          </span>
                        </div>
                      </>
                    )
                  ) : (
                    <div className="flex items-baseline">
                      <span className="w-22 text-[#333333] flex-shrink-0">
                        খরচকারী/গ্রহীতা:
                      </span>
                      <span className="font-bold text-black flex-1 border-b border-dotted border-[#555555] pb-0.5 truncate">
                        {tx.receiverName || "N/A"}
                      </span>
                    </div>
                  )}

                  <div className="flex items-baseline">
                    <span className="w-22 text-[#333333] flex-shrink-0">
                      পেমেন্ট পদ্ধতি:
                    </span>
                    <span className="font-bold text-black flex-1 border-b border-dotted border-[#555555] pb-0.5 truncate font-ubuntu">
                      {tx.paymentMethod || "Cash"}
                    </span>
                  </div>

                  {!isIncome && !isAdvanceLinked && advanceAmount > 0 && (
                    <div className="flex items-baseline">
                      <span className="w-22 text-[#333333] flex-shrink-0">
                        অগ্রীম গৃহীত:
                      </span>
                      <span className="font-bold text-black flex-1 border-b border-dotted border-[#555555] pb-0.5 truncate">
                        ৳{" "}
                        {formatBanglaNumber(advanceAmount.toLocaleString("bn-BD"))}
                      </span>
                    </div>
                  )}

                  {isAdvanceLinked && (
                    <div className="flex items-baseline">
                      <span className="w-22 text-[#333333] flex-shrink-0">
                        অগ্রিম নং:
                      </span>
                      <span className="font-bold text-black flex-1 border-b border-dotted border-[#555555] pb-0.5 truncate font-ubuntu">
                        {tx.advanceNo}
                      </span>
                    </div>
                  )}
                </div>

                {/* ডান কলাম */}
                <div className="space-y-1">
                  <div className="flex items-baseline">
                    <span className="w-16 text-[#333333] flex-shrink-0">
                      {idLabel}:
                    </span>
                    <span className="font-bold text-black flex-1 border-b border-dotted border-[#555555] pb-0.5 truncate font-ubuntu">
                      {idValue || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-baseline">
                    <span className="w-16 text-[#333333] flex-shrink-0">
                      তারিখ:
                    </span>
                    <span className="font-bold text-black flex-1 border-b border-dotted border-[#555555] pb-0.5 truncate">
                      {formatBanglaNumber(dateValue || "")}
                    </span>
                  </div>
                  {!isIncome && (
                    <div className="flex items-baseline">
                      <span className="w-16 text-[#333333] flex-shrink-0">
                        চেক নং:
                      </span>
                      <span className="font-bold text-black flex-1 border-b border-dotted border-[#555555] pb-0.5 truncate font-ubuntu">
                        {tx.chequeNo || "N/A"}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {deficit > 0 && (
                <div className="px-2 py-1 border border-black bg-white flex items-center justify-between text-[9.5px] font-bold text-black">
                  <span className="text-black">
                    ঘাটতি / সমন্বয়যোগ্য পরিমাণ: ৳{" "}
                    {formatBanglaNumber(deficit.toLocaleString("bn-BD"))}
                  </span>
                  {tx.reimbursement?.status === "paid" ? (
                    <span className="text-black">
                      পরিশোধিত{" "}
                      {tx.reimbursement?.date
                        ? `(${formatBanglaNumber(tx.reimbursement.date)})`
                        : ""}
                    </span>
                  ) : (
                    <span className="text-[#333333]">অপরিশোধিত</span>
                  )}
                </div>
              )}
            </div>

            {/* 4. Particulars Table (Strict Black & White — Pure White Background) */}
            <div className="my-1.5 flex-1 flex flex-col justify-start">
              <h3 className="text-center text-[10.5px] font-bold text-black mb-1">
                {isIncome ? "আয়ের খাতসমূহের বিবরণ" : "ব্যয়ের খাত ও বিবরণ"}
              </h3>

              <table className="w-full table-fixed border-collapse border border-black text-[10px] bg-white text-black">
                <thead>
                  <tr
                    className="bg-white text-black"
                    style={{ borderBottom: "1.5px solid #000000" }}
                  >
                    <th
                      className="border border-black px-1.5 py-1 text-center font-bold w-10"
                      style={{ borderBottom: "1.5px solid #000000" }}
                    >
                      ক্রমিক
                    </th>
                    <th
                      className="border border-black px-2 py-1 text-left font-bold"
                      style={{ borderBottom: "1.5px solid #000000" }}
                    >
                      বিবরণ
                    </th>
                    <th
                      className="border border-black px-2 py-1 text-right font-bold w-24"
                      style={{ borderBottom: "1.5px solid #000000" }}
                    >
                      টাকার পরিমাণ
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tx.items?.map((item, index) => (
                    <tr key={index}>
                      <td className="border border-black px-1.5 py-1 text-center text-black align-top">
                        {formatBanglaNumber(index + 1)}
                      </td>
                      <td className="border border-black px-2 py-1 text-black font-semibold break-words align-top">
                        <div>{item.head}</div>
                        {!isIncome && (item.institutionName || item.shopVoucher) && (
                          <div className="text-[8px] text-[#333333] font-normal mt-0.5 leading-tight">
                            {item.institutionName &&
                              `সরবরাহকারী প্রতিষ্ঠান: ${item.institutionName}`}
                            {item.institutionName && item.shopVoucher ? " | " : ""}
                            {item.shopVoucher && (
                              <>
                                মেমো নং:{" "}
                                <span className="font-ubuntu">
                                  {item.shopVoucher}
                                </span>
                              </>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="border border-black px-2 py-1 text-right font-bold text-black whitespace-nowrap align-top">
                        ৳{" "}
                        {formatBanglaNumber(
                          Number(item.amount || 0).toLocaleString("bn-BD"),
                        )}
                      </td>
                    </tr>
                  ))}

                  {isIncome && tx.discount > 0 && (
                    <>
                      <tr className="bg-white font-semibold print:hidden">
                        <td
                          colSpan="2"
                          className="border border-black px-2 py-1 text-right text-[#333333]"
                        >
                          আসল মোট:
                        </td>
                        <td className="border border-black px-2 py-1 text-right whitespace-nowrap text-black">
                          ৳{" "}
                          {formatBanglaNumber(
                            (tx.totalIncome + tx.discount).toLocaleString(
                              "bn-BD",
                            ),
                          )}
                        </td>
                      </tr>
                      <tr className="bg-white text-black font-bold print:hidden">
                        <td
                          colSpan="2"
                          className="border border-black px-2 py-1 text-right"
                        >
                          ছাড়:
                        </td>
                        <td className="border border-black px-2 py-1 text-right whitespace-nowrap">
                          - ৳{" "}
                          {formatBanglaNumber(tx.discount.toLocaleString("bn-BD"))}
                        </td>
                      </tr>
                    </>
                  )}

                  <tr className="bg-white font-bold text-black">
                    <td
                      colSpan="2"
                      className="border border-black px-2 py-1 text-right text-[10.5px]"
                      style={{ borderTop: "1.5px solid #000000" }}
                    >
                      সর্বমোট:
                    </td>
                    <td
                      className="border border-black px-2 py-1 text-right text-[11px] font-bold whitespace-nowrap text-black"
                      style={{ borderTop: "1.5px solid #000000" }}
                    >
                      ৳ {formatBanglaNumber(totalAmount.toLocaleString("bn-BD"))}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Amount in Words (কথায়) */}
              <div className="mt-1.5 px-2 py-1 border border-black bg-white text-[9.5px] leading-snug text-black">
                <span className="font-bold text-black">কথায়: </span>
                <span className="font-semibold text-black">
                  {amountToBanglaWords(totalAmount)}
                </span>
              </div>

              {/* Advance Adjustment Summary Box (Strict B&W) */}
              {isAdvanceLinked && (
                <div className="mt-1.5 border border-black bg-white px-2 py-1 text-[9px] leading-tight text-black">
                  <div className="flex items-center justify-between border-b border-black pb-0.5 mb-1">
                    <span className="font-bold text-black">
                      অগ্রিম সমন্বয় সারসংক্ষেপ
                    </span>
                    <span className="font-bold text-black font-ubuntu">
                      অগ্রিম ভাউচার নং: {tx.advanceNo}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                    <div className="flex justify-between">
                      <span className="text-[#333333]">মোট অগ্রিম গৃহীত:</span>
                      <span className="font-bold text-black">
                        {formatBanglaNumber(
                          linkedAdvanceTotal.toLocaleString("bn-BD"),
                        )}{" "}
                        টাকা
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#333333]">পূর্ববর্তী সমন্বয়:</span>
                      <span className="font-bold text-black">
                        {formatBanglaNumber(
                          linkedPrevAdjusted.toLocaleString("bn-BD"),
                        )}{" "}
                        টাকা
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#333333]">
                        বর্তমান ভাউচারে সমন্বয়:
                      </span>
                      <span className="font-bold text-black">
                        {formatBanglaNumber(
                          linkedCurrentVoucher.toLocaleString("bn-BD"),
                        )}{" "}
                        টাকা
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-black font-bold">
                        অবশিষ্ট অগ্রিম ব্যালেন্স:
                      </span>
                      <span className="font-bold text-black">
                        {linkedRemainingBalance < 0 ? "-" : ""}
                        {formatBanglaNumber(
                          Math.abs(linkedRemainingBalance).toLocaleString("bn-BD"),
                        )}{" "}
                        টাকা
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Remarks Section */}
              {tx.description && (
                <div className="mt-1.5 px-2 py-1 border border-dotted border-black bg-white text-[9px] leading-snug break-words text-black">
                  <span className="font-bold text-black">
                    বিবরণ / মন্তব্য:{" "}
                  </span>
                  <span className="font-medium text-[#333333]">
                    {tx.description}
                  </span>
                </div>
              )}
            </div>

            {/* 5. Signature Section */}
            <div className="flex justify-between items-end gap-4 mt-3 mb-1.5 px-1 flex-shrink-0">
              <div className="text-center flex flex-col items-center flex-1">
                <div className="h-5" />
                <div className="w-full max-w-[105px] border-b border-black mb-0.5" />
                <span className="text-[9.5px] font-bold text-black leading-tight">
                  {isIncome ? "আদায়কারী" : "গ্রহীতা / খরচকারী"}
                </span>
                <span className="text-[7.5px] text-[#555555] font-normal">
                  স্বাক্ষর ও তারিখ
                </span>
              </div>

              <div className="text-center flex flex-col items-center flex-1">
                <div className="h-5" />
                <div className="w-full max-w-[105px] border-b border-black mb-0.5" />
                <span className="text-[9.5px] font-bold text-black leading-tight">
                  অনুমোদনকারী
                </span>
                <span className="text-[7.5px] text-[#555555] font-normal">
                  প্রিন্সিপাল
                </span>
              </div>
            </div>
          </div>

          {/* 6. Institutional Contact & Social Footer (Monochrome) */}
          <PrintSocialFooter
            monochrome
            className="relative z-10 mt-auto pt-1 border-t border-black flex-shrink-0"
            innerClassName="flex flex-wrap justify-center items-center gap-x-1.5 gap-y-0.5 text-[8px] font-semibold text-black"
            englishDigits
          />
        </div>
      </div>
    </div>
  );
}
