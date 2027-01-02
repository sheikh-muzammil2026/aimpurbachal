"use client";

import React from "react";
import Image from "next/image";
import { QRCodeSVG } from "qrcode.react";
import siteConfig from "@/config/siteConfig";
import PrintSocialFooter from "@/components/print/PrintSocialFooter";
import { buildVerifyUrl } from "@/lib/verifyUrl";
import {
  amountToBanglaWords,
  resolveVoucherParty,
  usePreloadedLogoDataUrl,
  VOUCHER_FONT_FAMILY,
} from "@/components/print/VoucherSharedParts";
import { sanitizeFeeHeadLabel } from "@/lib/financeLateFee";

const PAYMENT_METHOD_BN = {
  Cash: "নগদ",
  Bank: "ব্যাংক",
  Cheque: "চেক",
  Bkash: "বিকাশ",
  bKash: "বিকাশ",
  Nagad: "নগদ (মোবাইল)",
  "Mobile Banking": "মোবাইল ব্যাংকিং",
};

const VOUCHER_COPIES = {
  student: { key: "student", label: "স্টুডেন্ট / দাতা কপি" },
  office: { key: "office", label: "অফিস কপি" },
};

// Compact Black & White 1/3 A4 Portrait Voucher Copy (210mm × 98mm)
function IncomeVoucherThirdA4Copy({
  tx,
  copyKey,
  copyLabel,
  formatBanglaNumber,
  parsePayerName,
}) {
  const { isStudent, displayName, subInfo } = resolveVoucherParty(
    tx,
    parsePayerName,
  );

  const rawItems =
    Array.isArray(tx.items) && tx.items.length > 0 ? tx.items : [];
  const sanitizedItems = rawItems.map((it) => ({
    ...it,
    head: sanitizeFeeHeadLabel(it.head) || "সাধারণ আয়",
    amount: Number(it.amount) || 0,
  }));

  const explicitLateFee = Number(tx.lateFee) || 0;
  const hasLateFeeItem = sanitizedItems.some((it) =>
    String(it.head || "").includes("বিলম্ব"),
  );
  const displayItems =
    explicitLateFee > 0 && !hasLateFeeItem
      ? [...sanitizedItems, { head: "বিলম্ব ফি", amount: explicitLateFee }]
      : sanitizedItems;

  const discount = Number(tx.discount) || 0;
  const grandTotal = Number(tx.totalIncome) || 0;
  const originalTotal = grandTotal + discount;

  const logoSrc =
    siteConfig.assets?.logo || siteConfig.branding?.iconLogo || "";
  const resolvedLogoSrc = usePreloadedLogoDataUrl(logoSrc);
  const institutionNameBn =
    siteConfig.name?.headerBn ||
    siteConfig.name?.bn ||
    siteConfig.name?.en ||
    "প্রতিষ্ঠান";
  const addressBn =
    siteConfig.address?.bn || siteConfig.contact?.addressBn || "";
  const fundLabel = tx.fundNameBn || tx.fundName || "";

  const paymentMethodLabel =
    PAYMENT_METHOD_BN[tx.paymentMethod] || tx.paymentMethod || "নগদ";

  const formatAmt = (val) =>
    formatBanglaNumber(Number(val || 0).toLocaleString("bn-BD"));

  const verifyUrl = buildVerifyUrl("voucher", tx.receiptNo || tx._id || "");

  return (
    <section
      lang="bn"
      data-voucher-copy={copyKey}
      className="income-voucher-single-copy font-bornomala relative bg-white text-black box-border w-[210mm] max-w-full h-[98mm] min-h-[98mm] max-h-[98mm] overflow-hidden border border-neutral-300 shadow-sm print:border-0 print:shadow-none"
      style={{
        fontFamily: VOUCHER_FONT_FAMILY,
        color: "#000000",
        backgroundColor: "#ffffff",
        padding: 0,
        borderBottom: "1px dashed #999999",
        pageBreakInside: "avoid",
        breakInside: "avoid",
        WebkitPrintColorAdjust: "exact",
        printColorAdjust: "exact",
      }}
    >
      {/* Rotated Inner Voucher Frame: 90mm × 198mm rotated 90° CW -> Header on RIGHT, Footer on LEFT */}
      <div
        className="flex flex-col overflow-hidden bg-white"
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: "90mm",
          height: "198mm",
          transform: "translate(-50%, -50%) rotate(90deg)",
          transformOrigin: "center center",
          border: "1.5px solid #000000",
          padding: "2px",
          boxSizing: "border-box",
          backgroundColor: "#ffffff",
        }}
      >
        <div
          className="relative flex-1 flex flex-col justify-between overflow-hidden bg-white"
          style={{
            border: "0.75px solid #000000",
            padding: "2.5mm 4mm",
            boxSizing: "border-box",
            backgroundColor: "#ffffff",
          }}
        >
          {/* Subtle Grayscale Watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0"
          >
            <div
              className="relative flex items-center justify-center"
              style={{
                opacity: 0.035,
                filter: "grayscale(100%)",
              }}
            >
              {resolvedLogoSrc && (
                <Image
                  src={resolvedLogoSrc}
                  alt=""
                  width={160}
                  height={112}
                  unoptimized
                  className="h-[88px] w-auto object-contain"
                />
              )}
            </div>
          </div>

          {/* TOP & BODY CONTENT */}
          <div className="relative z-10 flex flex-col min-w-0">
            {/* Compact Institutional Header (becomes RIGHT edge after 90° CW rotation) */}
            <header
              className="flex flex-col items-center gap-1 pb-1.5 mb-2"
              style={{ borderBottom: "1px solid #000000" }}
            >
              {/* Logo + Name/Address + QR */}
              <div className="flex items-center gap-1.5 w-full">
                <div
                  className="shrink-0 flex items-center justify-center rounded px-1 py-0.5 bg-white"
                  style={{ border: "1px solid #000000" }}
                >
                  {resolvedLogoSrc && (
                    <Image
                      src={resolvedLogoSrc}
                      alt={`${siteConfig.name.short} Logo`}
                      width={120}
                      height={84}
                      unoptimized
                      className="h-7 w-auto object-contain"
                      style={{ filter: "grayscale(100%)" }}
                    />
                  )}
                </div>

                <div className="flex-1 min-w-0 text-center leading-tight">
                  <h1
                    className="font-bold leading-snug"
                    style={{ fontSize: "10.5px", color: "#000000", lineHeight: 1.2 }}
                  >
                    {institutionNameBn}
                  </h1>
                  <p
                    className="leading-snug mt-0.5"
                    style={{ fontSize: "6.8px", color: "#333333", lineHeight: 1.2 }}
                  >
                    {addressBn}
                  </p>
                  {fundLabel ? (
                    <p
                      className="font-semibold leading-tight mt-0.5"
                      style={{ fontSize: "6.8px", color: "#000000", lineHeight: 1.2 }}
                    >
                      {fundLabel}
                    </p>
                  ) : null}
                </div>

                {/* Right Monochrome Verification QR Code */}
                <div
                  className="shrink-0 flex items-center justify-center bg-white"
                  style={{
                    width: "32px",
                    height: "32px",
                    padding: "1.5px",
                    border: "0.75px solid #000000",
                  }}
                  title="Scan to verify voucher"
                >
                  <QRCodeSVG
                    value={verifyUrl}
                    size={27}
                    level="L"
                    fgColor="#000000"
                    bgColor="#ffffff"
                  />
                </div>
              </div>

              {/* Title & Copy Badge Row */}
              <div className="flex items-center justify-between w-full gap-1 mt-0.5">
                <span
                  className="font-bold whitespace-nowrap"
                  style={{
                    fontSize: "8.5px",
                    color: "#000000",
                    backgroundColor: "#ffffff",
                    border: "1.25px solid #000000",
                    borderRadius: "2px",
                    padding: "1px 7px",
                    lineHeight: 1.25,
                  }}
                >
                  আদায় রসিদ
                </span>
                <span
                  className="font-bold whitespace-nowrap"
                  style={{
                    fontSize: "8px",
                    color: "#000000",
                    backgroundColor: "#ffffff",
                    border: "0.75px solid #000000",
                    borderRadius: "2px",
                    padding: "0.5px 6px",
                    lineHeight: 1.25,
                  }}
                >
                  {copyLabel}
                </span>
              </div>
            </header>

            {/* Compact Metadata Box */}
            <section
              className="mb-2"
              style={{
                border: "0.75px solid #000000",
                backgroundColor: "#ffffff",
                padding: "4px 6px",
                fontSize: "8.5px",
                lineHeight: 1.35,
              }}
            >
              <div
                className="flex items-center justify-between gap-2 pb-1 mb-1"
                style={{ borderBottom: "0.5px dotted #666666" }}
              >
                <div className="truncate">
                  <span style={{ color: "#333333" }}>রসিদ নং: </span>
                  <span className="font-mono font-bold text-black">
                    {tx.receiptNo || "N/A"}
                  </span>
                </div>
                <div className="text-right truncate">
                  <span style={{ color: "#333333" }}>তারিখ: </span>
                  <span className="font-bold text-black">
                    {formatBanglaNumber(tx.date || "")}
                  </span>
                </div>
              </div>

              <div
                className="flex items-center justify-between gap-2 pb-1 mb-1"
                style={{ borderBottom: "0.5px dotted #666666" }}
              >
                <div className="truncate">
                  <span style={{ color: "#333333" }}>নাম: </span>
                  <span className="font-bold text-black">{displayName}</span>
                </div>
                <div className="text-right truncate">
                  <span style={{ color: "#333333" }}>মাস: </span>
                  <span className="font-bold text-black">
                    {formatBanglaNumber(tx.month || "—")}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="truncate">
                  <span style={{ color: "#333333" }}>
                    {isStudent ? "আইডি/শ্রেণি: " : "ধরন: "}
                  </span>
                  <span className="font-bold text-black">{subInfo}</span>
                </div>
                <div className="text-right truncate">
                  <span style={{ color: "#333333" }}>মাধ্যম: </span>
                  <span className="font-bold text-black">
                    {paymentMethodLabel}
                  </span>
                </div>
              </div>
            </section>

            {/* Compact Fee Items Table */}
            <section className="w-full min-w-0">
              <table
                className="w-full table-fixed border-collapse bg-white"
                style={{
                  fontSize: "8.5px",
                  lineHeight: 1.2,
                  border: "0.75px solid #000000",
                  color: "#000000",
                  backgroundColor: "#ffffff",
                }}
              >
                <thead>
                  <tr
                    className="font-bold"
                    style={{
                      backgroundColor: "#ffffff",
                      color: "#000000",
                    }}
                  >
                    <th
                      className="text-center font-bold"
                      style={{
                        width: "8%",
                        border: "0.75px solid #000000",
                        borderBottom: "1px solid #000000",
                        padding: "2px 3px",
                      }}
                    >
                      ক্র.
                    </th>
                    <th
                      className="text-left font-bold"
                      style={{
                        width: "67%",
                        border: "0.75px solid #000000",
                        borderBottom: "1px solid #000000",
                        padding: "2px 5px",
                      }}
                    >
                      আয়ের খাত ও বিবরণ
                    </th>
                    <th
                      className="text-right font-bold"
                      style={{
                        width: "25%",
                        border: "0.75px solid #000000",
                        borderBottom: "1px solid #000000",
                        padding: "2px 5px",
                      }}
                    >
                      টাকা
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {displayItems.map((item, index) => (
                    <tr key={index}>
                      <td
                        className="text-center align-top"
                        style={{
                          border: "0.75px solid #000000",
                          padding: "1.5px 3px",
                        }}
                      >
                        {formatBanglaNumber(index + 1)}
                      </td>
                      <td
                        className="font-semibold break-words align-top"
                        style={{
                          border: "0.75px solid #000000",
                          padding: "1.5px 5px",
                        }}
                      >
                        {item.head}
                      </td>
                      <td
                        className="text-right font-bold whitespace-nowrap align-top"
                        style={{
                          border: "0.75px solid #000000",
                          padding: "1.5px 5px",
                        }}
                      >
                        ৳ {formatAmt(item.amount)}
                      </td>
                    </tr>
                  ))}

                  {discount > 0 && (
                    <tr>
                      <td
                        colSpan="2"
                        className="text-right font-semibold"
                        style={{
                          border: "0.75px solid #000000",
                          padding: "1.5px 5px",
                          color: "#333333",
                        }}
                      >
                        মোট: ৳ {formatAmt(originalTotal)} | ছাড় / ডিসকাউন্ট: - ৳{" "}
                        {formatAmt(discount)}
                      </td>
                      <td
                        className="text-right font-bold whitespace-nowrap"
                        style={{
                          border: "0.75px solid #000000",
                          padding: "1.5px 5px",
                          color: "#333333",
                        }}
                      >
                        - ৳ {formatAmt(discount)}
                      </td>
                    </tr>
                  )}

                  {/* Net Total Row */}
                  <tr
                    className="font-bold"
                    style={{
                      backgroundColor: "#ffffff",
                      color: "#000000",
                    }}
                  >
                    <td
                      colSpan="2"
                      className="text-right font-bold"
                      style={{
                        border: "0.75px solid #000000",
                        borderTop: "1.25px solid #000000",
                        padding: "2px 5px",
                        fontSize: "9px",
                      }}
                    >
                      সর্বমোট আদায়কৃত টাকা:
                    </td>
                    <td
                      className="text-right font-bold whitespace-nowrap"
                      style={{
                        border: "0.75px solid #000000",
                        borderTop: "1.25px solid #000000",
                        padding: "2px 5px",
                        fontSize: "9px",
                      }}
                    >
                      ৳ {formatAmt(grandTotal)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>
          </div>

          {/* BOTTOM SECTION: Amount in Words + Signatures + Monochrome Footer */}
          <div className="relative z-10 mt-auto pt-1 flex flex-col">
            {/* Amount in Words (কথায়) */}
            <div
              className="truncate"
              style={{
                fontSize: "8px",
                lineHeight: 1.25,
                color: "#000000",
                border: "0.75px solid #000000",
                padding: "2px 6px",
                backgroundColor: "#ffffff",
              }}
            >
              <span className="font-bold">কথায়: </span>
              <span className="font-bold">
                {amountToBanglaWords(grandTotal)}।
              </span>
              {tx.description ? (
                <span style={{ color: "#333333" }}>
                  {" "}
                  ({sanitizeFeeHeadLabel(tx.description)})
                </span>
              ) : null}
            </div>

            {/* Two Crisp Black Signature Lines */}
            <div
              className="grid grid-cols-2 gap-12 text-center font-bold"
              style={{
                paddingTop: "14px",
                paddingBottom: "3px",
                fontSize: "8px",
                color: "#000000",
              }}
            >
              <div className="flex flex-col items-center">
                <div
                  className="w-full pt-0.5 leading-tight"
                  style={{ borderTop: "0.75px solid #000000" }}
                >
                  আদায়কারীর স্বাক্ষর
                </div>
              </div>

              <div className="flex flex-col items-center">
                <div
                  className="w-full pt-0.5 leading-tight"
                  style={{ borderTop: "0.75px solid #000000" }}
                >
                  অফিস সিল / অনুমোদন
                </div>
              </div>
            </div>

            {/* Monochrome Social & Contact Footer */}
            <PrintSocialFooter
              monochrome
              className="pt-1 border-t border-black"
              innerClassName="flex flex-wrap justify-center items-center gap-x-2 gap-y-0 text-[6.5px] font-semibold text-black leading-tight"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

// Separate 1/3 A4 Portrait (210mm × 98mm) Strict Black & White Income Voucher Copies
//   copyType="student" -> Student / Donor Copy only (স্টুডেন্ট / দাতা কপি)
//   copyType="office"  -> Office Copy only (অফিস কপি)
//   copyType="all"     -> Both copies rendered individually (default for preview & separate print targeting)
export default function IncomeVoucherHtmlLayout({
  tx,
  formatBanglaNumber,
  parsePayerName,
  copyType = "all",
}) {
  if (!tx) return null;

  const copiesToRender =
    copyType === "student"
      ? [VOUCHER_COPIES.student]
      : copyType === "office"
        ? [VOUCHER_COPIES.office]
        : [VOUCHER_COPIES.student, VOUCHER_COPIES.office];

  return (
    <div
      className="income-voucher-single-root voucher-print-root flex flex-col items-center gap-5 print:block print:gap-0 bg-transparent print:bg-white text-black mx-auto"
      style={{
        fontFamily: VOUCHER_FONT_FAMILY,
        color: "#000000",
      }}
    >
      {copiesToRender.map((copy, index) => (
        <React.Fragment key={copy.key}>
          {index > 0 && (
            <div
              aria-hidden="true"
              className="income-voucher-copy-divider print:hidden w-[210mm] max-w-full flex items-center gap-2 text-[10px] font-semibold text-neutral-500 select-none"
            >
              <div className="flex-1 border-t border-dashed border-neutral-400" />
              <span>আলাদা কপি • প্রিন্ট/PDF বাটন থেকে পৃথকভাবে নিন</span>
              <div className="flex-1 border-t border-dashed border-neutral-400" />
            </div>
          )}
          <IncomeVoucherThirdA4Copy
            tx={tx}
            copyKey={copy.key}
            copyLabel={copy.label}
            formatBanglaNumber={formatBanglaNumber}
            parsePayerName={parsePayerName}
          />
        </React.Fragment>
      ))}
    </div>
  );
}
