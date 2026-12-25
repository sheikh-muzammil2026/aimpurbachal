"use client";

import React from "react";
import { Printer, Download } from "lucide-react";
import {
  buildExpenseA5PortraitPageStyle,
  useReliablePrint,
  waitForPrintImages,
} from "@/components/dashboard/finance/VoucherSharedParts";

export default function ExpenseVoucherPdfActions({ tx, contentRef }) {
  const documentTitle = `Expense-Voucher-${tx?.voucherNo || tx?._id || "Voucher"}`;

  const handleBeforePrint = React.useCallback(
    () => waitForPrintImages(contentRef?.current, 800),
    [contentRef],
  );

  const handlePrintExpenseVoucher = useReliablePrint({
    contentRef,
    documentTitle,
    pageStyleBuilder: buildExpenseA5PortraitPageStyle,
    onBeforePrint: handleBeforePrint,
  });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => handlePrintExpenseVoucher()}
        className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
        title="A5 Portrait সাদা-কালো সাইজে ব্যয় ভাউচার প্রিন্ট করুন"
      >
        <Printer className="w-4 h-4" /> প্রিন্ট ভাউচার (A5 B&amp;W)
      </button>
      <button
        type="button"
        onClick={() => handlePrintExpenseVoucher()}
        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
        title="A5 Portrait সাদা-কালো PDF হিসেবে সংরক্ষণ করুন"
      >
        <Download className="w-4 h-4 text-slate-800" /> ডাউনলোড PDF (A5)
      </button>
    </div>
  );
}
