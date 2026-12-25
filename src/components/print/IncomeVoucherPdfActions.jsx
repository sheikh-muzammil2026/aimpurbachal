"use client";

import React from "react";
import { Printer, Download, RefreshCw } from "lucide-react";
import { PDFDownloadLink } from "@react-pdf/renderer";
import IncomeVoucherPdfDocument from "@/components/print/IncomeVoucherPdfDocument";
import {
  buildIncomeA5PortraitPageStyle,
  useReliablePrint,
  waitForPrintImages,
} from "@/components/print/VoucherSharedParts";

export default function IncomeVoucherPdfActions({ tx, contentRef }) {
  const isClient = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const documentTitle = `Income-Voucher-${tx?.receiptNo || tx?._id || "Receipt"}`;

  const handleBeforePrint = React.useCallback(
    () => waitForPrintImages(contentRef?.current, 800),
    [contentRef],
  );

  const handlePrintIncomeVoucher = useReliablePrint({
    contentRef,
    documentTitle,
    pageStyleBuilder: buildIncomeA5PortraitPageStyle,
    onBeforePrint: handleBeforePrint,
  });

  if (!tx) return null;

  const baseUrl =
    isClient && typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Primary Print Action via react-to-print (2 Separate A5 Portrait B&W Pages: Office Copy + Student/Donor Copy) */}
      <button
        type="button"
        onClick={() => {
          if (contentRef?.current) {
            handlePrintIncomeVoucher();
          } else {
            window.print();
          }
        }}
        className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
        title="A5 Portrait (২ পৃষ্ঠা সাদা-কালো: পৃষ্ঠা ১ অফিস কপি ও পৃষ্ঠা ২ স্টুডেন্ট/দাতা কপি) প্রিন্ট করুন"
      >
        <Printer className="w-4 h-4" /> প্রিন্ট রসিদ (A5 B&amp;W — ২ কপি)
      </button>

      {/* Secondary Direct PDF Download using @react-pdf/renderer (2-page A5 Portrait B&W) */}
      {isClient && (
        <PDFDownloadLink
          document={<IncomeVoucherPdfDocument tx={tx} baseUrl={baseUrl} />}
          fileName={`${documentTitle}.pdf`}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
          title="A5 Portrait সাদা-কালো ২ কপি PDF ডাউনলোড করুন"
        >
          {({ loading }) =>
            loading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-700" />
                <span>PDF তৈরি হচ্ছে...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 text-slate-800" />
                <span>PDF ডাউনলোড (A5)</span>
              </>
            )
          }
        </PDFDownloadLink>
      )}
    </div>
  );
}
