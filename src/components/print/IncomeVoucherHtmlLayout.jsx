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

// Pure Black & White (Monochrome) 148.5mm × 105mm Slot containing a 90° Clockwise
// Rotated Portrait Voucher Card (98mm × 141mm pre-rotation => 141mm × 98mm flat):
//   - Header (Logo, Institution Name, Copy Badge) sits on the RIGHT edge
//   - Body (Metadata & Fee Table) flows vertically across the middle
//   - Footer (Amount in Words, Signatures, Contact Info) sits on the LEFT edge
function VoucherMonochromeCopy({
  tx,
  copyType, // "office" | "client"
  isLeftSlot = false,
  formatBanglaNumber,
  parsePayerName,
}) {
  const { isStudent, displayName, subInfo } = resolveVoucherParty(
    tx,
    parsePayerName,
  );

  const copyBadgeText =
    copyType === "office" ? "অফিস কপি" : "স্টুডেন্ট / দাতা কপি";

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

  const paymentMethodLabel =
    PAYMENT_METHOD_BN[tx.paymentMethod] || tx.paymentMethod || "নগদ";

  const formatAmt = (val) =>
    formatBanglaNumber(Number(val || 0).toLocaleString("bn-BD"));

  const isLeftCopy = isLeftSlot;
  const verifyUrl = buildVerifyUrl(
    "voucher",
    tx.receiptNo || tx._id || "",
  );

  return (
    <div
      className="income-voucher-strip font-bornomala relative bg-white text-black box-border overflow-hidden"
      style={{
        width: "148.5mm",
        maxWidth: "148.5mm",
        height: "105mm",
        maxHeight: "105mm",
        paddingTop: "3.5mm",
        paddingBottom: "3.5mm",
        paddingLeft: isLeftCopy ? "3.5mm" : "4mm",
        paddingRight: isLeftCopy ? "4mm" : "3.5mm",
        fontFamily: VOUCHER_FONT_FAMILY,
        lineHeight: 1.24,
        color: "#000000",
        backgroundColor: "#ffffff",
      }}
    >
      {/* Exact 141mm × 98mm Padded Inner Anchor Box */}
      <div
        className="income-voucher-slot-inner relative overflow-hidden bg-white"
        style={{
          width: "141mm",
          height: "98mm",
          boxSizing: "border-box",
        }}
      >
        {/* 90° Clockwise Rotated Portrait Voucher Card (98mm × 141mm => 141mm × 98mm on sheet) */}
        <div
          className="income-voucher-rotated-card bg-white text-black box-border overflow-hidden"
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width: "98mm",
            height: "141mm",
            transform: "translate(-50%, -50%) rotate(90deg)",
            transformOrigin: "center center",
            fontFamily: VOUCHER_FONT_FAMILY,
            color: "#000000",
            backgroundColor: "#ffffff",
          }}
        >
          {/* Crisp Double Black Border Frame */}
          <div
            className="relative w-full h-full flex flex-col overflow-hidden bg-white"
            style={{
              border: "1.5px solid #000000",
              padding: "1.5px",
              boxSizing: "border-box",
            }}
          >
            <div
              className="relative flex-1 flex flex-col justify-between overflow-hidden bg-white"
              style={{
                border: "0.5px solid #000000",
                padding: "2.2mm 2.5mm",
                boxSizing: "border-box",
              }}
            >
              {/* High-Contrast Grayscale Watermark */}
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0"
              >
                <div
                  className="relative flex items-center justify-center"
                  style={{
                    width: "88px",
                    height: "88px",
                    opacity: 0.05,
                    filter: "grayscale(100%)",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvedLogoSrc}
                    alt=""
                    width={88}
                    height={88}
                    loading="eager"
                    decoding="sync"
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>

              {/* TOP (RIGHT EDGE ON FLAT SHEET) + MIDDLE CONTENT */}
              <div className="relative z-10 flex flex-col min-w-0">
                {/* Compact Portrait Header (Sits on RIGHT edge after 90° clockwise rotation) */}
                <header
                  className="pb-1.5 mb-1.5"
                  style={{ borderBottom: "1px solid #000000" }}
                >
                  <div className="flex items-center gap-2">
                    {/* Left Grayscale Logo */}
                    <div
                      className="shrink-0 flex items-center justify-center rounded-full overflow-hidden bg-white"
                      style={{
                        width: "26px",
                        height: "26px",
                        border: "1px solid #000000",
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolvedLogoSrc}
                        alt={`${siteConfig.name.short} Logo`}
                        width={24}
                        height={24}
                        loading="eager"
                        decoding="sync"
                        className="w-6 h-6 object-contain"
                        style={{ filter: "grayscale(100%)" }}
                      />
                    </div>

                    {/* Centered Institution Name & Address */}
                    <div className="flex-1 min-w-0 text-center">
                      <h1
                        className="font-bold leading-tight truncate"
                        style={{ fontSize: "11.5px", color: "#000000" }}
                      >
                        {institutionNameBn}
                      </h1>
                      <p
                        className="leading-tight truncate"
                        style={{ fontSize: "7.5px", color: "#333333" }}
                      >
                        {addressBn}
                      </p>
                    </div>

                    {/* Right Monochrome Verification QR Code (Balanced with 26px Left Logo) */}
                    <div
                      className="shrink-0 flex items-center justify-center bg-white"
                      style={{
                        width: "26px",
                        height: "26px",
                        padding: "1px",
                        border: "0.75px solid #000000",
                      }}
                      title="Scan to verify voucher"
                    >
                      <QRCodeSVG
                        value={verifyUrl}
                        size={22}
                        level="L"
                        fgColor="#000000"
                        bgColor="#ffffff"
                      />
                    </div>
                  </div>

                  {/* Receipt Title & Monochrome Copy Badge Strip */}
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <span
                      className="font-bold rounded whitespace-nowrap"
                      style={{
                        fontSize: "8px",
                        color: "#ffffff",
                        backgroundColor: "#000000",
                        padding: "1px 7px",
                      }}
                    >
                      আদায় রসিদ
                    </span>
                    <span
                      className="font-bold whitespace-nowrap rounded"
                      style={{
                        fontSize: "8px",
                        color: "#000000",
                        backgroundColor: "#f3f4f6",
                        border: "1px solid #000000",
                        padding: "1px 6px",
                      }}
                    >
                      {copyBadgeText}
                    </span>
                  </div>
                </header>

                {/* Clean 2-Column × 3-Row Metadata Grid (Fits 92mm width without crowding) */}
                <section
                  className="mb-1.5"
                  style={{
                    border: "0.75px solid #000000",
                    backgroundColor: "#ffffff",
                    padding: "3px 5px",
                    fontSize: "8.2px",
                  }}
                >
                  {/* Row 1: রসিদ নং | তারিখ */}
                  <div
                    className="grid grid-cols-2 gap-1 pb-0.5 mb-0.5"
                    style={{ borderBottom: "0.5px dashed #555555" }}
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
                    className="grid grid-cols-12 gap-1 pb-0.5 mb-0.5"
                    style={{ borderBottom: "0.5px dashed #555555" }}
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
                  <div className="grid grid-cols-12 gap-1 items-baseline">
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

                {/* Fee Items Table */}
                <section className="w-full min-w-0">
                  <table
                    className="w-full table-fixed border-collapse bg-white"
                    style={{
                      fontSize: "8.6px",
                      border: "1px solid #000000",
                      color: "#000000",
                    }}
                  >
                    <thead>
                      <tr
                        className="font-bold"
                        style={{
                          backgroundColor: "#f3f4f6",
                          color: "#000000",
                        }}
                      >
                        <th
                          className="text-center font-bold"
                          style={{
                            width: "10%",
                            border: "0.75px solid #000000",
                            padding: "2.5px 3px",
                          }}
                        >
                          ক্র.
                        </th>
                        <th
                          className="text-left font-bold"
                          style={{
                            width: "62%",
                            border: "0.75px solid #000000",
                            padding: "2.5px 4px",
                          }}
                        >
                          আয়ের খাত ও বিবরণ
                        </th>
                        <th
                          className="text-right font-bold"
                          style={{
                            width: "28%",
                            border: "0.75px solid #000000",
                            padding: "2.5px 4px",
                          }}
                        >
                          টাকা
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayItems.slice(0, 8).map((item, index) => (
                        <tr key={index}>
                          <td
                            className="text-center align-top"
                            style={{
                              border: "0.75px solid #000000",
                              padding: "2.5px 3px",
                            }}
                          >
                            {formatBanglaNumber(index + 1)}
                          </td>
                          <td
                            className="font-semibold truncate align-top"
                            style={{
                              border: "0.75px solid #000000",
                              padding: "2.5px 4px",
                            }}
                          >
                            {item.head}
                          </td>
                          <td
                            className="text-right font-bold whitespace-nowrap align-top"
                            style={{
                              border: "0.75px solid #000000",
                              padding: "2.5px 4px",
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
                                padding: "2px 4px",
                                color: "#333333",
                              }}
                            >
                              মোট:
                            </td>
                            <td
                              className="text-right font-bold whitespace-nowrap"
                              style={{
                                border: "0.75px solid #000000",
                                padding: "2px 4px",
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
                                padding: "2px 4px",
                                color: "#333333",
                              }}
                            >
                              ছাড় / ডিসকাউন্ট:
                            </td>
                            <td
                              className="text-right font-bold whitespace-nowrap"
                              style={{
                                border: "0.75px solid #000000",
                                padding: "2px 4px",
                              }}
                            >
                              - ৳ {formatAmt(discount)}
                            </td>
                          </tr>
                        </>
                      )}

                      {/* Bold Net Total Row */}
                      <tr
                        className="font-bold"
                        style={{
                          backgroundColor: "#f3f4f6",
                          color: "#000000",
                        }}
                      >
                        <td
                          colSpan="2"
                          className="text-right font-bold"
                          style={{
                            border: "1px solid #000000",
                            padding: "3px 4px",
                            fontSize: "9px",
                          }}
                        >
                          সর্বমোট আদায়কৃত টাকা:
                        </td>
                        <td
                          className="text-right font-bold whitespace-nowrap"
                          style={{
                            border: "1px solid #000000",
                            padding: "3px 4px",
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

              {/* BOTTOM (LEFT EDGE ON FLAT SHEET): Amount in Words + Signatures + Monochrome Footer */}
              <div className="relative z-10 mt-auto flex flex-col">
                {/* Amount in Words (কথায়) — Wraps cleanly in 92mm width */}
                <div
                  className="mt-1.5 leading-snug"
                  style={{
                    fontSize: "8px",
                    color: "#000000",
                    border: "0.75px solid #000000",
                    padding: "2.5px 5px",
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
                  className="grid grid-cols-2 gap-6 text-center font-bold"
                  style={{
                    paddingTop: "22px",
                    paddingBottom: "4px",
                    fontSize: "8px",
                    color: "#000000",
                  }}
                >
                  <div className="flex flex-col items-center">
                    <div
                      className="w-full pt-0.5 leading-tight"
                      style={{ borderTop: "1px solid #000000" }}
                    >
                      আদায়কারীর স্বাক্ষর
                    </div>
                  </div>

                  <div className="flex flex-col items-center">
                    <div
                      className="w-full pt-0.5 leading-tight"
                      style={{ borderTop: "1px solid #000000" }}
                    >
                      অফিস সিল / অনুমোদন
                    </div>
                  </div>
                </div>

                {/* Compact Monochrome Social & Contact Footer */}
                <PrintSocialFooter
                  monochrome
                  className="pt-1 border-t border-black"
                  innerClassName="flex flex-wrap justify-center items-center gap-x-1.5 gap-y-0.5 text-[6.4px] font-semibold text-black leading-tight"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Paper-Saving A4 Landscape (297mm × 210mm) Pure Black & White Monochrome Layout:
// Top Half (297mm × 105mm):
//   Top-Left  (148.5mm × 105mm) = স্টুডেন্ট / দাতা কপি (Student / Donor Copy — BOTTOM when held upright; rotated 90° clockwise: Header on RIGHT, Footer on LEFT)
//   Top-Right (148.5mm × 105mm) = অফিস কপি (Office Copy — TOP when held upright; rotated 90° clockwise: Header on RIGHT, Footer on LEFT)
// Bottom Half (297mm × 105mm):
//   Completely blank white space so the A4 sheet can be rotated 180° for a 2nd student/donor
export default function IncomeVoucherHtmlLayout({
  tx,
  formatBanglaNumber,
  parsePayerName,
}) {
  if (!tx) return null;

  return (
    <div
      className="income-voucher-a4-landscape-sheet voucher-print-root relative bg-white mx-auto box-border overflow-hidden"
      style={{
        width: "297mm",
        maxWidth: "297mm",
        height: "210mm",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#ffffff",
        color: "#000000",
        fontFamily: VOUCHER_FONT_FAMILY,
      }}
    >
      {/* TOP HALF (297mm × 105mm): Active Dual-Copy Monochrome Voucher (Each copy rotated 90° CW) */}
      <div
        className="income-voucher-top-half relative box-border overflow-hidden shrink-0"
        style={{
          width: "297mm",
          height: "105mm",
          display: "grid",
          gridTemplateColumns: "148.5mm 148.5mm",
        }}
      >
        {/* Top-Left (148.5mm × 105mm): Student / Donor Copy (BOTTOM when held upright) */}
        <VoucherMonochromeCopy
          tx={tx}
          copyType="client"
          isLeftSlot={true}
          formatBanglaNumber={formatBanglaNumber}
          parsePayerName={parsePayerName}
        />

        {/* Vertical Dashed Scissor Line along 148.5mm Center Seam */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 z-20 flex items-center justify-center"
          style={{
            left: "148.5mm",
            transform: "translateX(-50%)",
            borderLeft: "1px dashed #475569",
          }}
        >
          <span
            className="bg-white rounded-full w-4 h-4 flex items-center justify-center text-[8.5px] -ml-[1px]"
            style={{ border: "1px solid #475569", color: "#000000" }}
          >
            ✂
          </span>
        </div>

        {/* Top-Right (148.5mm × 105mm): Office Copy (TOP when held upright) */}
        <VoucherMonochromeCopy
          tx={tx}
          copyType="office"
          isLeftSlot={false}
          formatBanglaNumber={formatBanglaNumber}
          parsePayerName={parsePayerName}
        />

        {/* Horizontal Dashed Scissor Line along 105mm Midpoint */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 bottom-0 z-20 flex items-center justify-end pr-5"
          style={{
            borderBottom: "1px dashed #475569",
          }}
        >
          <span
            className="bg-white rounded-full w-4 h-4 flex items-center justify-center text-[8.5px] translate-y-1/2"
            style={{ border: "1px solid #475569", color: "#000000" }}
          >
            ✂
          </span>
        </div>
      </div>

      {/* BOTTOM HALF (297mm × 105mm): Blank Reusable Slot in Print */}
      <div
        className="income-voucher-bottom-blank bg-white shrink-0 flex items-center justify-center"
        style={{
          width: "297mm",
          height: "105mm",
          backgroundColor: "#ffffff",
        }}
      >
        <div className="income-blank-preview-note print:hidden border border-dashed border-neutral-400 rounded-xl px-6 py-4 text-center text-neutral-500 text-xs font-semibold select-none">
          ২য় ভাউচারের জন্য খালি অংশ (কাগজ ১৮০° ঘুরিয়ে পুনরায় প্রিন্টযোগ্য)
        </div>
      </div>
    </div>
  );
}
