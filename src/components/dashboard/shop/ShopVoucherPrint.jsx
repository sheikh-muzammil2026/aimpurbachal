"use client";

import React, { useCallback, useRef } from "react";
import { Printer, X } from "lucide-react";
import siteConfig from "@/config/siteConfig";
import PrintSocialFooter from "@/components/print/PrintSocialFooter";
import {
  amountToBanglaWords,
  buildVoucherPageStyle,
  usePreloadedLogoDataUrl,
  useReliablePrint,
  VOUCHER_FONT_FAMILY,
  waitForPrintImages,
} from "@/components/print/VoucherSharedParts";

const BUYER_TYPE_LABELS = {
  student: "শিক্ষার্থী (Student)",
  teacher: "শিক্ষক (Teacher)",
  other: "সাধারণ ক্রেতা (Other)",
};

const PAYMENT_STATUS_LABELS = {
  paid: "পরিশোধিত (PAID)",
  partial: "আংশিক (PARTIAL)",
  due: "বকেয়া (DUE)",
};

function formatAmount(val) {
  const num = Number(val) || 0;
  return num.toLocaleString("en-IN", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function formatVoucherDate(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function buildShopVoucherA5PageStyle(originOverride) {
  return buildVoucherPageStyle({
    size: "A5 portrait",
    margin: "8mm",
    origin: originOverride,
    extraCss: `
      @page {
        size: A5 portrait;
        margin: 8mm;
      }

      html,
      body {
        width: 100% !important;
        height: auto !important;
        min-height: 0 !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        color: #000000 !important;
        overflow: hidden !important;
      }

      body > div {
        display: block !important;
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        border: none !important;
        box-shadow: none !important;
        background: #ffffff !important;
        overflow: hidden !important;
      }

      .shop-voucher-a5-sheet {
        width: 100% !important;
        max-width: 100% !important;
        height: 193mm !important;
        min-height: 193mm !important;
        max-height: 193mm !important;
        margin: 0 !important;
        padding: 0 !important;
        border: none !important;
        box-shadow: none !important;
        box-sizing: border-box !important;
        background: #ffffff !important;
        color: #000000 !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        page-break-after: auto !important;
        break-after: auto !important;
        overflow: hidden !important;
      }
    `,
  });
}

// Strict Black & White Single A5 Portrait Shop Voucher (148mm × 210mm)
export function ShopVoucherA5Sheet({ voucher }) {
  const logoSrc =
    siteConfig.assets?.logo || siteConfig.branding?.iconLogo || "";
  const resolvedLogoSrc = usePreloadedLogoDataUrl(logoSrc);

  if (!voucher) return null;

  const institutionNameBn =
    siteConfig.name?.headerBn ||
    siteConfig.name?.bn ||
    siteConfig.name?.en ||
    "AIM Purbachal";
  const addressBn =
    siteConfig.address?.bn || siteConfig.contact?.addressBn || "";

  const items = Array.isArray(voucher.items) ? voucher.items : [];
  const subtotal = Number(voucher.subtotal) || 0;
  const discount = Number(voucher.discount) || 0;
  const totalAmount = Number(voucher.totalAmount) || 0;
  const paidAmount = Number(voucher.paidAmount) || 0;
  const dueAmount = Number(voucher.dueAmount) || 0;
  const statusKey = String(voucher.paymentStatus || "paid").toLowerCase();
  const statusLabel = PAYMENT_STATUS_LABELS[statusKey] || "PAID";
  const buyerTypeLabel =
    BUYER_TYPE_LABELS[String(voucher.buyerType || "other").toLowerCase()] ||
    BUYER_TYPE_LABELS.other;

  return (
    <div
      lang="bn"
      className="shop-voucher-a5-sheet voucher-print-root font-bornomala relative bg-white text-black box-border flex flex-col justify-between w-[148mm] max-w-full min-h-[210mm] mx-auto p-[8mm] print:p-0 print:w-full print:min-h-[193mm] print:h-[193mm]"
      style={{
        fontFamily: VOUCHER_FONT_FAMILY,
        color: "#000000",
        backgroundColor: "#ffffff",
      }}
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
          className="w-full flex-1 flex flex-col justify-between bg-white box-border relative overflow-hidden"
          style={{
            border: "0.75px solid #000000",
            padding: "3.5mm 4mm",
            backgroundColor: "#ffffff",
          }}
        >
          {/* Subtle Grayscale Watermark */}
          {resolvedLogoSrc && (
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0"
              style={{ opacity: 0.04, filter: "grayscale(100%)" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolvedLogoSrc}
                alt=""
                width={170}
                height={170}
                loading="eager"
                decoding="sync"
                className="w-[170px] h-[170px] object-contain"
              />
            </div>
          )}

          {/* Top + Middle Body */}
          <div className="relative z-10 flex flex-col min-w-0">
            {/* 1. Header */}
            <header
              className="pb-2 mb-2"
              style={{ borderBottom: "1.5px solid #000000" }}
            >
              <div className="flex items-center gap-2.5">
                {resolvedLogoSrc && (
                  <div
                    className="shrink-0 flex items-center justify-center rounded-full overflow-hidden bg-white"
                    style={{
                      width: "40px",
                      height: "40px",
                      border: "1px solid #000000",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolvedLogoSrc}
                      alt="Logo"
                      width={36}
                      height={36}
                      loading="eager"
                      decoding="sync"
                      className="w-9 h-9 object-contain"
                      style={{ filter: "grayscale(100%)" }}
                    />
                  </div>
                )}

                <div className="flex-1 min-w-0 text-center">
                  <h1
                    className="font-bold leading-snug"
                    style={{ fontSize: "14px", color: "#000000" }}
                  >
                    {institutionNameBn}
                  </h1>
                  <p
                    className="font-bold leading-tight mt-0.5"
                    style={{ fontSize: "10.5px", color: "#000000" }}
                  >
                    AIM Shop — অভ্যন্তরীণ বুক ও স্টেশনারি শপ
                  </p>
                  {addressBn && (
                    <p
                      className="leading-tight mt-0.5"
                      style={{ fontSize: "8.5px", color: "#333333" }}
                    >
                      {addressBn}
                    </p>
                  )}
                </div>
              </div>

              {/* Title & Payment Status Strip (Strict B&W) */}
              <div className="flex items-center justify-between gap-2 mt-2">
                <span
                  className="font-bold whitespace-nowrap"
                  style={{
                    fontSize: "10px",
                    color: "#000000",
                    backgroundColor: "#ffffff",
                    border: "1.25px solid #000000",
                    borderRadius: "3px",
                    padding: "1.5px 9px",
                  }}
                >
                  বিক্রয় ভাউচার / Sales Voucher
                </span>
                <span
                  className="font-bold whitespace-nowrap font-ubuntu"
                  style={{
                    fontSize: "9px",
                    color: "#000000",
                    backgroundColor: "#ffffff",
                    border: "1px solid #000000",
                    borderRadius: "3px",
                    padding: "1.5px 8px",
                  }}
                >
                  {statusLabel}
                </span>
              </div>
            </header>

            {/* 2. Voucher & Buyer Metadata */}
            <section
              className="mb-2.5"
              style={{
                border: "1px solid #000000",
                backgroundColor: "#ffffff",
                padding: "4px 7px",
                fontSize: "10px",
              }}
            >
              <div
                className="grid grid-cols-2 gap-2 pb-1 mb-1"
                style={{ borderBottom: "0.75px dotted #555555" }}
              >
                <div className="truncate">
                  <span style={{ color: "#333333" }}>ভাউচার নং: </span>
                  <span className="font-mono font-bold text-black">
                    {voucher.voucherNo || "—"}
                  </span>
                </div>
                <div className="text-right truncate">
                  <span style={{ color: "#333333" }}>তারিখ: </span>
                  <span className="font-bold text-black font-ubuntu">
                    {formatVoucherDate(voucher.date)}
                  </span>
                </div>
              </div>

              <div
                className="grid grid-cols-12 gap-2 pb-1 mb-1"
                style={{ borderBottom: "0.75px dotted #555555" }}
              >
                <div className="col-span-7 truncate">
                  <span style={{ color: "#333333" }}>ক্রেতার নাম: </span>
                  <span className="font-bold text-black">
                    {voucher.buyerName || "সাধারণ ক্রেতা"}
                  </span>
                </div>
                <div className="col-span-5 text-right truncate">
                  <span style={{ color: "#333333" }}>ধরন: </span>
                  <span className="font-bold text-black">{buyerTypeLabel}</span>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-7 truncate">
                  <span style={{ color: "#333333" }}>ফোন: </span>
                  <span className="font-bold text-black font-ubuntu">
                    {voucher.buyerPhone || "—"}
                  </span>
                </div>
                <div className="col-span-5 text-right truncate">
                  <span style={{ color: "#333333" }}>প্রস্তুতকারী: </span>
                  <span className="font-bold text-black">
                    {voucher.createdBy || "Admin"}
                  </span>
                </div>
              </div>
            </section>

            {/* 3. Itemized Sales Table (Strict B&W) */}
            <section className="w-full min-w-0">
              <table
                className="w-full table-fixed border-collapse bg-white text-black"
                style={{
                  fontSize: "9.8px",
                  border: "1px solid #000000",
                  backgroundColor: "#ffffff",
                  color: "#000000",
                }}
              >
                <thead>
                  <tr
                    className="bg-white text-black font-bold"
                    style={{ borderBottom: "1.5px solid #000000" }}
                  >
                    <th
                      className="text-center font-bold"
                      style={{
                        width: "8%",
                        border: "0.75px solid #000000",
                        borderBottom: "1.5px solid #000000",
                        padding: "3.5px 3px",
                      }}
                    >
                      ক্র.
                    </th>
                    <th
                      className="text-left font-bold"
                      style={{
                        width: "44%",
                        border: "0.75px solid #000000",
                        borderBottom: "1.5px solid #000000",
                        padding: "3.5px 5px",
                      }}
                    >
                      পণ্যের বিবরণ (Product)
                    </th>
                    <th
                      className="text-center font-bold"
                      style={{
                        width: "14%",
                        border: "0.75px solid #000000",
                        borderBottom: "1.5px solid #000000",
                        padding: "3.5px 3px",
                      }}
                    >
                      পরিমাণ
                    </th>
                    <th
                      className="text-right font-bold"
                      style={{
                        width: "16%",
                        border: "0.75px solid #000000",
                        borderBottom: "1.5px solid #000000",
                        padding: "3.5px 4px",
                      }}
                    >
                      দর (Rate)
                    </th>
                    <th
                      className="text-right font-bold"
                      style={{
                        width: "18%",
                        border: "0.75px solid #000000",
                        borderBottom: "1.5px solid #000000",
                        padding: "3.5px 5px",
                      }}
                    >
                      টাকা
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={idx}>
                      <td
                        className="text-center align-top font-ubuntu"
                        style={{
                          border: "0.75px solid #000000",
                          padding: "3.5px 3px",
                        }}
                      >
                        {idx + 1}
                      </td>
                      <td
                        className="font-semibold break-words align-top"
                        style={{
                          border: "0.75px solid #000000",
                          padding: "3.5px 5px",
                        }}
                      >
                        {item.productName}
                      </td>
                      <td
                        className="text-center align-top whitespace-nowrap font-ubuntu"
                        style={{
                          border: "0.75px solid #000000",
                          padding: "3.5px 3px",
                        }}
                      >
                        {item.qty} {item.unit || "pcs"}
                      </td>
                      <td
                        className="text-right align-top whitespace-nowrap font-ubuntu"
                        style={{
                          border: "0.75px solid #000000",
                          padding: "3.5px 4px",
                        }}
                      >
                        ৳ {formatAmount(item.sellPrice)}
                      </td>
                      <td
                        className="text-right font-bold align-top whitespace-nowrap font-ubuntu"
                        style={{
                          border: "0.75px solid #000000",
                          padding: "3.5px 5px",
                        }}
                      >
                        ৳ {formatAmount(item.subtotal)}
                      </td>
                    </tr>
                  ))}

                  {/* Totals Block */}
                  <tr>
                    <td
                      colSpan={4}
                      className="text-right font-semibold"
                      style={{
                        border: "0.75px solid #000000",
                        borderTop: "1.5px solid #000000",
                        padding: "3px 5px",
                        color: "#333333",
                      }}
                    >
                      উপমোট (Subtotal):
                    </td>
                    <td
                      className="text-right font-bold whitespace-nowrap font-ubuntu"
                      style={{
                        border: "0.75px solid #000000",
                        borderTop: "1.5px solid #000000",
                        padding: "3px 5px",
                      }}
                    >
                      ৳ {formatAmount(subtotal)}
                    </td>
                  </tr>

                  {discount > 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="text-right font-semibold"
                        style={{
                          border: "0.75px solid #000000",
                          padding: "3px 5px",
                          color: "#333333",
                        }}
                      >
                        ছাড় (Discount):
                      </td>
                      <td
                        className="text-right font-bold whitespace-nowrap font-ubuntu"
                        style={{
                          border: "0.75px solid #000000",
                          padding: "3px 5px",
                        }}
                      >
                        - ৳ {formatAmount(discount)}
                      </td>
                    </tr>
                  )}

                  <tr className="font-bold bg-white text-black">
                    <td
                      colSpan={4}
                      className="text-right font-bold"
                      style={{
                        border: "1px solid #000000",
                        borderTop: "1.25px solid #000000",
                        padding: "3.5px 5px",
                        fontSize: "10.5px",
                      }}
                    >
                      সর্বমোট (Total):
                    </td>
                    <td
                      className="text-right font-bold whitespace-nowrap font-ubuntu"
                      style={{
                        border: "1px solid #000000",
                        borderTop: "1.25px solid #000000",
                        padding: "3.5px 5px",
                        fontSize: "10.5px",
                      }}
                    >
                      ৳ {formatAmount(totalAmount)}
                    </td>
                  </tr>

                  <tr>
                    <td
                      colSpan={4}
                      className="text-right font-semibold"
                      style={{
                        border: "0.75px solid #000000",
                        padding: "3px 5px",
                      }}
                    >
                      পরিশোধিত (Paid):
                    </td>
                    <td
                      className="text-right font-bold whitespace-nowrap font-ubuntu"
                      style={{
                        border: "0.75px solid #000000",
                        padding: "3px 5px",
                      }}
                    >
                      ৳ {formatAmount(paidAmount)}
                    </td>
                  </tr>

                  <tr>
                    <td
                      colSpan={4}
                      className="text-right font-bold"
                      style={{
                        border: "0.75px solid #000000",
                        padding: "3px 5px",
                      }}
                    >
                      বকেয়া (Due):
                    </td>
                    <td
                      className="text-right font-bold whitespace-nowrap font-ubuntu"
                      style={{
                        border: "0.75px solid #000000",
                        padding: "3px 5px",
                      }}
                    >
                      ৳ {formatAmount(dueAmount)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>
          </div>

          {/* Bottom Block: Words + Note + Signatures + Footer */}
          <div className="relative z-10 mt-auto pt-2 flex flex-col">
            <div
              className="leading-snug"
              style={{
                fontSize: "9.5px",
                color: "#000000",
                border: "1px solid #000000",
                padding: "3.5px 6px",
                backgroundColor: "#ffffff",
              }}
            >
              <span className="font-bold">কথায়: </span>
              <span className="font-semibold">
                {amountToBanglaWords(totalAmount)}।
              </span>
            </div>

            {voucher.note ? (
              <div
                className="mt-1.5 leading-snug break-words"
                style={{
                  fontSize: "9px",
                  color: "#000000",
                  border: "0.75px dotted #000000",
                  padding: "3px 6px",
                  backgroundColor: "#ffffff",
                }}
              >
                <span className="font-bold">মন্তব্য (Note): </span>
                <span style={{ color: "#333333" }}>{voucher.note}</span>
              </div>
            ) : null}

            {/* Signatures */}
            <div
              className="grid grid-cols-2 gap-10 text-center font-bold"
              style={{
                paddingTop: "26px",
                paddingBottom: "6px",
                fontSize: "9.5px",
                color: "#000000",
              }}
            >
              <div className="flex flex-col items-center">
                <div
                  className="w-full pt-1 leading-tight"
                  style={{ borderTop: "1px solid #000000" }}
                >
                  প্রস্তুতকারী (Prepared By)
                </div>
              </div>

              <div className="flex flex-col items-center">
                <div
                  className="w-full pt-1 leading-tight"
                  style={{ borderTop: "1px solid #000000" }}
                >
                  ক্রেতার স্বাক্ষর (Buyer)
                </div>
              </div>
            </div>

            <PrintSocialFooter
              monochrome
              className="pt-1 border-t border-black"
              innerClassName="flex flex-wrap justify-center items-center gap-x-2 gap-y-0.5 text-[7.8px] font-semibold text-black leading-tight"
              englishDigits
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// Reusable Modal Wrapper with A5 B&W Print Preview & react-to-print Action
export default function ShopVoucherPrintModal({
  voucher,
  onClose,
  title = "AIM Shop Voucher Preview (A5 B&W)",
}) {
  const printRef = useRef(null);

  const handleBeforePrint = useCallback(
    () => waitForPrintImages(printRef?.current, 800),
    [],
  );

  const handlePrint = useReliablePrint({
    contentRef: printRef,
    documentTitle: `Shop-Voucher-${voucher?.voucherNo || voucher?._id || "Invoice"}`,
    pageStyleBuilder: buildShopVoucherA5PageStyle,
    onBeforePrint: handleBeforePrint,
  });

  if (!voucher) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-surface-card border border-border-soft rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-primary text-white flex items-center justify-between gap-2 shrink-0">
          <div>
            <h3 className="text-sm sm:text-base font-black">{title}</h3>
            <p className="text-[11px] text-border-soft font-mono">
              {voucher.voucherNo} • A5 Portrait (148mm × 210mm) Black &amp; White
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            title="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable A5 Preview */}
        <div className="p-4 sm:p-5 overflow-auto flex-1 bg-slate-100 flex justify-center">
          <div
            ref={printRef}
            className="bg-white border border-slate-300 shadow-md inline-block h-fit"
          >
            <ShopVoucherA5Sheet voucher={voucher} />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 border-t border-border-soft bg-surface-subtle flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-border-soft text-xs font-bold text-text-body hover:bg-surface-tint cursor-pointer"
          >
            বন্ধ করুন
          </button>
          <button
            type="button"
            onClick={() => handlePrint()}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
          >
            <Printer className="w-4 h-4" />
            প্রিন্ট ভাউচার (A5 B&amp;W)
          </button>
        </div>
      </div>
    </div>
  );
}
