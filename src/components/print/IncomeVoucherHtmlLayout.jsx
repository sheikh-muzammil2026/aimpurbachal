"use client";

import React from "react";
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

// Strict Black & White (Ink-Friendly Monochrome) Full A5 Portrait Voucher Copy (148mm × 210mm)
function IncomeVoucherA5Copy({
  tx,
  copyType, // "office" | "client"
  formatBanglaNumber,
  parsePayerName,
}) {
  const { isStudent, displayName, subInfo } = resolveVoucherParty(
    tx,
    parsePayerName,
  );

  const isOffice = copyType === "office";
  const copyBadgeText = isOffice ? "অফিস কপি" : "স্টুডেন্ট / দাতা কপি";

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

  const verifyUrl = buildVerifyUrl(
    "voucher",
    tx.receiptNo || tx._id || "",
  );

  return (
    <section
      lang="bn"
      className={`income-voucher-a5-page ${
        isOffice
          ? "income-voucher-a5-page--office print:break-after-page"
          : "income-voucher-a5-page--client print:break-after-auto"
      } font-bornomala relative bg-white text-black box-border w-[148mm] max-w-full min-h-[210mm] p-[8mm] border border-neutral-300 shadow-sm print:border-0 print:shadow-none print:p-0 print:w-full print:min-h-[193mm] print:h-[193mm] flex flex-col`}
      style={{
        fontFamily: VOUCHER_FONT_FAMILY,
        color: "#000000",
        backgroundColor: "#ffffff",
        pageBreakAfter: isOffice ? "always" : "auto",
        breakAfter: isOffice ? "page" : "auto",
      }}
    >
      {/* Crisp Double Black Border Frame */}
      <div
        className="relative w-full flex-1 flex flex-col overflow-hidden bg-white"
        style={{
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
            padding: "4mm 4.5mm",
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
                width: "160px",
                height: "160px",
                opacity: 0.04,
                filter: "grayscale(100%)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolvedLogoSrc}
                alt=""
                width={160}
                height={160}
                loading="eager"
                decoding="sync"
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          {/* TOP & BODY CONTENT */}
          <div className="relative z-10 flex flex-col min-w-0">
            {/* Institutional Header (Logo + Institution Name/Address + Monochrome QR) */}
            <header
              className="pb-2 mb-2.5"
              style={{ borderBottom: "1.5px solid #000000" }}
            >
              <div className="flex items-center gap-2.5">
                {/* Left Grayscale Logo */}
                <div
                  className="shrink-0 flex items-center justify-center rounded-full overflow-hidden bg-white"
                  style={{
                    width: "44px",
                    height: "44px",
                    border: "1px solid #000000",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvedLogoSrc}
                    alt={`${siteConfig.name.short} Logo`}
                    width={40}
                    height={40}
                    loading="eager"
                    decoding="sync"
                    className="w-10 h-10 object-contain"
                    style={{ filter: "grayscale(100%)" }}
                  />
                </div>

                {/* Centered Institution Name & Address */}
                <div className="flex-1 min-w-0 text-center">
                  <h1
                    className="font-bold leading-snug"
                    style={{ fontSize: "15px", color: "#000000" }}
                  >
                    {institutionNameBn}
                  </h1>
                  <p
                    className="leading-snug mt-0.5"
                    style={{ fontSize: "9px", color: "#333333" }}
                  >
                    {addressBn}
                  </p>
                  {fundLabel ? (
                    <p
                      className="font-semibold leading-tight mt-0.5"
                      style={{ fontSize: "9px", color: "#000000" }}
                    >
                      {fundLabel}
                    </p>
                  ) : null}
                </div>

                {/* Right Monochrome Verification QR Code */}
                <div
                  className="shrink-0 flex items-center justify-center bg-white"
                  style={{
                    width: "44px",
                    height: "44px",
                    padding: "2px",
                    border: "1px solid #000000",
                  }}
                  title="Scan to verify voucher"
                >
                  <QRCodeSVG
                    value={verifyUrl}
                    size={38}
                    level="L"
                    fgColor="#000000"
                    bgColor="#ffffff"
                  />
                </div>
              </div>

              {/* Strict B&W Receipt Title & Copy Badge Row (White fill + Crisp Black Border) */}
              <div className="flex items-center justify-between gap-2 mt-2">
                <span
                  className="font-bold whitespace-nowrap"
                  style={{
                    fontSize: "10.5px",
                    color: "#000000",
                    backgroundColor: "#ffffff",
                    border: "1.25px solid #000000",
                    borderRadius: "3px",
                    padding: "2px 10px",
                  }}
                >
                  আদায় রসিদ
                </span>
                <span
                  className="font-bold whitespace-nowrap"
                  style={{
                    fontSize: "10px",
                    color: "#000000",
                    backgroundColor: "#ffffff",
                    border: "1px solid #000000",
                    borderRadius: "3px",
                    padding: "2px 9px",
                  }}
                >
                  {copyBadgeText}
                </span>
              </div>
            </header>

            {/* Clean 2-Column × 3-Row Metadata Box */}
            <section
              className="mb-3"
              style={{
                border: "1px solid #000000",
                backgroundColor: "#ffffff",
                padding: "5px 8px",
                fontSize: "10.5px",
              }}
            >
              {/* Row 1: রসিদ নং | তারিখ */}
              <div
                className="grid grid-cols-2 gap-2 pb-1 mb-1"
                style={{ borderBottom: "0.75px dotted #555555" }}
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

              {/* Row 2: নাম | মাস */}
              <div
                className="grid grid-cols-12 gap-2 pb-1 mb-1"
                style={{ borderBottom: "0.75px dotted #555555" }}
              >
                <div className="col-span-8 truncate">
                  <span style={{ color: "#333333" }}>নাম: </span>
                  <span className="font-bold text-black">{displayName}</span>
                </div>
                <div className="col-span-4 text-right truncate">
                  <span style={{ color: "#333333" }}>মাস: </span>
                  <span className="font-bold text-black">
                    {formatBanglaNumber(tx.month || "—")}
                  </span>
                </div>
              </div>

              {/* Row 3: আইডি ও শ্রেণি (or ধরন) | মাধ্যম */}
              <div className="grid grid-cols-12 gap-2 items-baseline">
                <div className="col-span-8 truncate">
                  <span style={{ color: "#333333" }}>
                    {isStudent ? "আইডি ও শ্রেণি: " : "ধরন: "}
                  </span>
                  <span className="font-bold text-black">{subInfo}</span>
                </div>
                <div className="col-span-4 text-right truncate">
                  <span style={{ color: "#333333" }}>মাধ্যম: </span>
                  <span className="font-bold text-black">
                    {paymentMethodLabel}
                  </span>
                </div>
              </div>
            </section>

            {/* Fee Items Table (Pure White Background, Crisp Black Borders) */}
            <section className="w-full min-w-0">
              <table
                className="w-full table-fixed border-collapse bg-white"
                style={{
                  fontSize: "10.5px",
                  border: "1px solid #000000",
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
                      borderBottom: "1.5px solid #000000",
                    }}
                  >
                    <th
                      className="text-center font-bold"
                      style={{
                        width: "11%",
                        border: "0.75px solid #000000",
                        borderBottom: "1.5px solid #000000",
                        padding: "4px 4px",
                      }}
                    >
                      ক্র.
                    </th>
                    <th
                      className="text-left font-bold"
                      style={{
                        width: "61%",
                        border: "0.75px solid #000000",
                        borderBottom: "1.5px solid #000000",
                        padding: "4px 6px",
                      }}
                    >
                      আয়ের খাত ও বিবরণ
                    </th>
                    <th
                      className="text-right font-bold"
                      style={{
                        width: "28%",
                        border: "0.75px solid #000000",
                        borderBottom: "1.5px solid #000000",
                        padding: "4px 6px",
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
                          padding: "4px 4px",
                        }}
                      >
                        {formatBanglaNumber(index + 1)}
                      </td>
                      <td
                        className="font-semibold break-words align-top"
                        style={{
                          border: "0.75px solid #000000",
                          padding: "4px 6px",
                        }}
                      >
                        {item.head}
                      </td>
                      <td
                        className="text-right font-bold whitespace-nowrap align-top"
                        style={{
                          border: "0.75px solid #000000",
                          padding: "4px 6px",
                        }}
                      >
                        ৳ {formatAmt(item.amount)}
                      </td>
                    </tr>
                  ))}

                  {discount > 0 && (
                    <>
                      <tr>
                        <td
                          colSpan="2"
                          className="text-right font-semibold"
                          style={{
                            border: "0.75px solid #000000",
                            padding: "3.5px 6px",
                            color: "#333333",
                          }}
                        >
                          মোট:
                        </td>
                        <td
                          className="text-right font-bold whitespace-nowrap"
                          style={{
                            border: "0.75px solid #000000",
                            padding: "3.5px 6px",
                          }}
                        >
                          ৳ {formatAmt(originalTotal)}
                        </td>
                      </tr>
                      <tr>
                        <td
                          colSpan="2"
                          className="text-right font-semibold"
                          style={{
                            border: "0.75px solid #000000",
                            padding: "3.5px 6px",
                            color: "#333333",
                          }}
                        >
                          ছাড় / ডিসকাউন্ট:
                        </td>
                        <td
                          className="text-right font-bold whitespace-nowrap"
                          style={{
                            border: "0.75px solid #000000",
                            padding: "3.5px 6px",
                          }}
                        >
                          - ৳ {formatAmt(discount)}
                        </td>
                      </tr>
                    </>
                  )}

                  {/* Bold Net Total Row (White Background + Crisp Double Top Border) */}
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
                        border: "1px solid #000000",
                        borderTop: "1.5px solid #000000",
                        padding: "5px 6px",
                        fontSize: "11px",
                      }}
                    >
                      সর্বমোট আদায়কৃত টাকা:
                    </td>
                    <td
                      className="text-right font-bold whitespace-nowrap"
                      style={{
                        border: "1px solid #000000",
                        borderTop: "1.5px solid #000000",
                        padding: "5px 6px",
                        fontSize: "11px",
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
          <div className="relative z-10 mt-auto pt-3 flex flex-col">
            {/* Amount in Words (কথায়) */}
            <div
              className="leading-snug"
              style={{
                fontSize: "10px",
                color: "#000000",
                border: "1px solid #000000",
                padding: "4px 7px",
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
              className="grid grid-cols-2 gap-10 text-center font-bold"
              style={{
                paddingTop: "32px",
                paddingBottom: "8px",
                fontSize: "10px",
                color: "#000000",
              }}
            >
              <div className="flex flex-col items-center">
                <div
                  className="w-full pt-1 leading-tight"
                  style={{ borderTop: "1px solid #000000" }}
                >
                  আদায়কারীর স্বাক্ষর
                </div>
              </div>

              <div className="flex flex-col items-center">
                <div
                  className="w-full pt-1 leading-tight"
                  style={{ borderTop: "1px solid #000000" }}
                >
                  অফিস সিল / অনুমোদন
                </div>
              </div>
            </div>

            {/* Monochrome Social & Contact Footer */}
            <PrintSocialFooter
              monochrome
              className="pt-1.5 border-t border-black"
              innerClassName="flex flex-wrap justify-center items-center gap-x-2 gap-y-0.5 text-[8px] font-semibold text-black leading-tight"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

// Two Separate A5 Portrait (148mm × 210mm) Strict Black & White Pages:
//   Page 1: অফিস কপি (Office Copy)
//   Page 2: স্টুডেন্ট / দাতা কপি (Student / Donor Copy)
export default function IncomeVoucherHtmlLayout({
  tx,
  formatBanglaNumber,
  parsePayerName,
}) {
  if (!tx) return null;

  return (
    <div
      className="income-voucher-a5-root voucher-print-root flex flex-col items-center gap-6 print:block print:gap-0 bg-transparent print:bg-white text-black mx-auto"
      style={{
        fontFamily: VOUCHER_FONT_FAMILY,
        color: "#000000",
      }}
    >
      {/* Page 1: Office Copy */}
      <IncomeVoucherA5Copy
        tx={tx}
        copyType="office"
        formatBanglaNumber={formatBanglaNumber}
        parsePayerName={parsePayerName}
      />

      {/* Screen-only page break indicator */}
      <div
        aria-hidden="true"
        className="income-voucher-page-divider print:hidden w-[148mm] max-w-full flex items-center gap-2 text-[10px] font-semibold text-neutral-500 select-none"
      >
        <div className="flex-1 border-t border-dashed border-neutral-400" />
        <span>পৃষ্ঠা ১ (অফিস কপি) • পৃষ্ঠা ২ (স্টুডেন্ট / দাতা কপি)</span>
        <div className="flex-1 border-t border-dashed border-neutral-400" />
      </div>

      {/* Page 2: Student / Donor Copy */}
      <IncomeVoucherA5Copy
        tx={tx}
        copyType="client"
        formatBanglaNumber={formatBanglaNumber}
        parsePayerName={parsePayerName}
      />
    </div>
  );
}
