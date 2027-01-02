"use client";

import React from "react";
import { Printer, Download, RefreshCw } from "lucide-react";
import { PDFDownloadLink } from "@react-pdf/renderer";
import IncomeVoucherPdfDocument from "@/components/print/IncomeVoucherPdfDocument";
import {
  buildIncomeSingleCopyPageStyle,
  useReliablePrint,
  waitForPrintImages,
} from "@/components/print/VoucherSharedParts";

export default function IncomeVoucherPdfActions({ tx, contentRef }) {
  const isClient = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const baseDocTitle = `Income-Voucher-${tx?.receiptNo || tx?._id || "Receipt"}`;

  const handleBeforePrint = React.useCallback(
    () => waitForPrintImages(contentRef?.current, 800),
    [contentRef],
  );

  const studentPageStyleBuilder = React.useCallback(
    (origin) => buildIncomeSingleCopyPageStyle("student", origin),
    [],
  );

  const officePageStyleBuilder = React.useCallback(
    (origin) => buildIncomeSingleCopyPageStyle("office", origin),
    [],
  );

  const handlePrintStudentCopy = useReliablePrint({
    contentRef,
    documentTitle: `${baseDocTitle}-Student-Copy`,
    pageStyleBuilder: studentPageStyleBuilder,
    onBeforePrint: handleBeforePrint,
  });

  const handlePrintOfficeCopy = useReliablePrint({
    contentRef,
    documentTitle: `${baseDocTitle}-Office-Copy`,
    pageStyleBuilder: officePageStyleBuilder,
    onBeforePrint: handleBeforePrint,
  });

  if (!tx) return null;

  const baseUrl =
    isClient && typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Separate Print: Student / Donor Copy (1/3 A4: 210mm × 98mm) */}
      <button
        type="button"
        onClick={() => {
          if (contentRef?.current) {
            handlePrintStudentCopy();
          } else {
            window.print();
          }
        }}
        className="px-3.5 py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
        title="শুধুমাত্র স্টুডেন্ট / দাতা কপি প্রিন্ট করুন (210mm × 98mm)"
      >
        <Printer className="w-4 h-4" /> স্টুডেন্ট / দাতা কপি প্রিন্ট
      </button>

      {/* Separate Print: Office Copy (1/3 A4: 210mm × 98mm) */}
      <button
        type="button"
        onClick={() => {
          if (contentRef?.current) {
            handlePrintOfficeCopy();
          } else {
            window.print();
          }
        }}
        className="px-3.5 py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
        title="শুধুমাত্র অফিস কপি প্রিন্ট করুন (210mm × 98mm)"
      >
        <Printer className="w-4 h-4" /> অফিস কপি প্রিন্ট
      </button>

      {/* Separate PDF Download: Student / Donor Copy */}
      {isClient && (
        <PDFDownloadLink
          document={
            <IncomeVoucherPdfDocument
              tx={tx}
              baseUrl={baseUrl}
              copyType="student"
            />
          }
          fileName={`${baseDocTitle}-Student-Copy.pdf`}
          className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
          title="শুধুমাত্র স্টুডেন্ট / দাতা কপি PDF ডাউনলোড করুন"
        >
          {({ loading }) =>
            loading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-700" />
                <span>তৈরি হচ্ছে...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 text-slate-800" />
                <span>স্টুডেন্ট PDF</span>
              </>
            )
          }
        </PDFDownloadLink>
      )}

      {/* Separate PDF Download: Office Copy */}
      {isClient && (
        <PDFDownloadLink
          document={
            <IncomeVoucherPdfDocument
              tx={tx}
              baseUrl={baseUrl}
              copyType="office"
            />
          }
          fileName={`${baseDocTitle}-Office-Copy.pdf`}
          className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
          title="শুধুমাত্র অফিস কপি PDF ডাউনলোড করুন"
        >
          {({ loading }) =>
            loading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-700" />
                <span>তৈরি হচ্ছে...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 text-slate-800" />
                <span>অফিস PDF</span>
              </>
            )
          }
        </PDFDownloadLink>
      )}
    </div>
  );
}
