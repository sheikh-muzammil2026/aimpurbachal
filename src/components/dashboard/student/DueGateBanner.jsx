"use client";

import React from "react";
import Link from "next/link";
import { Lock, AlertTriangle, ArrowRight, Receipt } from "lucide-react";

const formatBnAmount = (amount) =>
  Number(amount || 0).toLocaleString("bn-BD", { maximumFractionDigits: 2 });

export default function DueGateBanner({
  documentName = "ডকুমেন্ট",
  dueAmount = 0,
  dueMonthsCount = 0,
  sessionFeeDue = 0,
  lateFee = 0,
  dueVoucherPath = "/dashboard/parent/payments#due-voucher",
  student = null,
}) {
  return (
    <div className="max-w-2xl mx-auto my-6 bg-surface-card border-2 border-rose-200 rounded-3xl p-6 sm:p-8 shadow-sm font-bornomala text-center space-y-5">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
        <Lock className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>বকেয়া ফি পরিশোধ আবশ্যক</span>
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900">
          {documentName} বর্তমানে স্থগিত রয়েছে
        </h2>
        <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
          {student?.name ? `${student.name} (আইডি: ${student.studentId})` : "আপনার"}{" "}
          অ্যাকাউন্টে বকেয়া ফি থাকায় {documentName} দেখার ও প্রিন্ট করার অনুমতি
          সাময়িকভাবে বন্ধ রয়েছে। সম্পূর্ণ বকেয়া পরিশোধ করার সাথে সাথেই এটি
          স্বয়ংক্রিয়ভাবে উন্মুক্ত হয়ে যাবে।
        </p>
      </div>

      <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-5 space-y-2">
        <p className="text-xs font-bold text-rose-700">সর্বমোট বকেয়া পরিমাণ</p>
        <p className="text-3xl sm:text-4xl font-black text-rose-600">
          ৳ {formatBnAmount(dueAmount)}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-rose-800 pt-1">
          {dueMonthsCount > 0 && (
            <span>বকেয়া মাস: {dueMonthsCount} টি</span>
          )}
          {sessionFeeDue > 0 && (
            <span>সেশন ফি বকেয়া: ৳ {formatBnAmount(sessionFeeDue)}</span>
          )}
          {lateFee > 0 && (
            <span>বিলম্ব ফি: ৳ {formatBnAmount(lateFee)}</span>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <Link
          href={dueVoucherPath}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
        >
          <Receipt className="w-4 h-4" />
          <span>বকেয়া ভাউচার দেখুন ও প্রিন্ট করুন</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          href="/dashboard/parent"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-surface-tint hover:bg-border-soft/30 text-primary text-xs sm:text-sm font-bold transition-colors"
        >
          <span>পোর্টাল ড্যাশবোর্ডে ফিরুন</span>
        </Link>
      </div>
    </div>
  );
}
