"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  CreditCard,
  CheckCircle2,
  Printer,
  RefreshCw,
  ArrowLeft,
  Receipt,
  AlertCircle,
  X,
  ShieldAlert,
  Award,
  FileText,
  Wallet,
  Calendar,
} from "lucide-react";
import { toast } from "react-toastify";
import DueVoucherHtmlLayout from "@/components/print/DueVoucherHtmlLayout";
import IncomeVoucherHtmlLayout from "@/components/print/IncomeVoucherHtmlLayout";
import IncomeVoucherPdfActions from "@/components/print/IncomeVoucherPdfActions";
import { useReliablePrint } from "@/components/print/VoucherSharedParts";
import { formatBanglaNumber } from "@/lib/financeLateFee";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

const formatBnAmount = (amount) =>
  Number(amount || 0).toLocaleString("bn-BD", { maximumFractionDigits: 2 });

const parsePayerName = (payerName = "") => ({
  name: String(payerName || "").trim(),
});

export default function PortalFinancePage({
  initialData = {},
  initialSearchParams = {},
}) {
  const initialFinance = initialData?.finance?.success
    ? initialData.finance
    : null;
  const initialChildren = Array.isArray(initialFinance?.children)
    ? initialFinance.children
    : [];

  const [data, setData] = useState(initialFinance);
  const [children, setChildren] = useState(initialChildren);
  const [selectedStudentId, setSelectedStudentId] = useState(
    initialSearchParams?.studentId ||
      initialFinance?.student?.studentId ||
      initialChildren[0]?.studentId ||
      "",
  );
  const [loading, setLoading] = useState(() => !initialFinance);
  const [selectedPaidVoucher, setSelectedPaidVoucher] = useState(null);

  const skipInitialRef = useRef(Boolean(initialFinance));
  const dueVoucherPrintRef = useRef(null);
  const paidVoucherPrintRef = useRef(null);

  const handlePrintDueVoucher = useReliablePrint({
    contentRef: dueVoucherPrintRef,
    documentTitle: data?.student?.studentId
      ? `Due-Voucher-${data.student.studentId}`
      : "Due-Voucher",
    size: "A5 portrait",
    margin: "0mm",
    extraCss: `
      html, body {
        width: 100% !important;
        height: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        background: var(--color-surface-card) !important;
      }
      .due-voucher-a5-sheet {
        width: 148mm !important;
        max-width: 148mm !important;
        height: 209mm !important;
        min-height: 209mm !important;
        margin: 0 auto !important;
        padding: 6mm !important;
        box-sizing: border-box !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        overflow: hidden !important;
      }
    `,
  });

  const fetchFinance = useCallback(async (studentId) => {
    try {
      setLoading(true);
      const url = studentId
        ? `${API_BASE}/api/portal/finance?studentId=${encodeURIComponent(studentId)}`
        : `${API_BASE}/api/portal/finance`;
      const res = await serverRequest(url, { cache: "no-store" });
      const json = await res.json();
      if (json?.success) {
        setData(json);
        if (Array.isArray(json.children)) {
          setChildren(json.children);
        }
      } else {
        toast.error(json?.message || "আর্থিক হিসাব লোড করা যায়নি");
      }
    } catch (err) {
      console.error("Portal finance fetch error:", err);
      toast.error("সার্ভার থেকে আর্থিক হিসাব লোড করতে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (skipInitialRef.current) {
      skipInitialRef.current = false;
      return;
    }
    fetchFinance(selectedStudentId);
  }, [selectedStudentId, fetchFinance]);

  const student = data?.student || null;
  const summary = data?.summary || {
    totalExpected: 0,
    totalPaid: 0,
    monthlyDueTotal: 0,
    sessionFeeDue: 0,
    lateFee: 0,
    discountAmount: 0,
    netPayable: 0,
    dueMonthsCount: 0,
    hasDue: false,
  };
  const rates = data?.rates || {
    monthlyTuition: 0,
    monthlyBoarding: 0,
    expectedMonthlyTotal: 0,
    sessionFee: 0,
  };
  const unpaidMonths = Array.isArray(data?.unpaidMonths)
    ? data.unpaidMonths
    : [];
  const paidVouchers = Array.isArray(data?.paidVouchers)
    ? data.paidVouchers
    : [];
  const printableDueVoucher = data?.printableDueVoucher || null;
  const hasDue = Number(summary.netPayable || 0) > 0;

  if (!loading && data?.unlinked) {
    return (
      <div className="dashboard-container font-bornomala">
        <div className="max-w-xl mx-auto mt-10 bg-surface-card border border-border-soft rounded-3xl p-8 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="text-lg font-black text-primary">
            শিক্ষার্থী আইডি যুক্ত করা হয়নি
          </h2>
          <p className="text-xs text-text-muted">{data.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container font-bornomala space-y-6 text-text-body">
      {/* Header Banner */}
      <div className="bg-primary text-white p-6 sm:p-8 rounded-3xl shadow-md border border-border-soft/40 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              href="/dashboard/parent"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-border-soft hover:text-white mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>পোর্টাল ড্যাশবোর্ডে ফিরে যান</span>
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white">
                ফি, বকেয়া ও ভাউচার ব্যবস্থাপনা
              </h1>
              {children.length > 1 && (
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="bg-black/30 text-white text-xs px-2.5 py-1 rounded-xl border border-border-soft/40 focus:outline-none cursor-pointer"
                >
                  {children.map((c) => (
                    <option
                      key={c.studentId}
                      value={c.studentId}
                      className="text-slate-900"
                    >
                      {c.name} ({c.className}) — ID: {c.studentId}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <p className="text-xs text-border-soft">
              {student
                ? `${student.name} • আইডি: ${student.studentId} • শ্রেণি: ${student.className} (${student.residentialType})`
                : "লাইভ ফিন্যান্স লেজার ও ভাউচার"}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => fetchFinance(selectedStudentId)}
              disabled={loading}
              className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors cursor-pointer"
              title="রিফ্রেশ করুন"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            {hasDue && printableDueVoucher && (
              <button
                type="button"
                onClick={handlePrintDueVoucher}
                className="flex items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>বকেয়া ভাউচার প্রিন্ট</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          className={`p-5 rounded-2xl border shadow-xs ${
            hasDue
              ? "bg-rose-50/70 border-rose-200"
              : "bg-emerald-50/70 border-emerald-200"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold">
            <span className={hasDue ? "text-rose-700" : "text-emerald-700"}>
              সর্বমোট বকেয়া (Total Due)
            </span>
            <AlertCircle
              className={`w-4 h-4 ${hasDue ? "text-rose-600" : "text-emerald-600"}`}
            />
          </div>
          <p
            className={`text-2xl sm:text-3xl font-black mt-2 ${
              hasDue ? "text-rose-600" : "text-emerald-700"
            }`}
          >
            ৳ {formatBnAmount(summary.netPayable)}
          </p>
          <p className="text-[11px] text-text-muted mt-1">
            {hasDue
              ? `বকেয়া মাস: ${summary.dueMonthsCount} টি${
                  summary.sessionFeeDue > 0 ? " + সেশন ফি" : ""
                }`
              : "সম্পূর্ণ পরিশোধিত"}
          </p>
        </div>

        <div className="bg-surface-card p-5 rounded-2xl border border-border-soft/50 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-text-muted">
            <span>সর্বমোট পরিশোধিত ফি</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-700 mt-2">
            ৳ {formatBnAmount(summary.totalPaid)}
          </p>
          <p className="text-[11px] text-text-muted mt-1">
            মোট অনুমোদিত জমা
          </p>
        </div>

        <div className="bg-surface-card p-5 rounded-2xl border border-border-soft/50 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-text-muted">
            <span>পরিশোধিত ভাউচার</span>
            <Receipt className="w-4 h-4 text-accent" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-primary mt-2">
            {paidVouchers.length} টি
          </p>
          <p className="text-[11px] text-text-muted mt-1">
            যেকোনো রসিদ A4 প্রিন্টযোগ্য
          </p>
        </div>

        <div className="bg-surface-card p-5 rounded-2xl border border-border-soft/50 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-text-muted">
            <span>মাসিক নির্ধারিত ফি</span>
            <Calendar className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-text-body mt-2">
            ৳ {formatBnAmount(rates.expectedMonthlyTotal)}
          </p>
          <p className="text-[11px] text-text-muted mt-1">
            টিউশন ৳ {formatBnAmount(rates.monthlyTuition)}
            {rates.monthlyBoarding > 0
              ? ` + বোর্ডিং ৳ ${formatBnAmount(rates.monthlyBoarding)}`
              : ""}
          </p>
        </div>
      </div>

      {/* Dynamic Due Voucher Section */}
      <section
        id="due-voucher"
        className="bg-surface-card rounded-3xl border border-border-soft/50 shadow-xs p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-soft/40 pb-4">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                hasDue
                  ? "bg-rose-50 text-rose-600 border-rose-200"
                  : "bg-emerald-50 text-emerald-600 border-emerald-200"
              }`}
            >
              {hasDue ? (
                <CreditCard className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-primary">
                ডাইনামিক বকেয়া ভাউচার (Due Voucher)
              </h2>
              <p className="text-xs text-text-muted">
                হিসাব বিভাগের লাইভ লেজার অনুযায়ী স্বয়ংক্রিয়ভাবে প্রস্তুতকৃত বকেয়া বিবরণী
              </p>
            </div>
          </div>

          {hasDue && printableDueVoucher && (
            <button
              type="button"
              onClick={handlePrintDueVoucher}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>বকেয়া ভাউচার প্রিন্ট করুন</span>
            </button>
          )}
        </div>

        {hasDue && printableDueVoucher ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Unpaid Breakdown Summary */}
            <div className="xl:col-span-5 space-y-4">
              <div className="bg-surface-subtle rounded-2xl border border-border-soft/40 p-4 space-y-3">
                <h3 className="text-xs font-black text-primary uppercase tracking-wide">
                  বকেয়া খাতসমূহের বিবরণ
                </h3>

                {unpaidMonths.length > 0 && (
                  <div className="space-y-1.5">
                    {unpaidMonths.map((m) => (
                      <div
                        key={m.month}
                        className="flex items-center justify-between text-xs bg-white p-2.5 rounded-xl border border-slate-100"
                      >
                        <div>
                          <p className="font-bold text-text-body">{m.labelBn}</p>
                          <p className="text-[10px] text-text-muted">
                            নির্ধারিত: ৳ {formatBnAmount(m.expectedAmount)} • জমা: ৳{" "}
                            {formatBnAmount(m.paidAmount)}
                          </p>
                        </div>
                        <span className="font-black text-rose-600">
                          ৳ {formatBnAmount(m.dueAmount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {summary.sessionFeeDue > 0 && (
                  <div className="flex items-center justify-between text-xs bg-white p-2.5 rounded-xl border border-slate-100">
                    <span className="font-bold text-text-body">
                      সেশন ফি বকেয়া ({data?.activeSessionYear})
                    </span>
                    <span className="font-black text-rose-600">
                      ৳ {formatBnAmount(summary.sessionFeeDue)}
                    </span>
                  </div>
                )}

                {summary.lateFee > 0 && (
                  <div className="flex items-center justify-between text-xs bg-amber-50 p-2.5 rounded-xl border border-amber-200 text-amber-900">
                    <span className="font-bold">বিলম্ব ফি</span>
                    <span className="font-black">
                      + ৳ {formatBnAmount(summary.lateFee)}
                    </span>
                  </div>
                )}

                {summary.discountAmount > 0 && (
                  <div className="flex items-center justify-between text-xs bg-emerald-50 p-2.5 rounded-xl border border-emerald-200 text-emerald-900">
                    <span className="font-bold">ডিসকাউন্ট / ছাড়</span>
                    <span className="font-black">
                      - ৳ {formatBnAmount(summary.discountAmount)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-sm font-black text-primary pt-2 border-t border-border-soft/40">
                  <span>সর্বমোট প্রদেয় বকেয়া:</span>
                  <span className="text-rose-600">
                    ৳ {formatBnAmount(summary.netPayable)}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-text-muted leading-relaxed bg-amber-50/70 border border-amber-200 rounded-xl p-3">
                এই বকেয়া ভাউচারটি প্রিন্ট করে অথবা ভাউচার নম্বরসহ মাদরাসার হিসাব
                শাখায় বকেয়া পরিশোধ করলে আপনার ফলাফল পত্র ও প্রবেশপত্র স্বয়ংক্রিয়ভাবে
                উন্মুক্ত হয়ে যাবে।
              </p>
            </div>

            {/* Live Institutional Printable Due Voucher Preview */}
            <div className="xl:col-span-7 overflow-x-auto bg-slate-100/80 p-4 rounded-2xl border border-slate-200">
              <div ref={dueVoucherPrintRef} className="mx-auto w-fit">
                <DueVoucherHtmlLayout voucher={printableDueVoucher} />
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-6 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h3 className="text-base font-black text-emerald-900">
              বর্তমানে আপনার কোনো বকেয়া ফি নেই
            </h3>
            <p className="text-xs text-emerald-800 max-w-lg mx-auto">
              আপনার সকল মাসিক ও সেশন ফি পরিশোধিত রয়েছে। আপনি এখন আপনার প্রকাশিত
              ফলাফল পত্র এবং পরীক্ষার প্রবেশপত্র (Admit Card) দেখতে ও প্রিন্ট করতে
              পারবেন।
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href={`/dashboard/parent/results${selectedStudentId ? `?studentId=${encodeURIComponent(selectedStudentId)}` : ""}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors"
              >
                <Award className="w-4 h-4" />
                <span>ফলাফল দেখুন</span>
              </Link>
              <Link
                href={`/dashboard/parent/admit-card${selectedStudentId ? `?studentId=${encodeURIComponent(selectedStudentId)}` : ""}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors"
              >
                <FileText className="w-4 h-4" />
                <span>প্রবেশপত্র (Admit Card)</span>
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* All Submitted / Paid Fees & Paid Vouchers Table */}
      <section className="bg-surface-card rounded-3xl border border-border-soft/50 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-border-soft/40 flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-primary">
              সকল পরিশোধিত ফি ও পেইড ভাউচার তালিকা
            </h2>
            <p className="text-xs text-text-muted">
              মাদরাসার হিসাব বিভাগে জমাকৃত সকল ফি-র অফিশিয়াল রসিদ
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-surface-tint text-primary">
            মোট {paidVouchers.length} টি রসিদ
          </span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-text-muted">
            রসিদ তালিকা লোড হচ্ছে...
          </div>
        ) : paidVouchers.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Receipt className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-text-body">
              এখনো কোনো পরিশোধিত ফি-র রসিদ পাওয়া যায়নি
            </p>
            <p className="text-xs text-text-muted">
              হিসাব শাখায় ফি জমা দেওয়ার সাথে সাথেই এখানে রসিদ যুক্ত হয়ে যাবে।
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-surface-tint/60 text-primary font-bold border-b border-border-soft/40">
                  <th className="py-3 px-4">রসিদ নং</th>
                  <th className="py-3 px-4">তারিখ</th>
                  <th className="py-3 px-4">মাস</th>
                  <th className="py-3 px-4">ফি-র খাত</th>
                  <th className="py-3 px-4">মাধ্যম</th>
                  <th className="py-3 px-4 text-right">পরিমাণ (৳)</th>
                  <th className="py-3 px-4 text-center">ভাউচার</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paidVouchers.map((tx) => (
                  <tr
                    key={String(tx._id || tx.receiptNo)}
                    className="hover:bg-surface-subtle transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-primary">
                      {tx.receiptNo}
                    </td>
                    <td className="py-3 px-4 text-text-muted whitespace-nowrap">
                      {formatBanglaNumber(tx.date || "—")}
                    </td>
                    <td className="py-3 px-4 text-text-body whitespace-nowrap">
                      {tx.monthLabelBn || tx.month || "—"}
                    </td>
                    <td className="py-3 px-4 text-text-body max-w-xs truncate">
                      {tx.purpose || "ফি জমা"}
                    </td>
                    <td className="py-3 px-4 text-text-muted">
                      {tx.paymentMethod || "Cash"}
                    </td>
                    <td className="py-3 px-4 text-right font-black text-emerald-700 whitespace-nowrap">
                      ৳ {formatBnAmount(tx.totalIncome)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => setSelectedPaidVoucher(tx)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-tint hover:bg-primary hover:text-white text-primary text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>রসিদ প্রিন্ট</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Paid Voucher A4 Split-Layout Print Modal */}
      {selectedPaidVoucher && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-surface-card rounded-3xl max-w-6xl w-full shadow-2xl border border-border-soft overflow-hidden my-auto">
            <div className="px-5 py-4 bg-primary text-white flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-black">
                  পেইড ভাউচার প্রিভিউ — {selectedPaidVoucher.receiptNo}
                </h3>
                <p className="text-[11px] text-border-soft">
                  অফিশিয়াল A4 ল্যান্ডস্কেপ স্প্লিট রসিদ (অফিস কপি ও স্টুডেন্ট কপি)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <IncomeVoucherPdfActions
                  tx={selectedPaidVoucher}
                  contentRef={paidVoucherPrintRef}
                />
                <button
                  type="button"
                  onClick={() => setSelectedPaidVoucher(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  title="বন্ধ করুন"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6 bg-slate-100 overflow-x-auto max-h-[78vh]">
              <div ref={paidVoucherPrintRef} className="mx-auto w-fit bg-white shadow-md">
                <IncomeVoucherHtmlLayout
                  tx={selectedPaidVoucher}
                  formatBanglaNumber={formatBanglaNumber}
                  parsePayerName={parsePayerName}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
