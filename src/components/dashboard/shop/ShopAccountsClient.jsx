"use client";

import React, { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  Wallet,
  Plus,
  Trash2,
  Calendar,
  Printer,
  RefreshCw,
  AlertTriangle,
  X,
  TrendingUp,
  TrendingDown,
  Store,
} from "lucide-react";
import siteConfig from "@/config/siteConfig";
import PrintSocialFooter from "@/components/print/PrintSocialFooter";
import {
  buildVoucherPageStyle,
  usePreloadedLogoDataUrl,
  useReliablePrint,
  VOUCHER_FONT_FAMILY,
  waitForPrintImages,
} from "@/components/print/VoucherSharedParts";
import { serverRequest } from "@/lib/serverActionClient";

const EXPENSE_CATEGORIES = [
  "Transport",
  "Packaging",
  "Utility",
  "Rent",
  "Maintenance",
  "Other",
];

function getTodayYmd() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getPresetRange(preset) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const today = getTodayYmd();

  if (preset === "today") {
    return { from: today, to: today };
  }
  if (preset === "week") {
    const start = new Date(now);
    const day = start.getDay(); // 0=Sun
    start.setDate(start.getDate() - day);
    const sy = start.getFullYear();
    const sm = String(start.getMonth() + 1).padStart(2, "0");
    const sd = String(start.getDate()).padStart(2, "0");
    return { from: `${sy}-${sm}-${sd}`, to: today };
  }
  // Default: month
  const lastDay = new Date(y, m + 1, 0).getDate();
  const mm = String(m + 1).padStart(2, "0");
  return {
    from: `${y}-${mm}-01`,
    to: `${y}-${mm}-${String(lastDay).padStart(2, "0")}`,
  };
}

function formatCurrency(val) {
  const num = Number(val) || 0;
  const prefix = num < 0 ? "-৳ " : "৳ ";
  const abs = Math.abs(num);
  return `${prefix}${abs.toLocaleString("en-IN", {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDisplayDate(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function buildAccountsA4PrintStyle(originOverride) {
  return buildVoucherPageStyle({
    size: "A4 portrait",
    margin: "12mm",
    origin: originOverride,
    extraCss: `
      @page {
        size: A4 portrait;
        margin: 12mm;
      }

      html,
      body {
        width: 100% !important;
        height: auto !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        color: #000000 !important;
        overflow: visible !important;
      }

      .shop-accounts-print-sheet {
        display: block !important;
        width: 100% !important;
        background: #ffffff !important;
        color: #000000 !important;
        break-inside: auto !important;
        page-break-inside: auto !important;
      }
    `,
  });
}

const EMPTY_SUMMARY = {
  totalSales: 0,
  totalCollected: 0,
  totalDue: 0,
  totalPurchaseCost: 0,
  totalOtherExpenses: 0,
  totalCOGS: 0,
  grossProfit: 0,
  netProfit: 0,
  voucherCount: 0,
  purchaseCount: 0,
  expenseCount: 0,
};

export default function ShopAccountsClient({
  initialSummary = null,
  initialExpenses = [],
  initialRange = null,
  initialError = "",
}) {
  const router = useRouter();
  const printRef = useRef(null);

  const defaultMonth = initialRange || getPresetRange("month");
  const [fromDate, setFromDate] = useState(defaultMonth.from);
  const [toDate, setToDate] = useState(defaultMonth.to);
  const [activePreset, setActivePreset] = useState("month");

  const [summary, setSummary] = useState(initialSummary || EMPTY_SUMMARY);
  const [expenses, setExpenses] = useState(
    Array.isArray(initialExpenses) ? initialExpenses : [],
  );
  const [errorBanner, setErrorBanner] = useState(initialError || "");
  const [loading, setLoading] = useState(false);

  // Add Expense modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    amount: "",
    category: "Transport",
    date: getTodayYmd(),
    note: "",
  });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const logoSrc =
    siteConfig.assets?.logo || siteConfig.branding?.iconLogo || "";
  const resolvedLogoSrc = usePreloadedLogoDataUrl(logoSrc);
  const institutionNameBn =
    siteConfig.name?.headerBn ||
    siteConfig.name?.bn ||
    siteConfig.name?.en ||
    "AIM Purbachal";
  const addressBn =
    siteConfig.address?.bn || siteConfig.contact?.addressBn || "";

  const handleBeforePrint = useCallback(
    () => waitForPrintImages(printRef?.current, 800),
    [],
  );

  const handlePrintAccounts = useReliablePrint({
    contentRef: printRef,
    documentTitle: `AIM-Shop-Accounts-${fromDate}-to-${toDate}`,
    pageStyleBuilder: buildAccountsA4PrintStyle,
    onBeforePrint: handleBeforePrint,
  });

  const loadRangeData = async (nextFrom, nextTo) => {
    setLoading(true);
    setErrorBanner("");
    try {
      const qs = new URLSearchParams();
      if (nextFrom) qs.set("from", nextFrom);
      if (nextTo) qs.set("to", nextTo);
      const query = qs.toString() ? `?${qs.toString()}` : "";

      const [sumRes, expRes] = await Promise.all([
        serverRequest(`/api/shop/accounts/summary${query}`, { method: "GET" }),
        serverRequest(`/api/shop/expenses${query}`, { method: "GET" }),
      ]);

      const [sumData, expData] = await Promise.all([
        sumRes.json(),
        expRes.json(),
      ]);

      if (sumRes.ok && sumData.success && sumData.data) {
        setSummary(sumData.data);
      } else {
        setErrorBanner(sumData.message || "হিসাব সারসংক্ষেপ লোড করা যায়নি।");
      }

      if (expRes.ok && expData.success && Array.isArray(expData.data)) {
        setExpenses(expData.data);
      }
    } catch (err) {
      setErrorBanner(err?.message || "সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।");
    } finally {
      setLoading(false);
    }
  };

  const handlePresetClick = async (preset) => {
    const range = getPresetRange(preset);
    setActivePreset(preset);
    setFromDate(range.from);
    setToDate(range.to);
    await loadRangeData(range.from, range.to);
  };

  const handleCustomFilterSubmit = async (e) => {
    e.preventDefault();
    setActivePreset("custom");
    await loadRangeData(fromDate, toDate);
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    const title = form.title.trim();
    const amount = Number(form.amount);
    if (!title) {
      toast.error("খরচের শিরোনাম প্রদান করুন।");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("বৈধ টাকার পরিমাণ (Amount > 0) প্রদান করুন।");
      return;
    }

    setSaving(true);
    try {
      const res = await serverRequest("/api/shop/expenses", {
        method: "POST",
        body: {
          title,
          amount,
          category: form.category || "Other",
          date: form.date || getTodayYmd(),
          note: form.note.trim(),
        },
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        toast.error(result.message || "খরচ সংরক্ষণ করা যায়নি।");
        return;
      }

      toast.success(result.message || "খরচ সফলভাবে যোগ করা হয়েছে।");
      setIsModalOpen(false);
      setForm({
        title: "",
        amount: "",
        category: "Transport",
        date: getTodayYmd(),
        note: "",
      });

      await loadRangeData(fromDate, toDate);
      router.refresh();
    } catch (err) {
      toast.error(err?.message || "খরচ সংরক্ষণে সার্ভার ত্রুটি হয়েছে।");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExpense = async (expense) => {
    const confirmed = window.confirm(
      `আপনি কি "${expense.title}" (${formatCurrency(expense.amount)}) খরচটি মুছে ফেলতে চান?`,
    );
    if (!confirmed) return;

    setDeletingId(expense._id);
    try {
      const res = await serverRequest(`/api/shop/expenses/${expense._id}`, {
        method: "DELETE",
      });
      const result = await res.json();
      if (!res.ok || !result.success) {
        toast.error(result.message || "খরচ মুছে ফেলা যায়নি।");
        return;
      }
      toast.success(result.message || "খরচের রেকর্ড মুছে ফেলা হয়েছে।");
      await loadRangeData(fromDate, toDate);
      router.refresh();
    } catch (err) {
      toast.error(err?.message || "খরচ মুছে ফেলতে সমস্যা হয়েছে।");
    } finally {
      setDeletingId(null);
    }
  };

  const isNetProfitPositive = (Number(summary.netProfit) || 0) >= 0;
  const isGrossProfitPositive = (Number(summary.grossProfit) || 0) >= 0;

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface-card border border-border-soft rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-primary">
              AIM Shop — Accounts &amp; Profit/Loss
            </h1>
            <p className="text-xs text-text-muted">
              বিক্রয় আয়, ক্রয় খরচ, অন্যান্য ব্যয় এবং নিট লাভ-ক্ষতির হিসাব
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/shop"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border-soft bg-surface-subtle hover:bg-surface-tint text-primary text-xs font-bold"
          >
            <Store className="w-4 h-4" />
            Overview
          </Link>
          <button
            type="button"
            onClick={() => handlePrintAccounts()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-soft bg-slate-900 hover:bg-black text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print Accounts Summary
          </button>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Other Expense
          </button>
        </div>
      </div>

      {errorBanner && (
        <div className="p-3.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Date Range Filter & Presets */}
      <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "today", label: "Today (আজ)" },
            { id: "week", label: "This Week (এই সপ্তাহ)" },
            { id: "month", label: "This Month (এই মাস)" },
          ].map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePresetClick(preset.id)}
              disabled={loading}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer disabled:opacity-50 ${
                activePreset === preset.id
                  ? "bg-primary text-white border-primary shadow-xs"
                  : "bg-surface-subtle text-text-body border-border-soft hover:bg-surface-tint"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleCustomFilterSubmit}
          className="flex flex-wrap items-center gap-2"
        >
          <div className="flex items-center gap-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-text-muted" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-2.5 py-2 rounded-xl border border-border-soft bg-surface-subtle text-text-body text-xs"
            />
            <span className="text-text-muted">—</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-2.5 py-2 rounded-xl border border-border-soft bg-surface-subtle text-text-body text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            প্রয়োগ করুন
          </button>
          <button
            type="button"
            onClick={() => loadRangeData(fromDate, toDate)}
            disabled={loading}
            className="p-2 rounded-xl border border-border-soft hover:bg-surface-subtle text-text-body cursor-pointer disabled:opacity-50"
            title="রিফ্রেশ"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
            />
          </button>
        </form>
      </div>

      {/* Summary Cards: Sales, Cashflow & Profit/Loss */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-bold text-text-muted">
            মোট বিক্রয় (Total Sales)
          </p>
          <p className="text-xl sm:text-2xl font-black text-primary mt-1">
            {formatCurrency(summary.totalSales)}
          </p>
          <p className="text-[11px] text-text-muted mt-0.5">
            {summary.voucherCount || 0} টি ভাউচার
          </p>
        </div>

        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-bold text-text-muted">
            মোট আদায় (Collected)
          </p>
          <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">
            {formatCurrency(summary.totalCollected)}
          </p>
          <p className="text-[11px] text-text-muted mt-0.5">
            ভাউচার বাবদ প্রাপ্ত
          </p>
        </div>

        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-bold text-text-muted">
            মোট বকেয়া (Total Due)
          </p>
          <p
            className={`text-xl sm:text-2xl font-black mt-1 ${
              (Number(summary.totalDue) || 0) > 0
                ? "text-rose-600"
                : "text-emerald-700"
            }`}
          >
            {formatCurrency(summary.totalDue)}
          </p>
          <p className="text-[11px] text-text-muted mt-0.5">
            নির্বাচিত সময়ে বকেয়া
          </p>
        </div>

        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-bold text-text-muted">
            স্টক ক্রয় খরচ (Purchases)
          </p>
          <p className="text-xl sm:text-2xl font-black text-text-body mt-1">
            {formatCurrency(summary.totalPurchaseCost)}
          </p>
          <p className="text-[11px] text-text-muted mt-0.5">
            {summary.purchaseCount || 0} টি স্টক-ইন
          </p>
        </div>

        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-bold text-text-muted">
            বিক্রীত পণ্যের ক্রয়মূল্য (COGS)
          </p>
          <p className="text-xl sm:text-2xl font-black text-text-body mt-1">
            {formatCurrency(summary.totalCOGS)}
          </p>
          <p className="text-[11px] text-text-muted mt-0.5">
            বিক্রয়কালীন ক্রয়দর অনুযায়ী
          </p>
        </div>

        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-bold text-text-muted">
            মোট লাভ (Gross Profit)
          </p>
          <p
            className={`text-xl sm:text-2xl font-black mt-1 ${
              isGrossProfitPositive ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            {formatCurrency(summary.grossProfit)}
          </p>
          <p className="text-[11px] text-text-muted mt-0.5">
            Sales − COGS
          </p>
        </div>

        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-bold text-text-muted">
            অন্যান্য খরচ (Other Expenses)
          </p>
          <p className="text-xl sm:text-2xl font-black text-amber-700 mt-1">
            {formatCurrency(summary.totalOtherExpenses)}
          </p>
          <p className="text-[11px] text-text-muted mt-0.5">
            {summary.expenseCount || 0} টি খরচের এন্ট্রি
          </p>
        </div>

        <div
          className={`rounded-2xl p-4 shadow-xs border-2 ${
            isNetProfitPositive
              ? "bg-emerald-50 border-emerald-400 text-emerald-900"
              : "bg-rose-50 border-rose-400 text-rose-900"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span>নিট লাভ / ক্ষতি (Net Profit)</span>
            {isNetProfitPositive ? (
              <TrendingUp className="w-4 h-4 text-emerald-700" />
            ) : (
              <TrendingDown className="w-4 h-4 text-rose-700" />
            )}
          </div>
          <p
            className={`text-xl sm:text-2xl font-black mt-1 ${
              isNetProfitPositive ? "text-emerald-800" : "text-rose-700"
            }`}
          >
            {formatCurrency(summary.netProfit)}
          </p>
          <p className="text-[11px] opacity-80 mt-0.5">
            Gross Profit − Other Expenses
          </p>
        </div>
      </div>

      {/* Other Expenses History Table */}
      <div className="bg-surface-card border border-border-soft rounded-2xl shadow-xs overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-border-soft flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-black text-primary">
              অন্যান্য শপ খরচ (Other Shop Expenses)
            </h2>
            <p className="text-xs text-text-muted">
              সময়কাল: {fromDate || "শুরু"} থেকে {toDate || "আজ"} • মোট{" "}
              {expenses.length} টি রেকর্ড
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-tint hover:bg-accent/20 text-primary border border-border-soft text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            নতুন খরচ যোগ করুন
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-surface-tint/70 border-b border-border-soft text-primary">
                <th className="py-3 px-4 font-bold">তারিখ</th>
                <th className="py-3 px-3 font-bold">খরচের বিবরণ (Title)</th>
                <th className="py-3 px-3 font-bold">ক্যাটাগরি</th>
                <th className="py-3 px-3 font-bold">এন্ট্রিকারী</th>
                <th className="py-3 px-3 font-bold text-right">পরিমাণ (৳)</th>
                <th className="py-3 px-4 font-bold text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft/60">
              {expenses.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-4 text-center text-text-muted text-sm"
                  >
                    নির্বাচিত সময়কালে কোনো অন্যান্য খরচ পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                expenses.map((exp) => (
                  <tr
                    key={exp._id}
                    className="hover:bg-surface-subtle/80 transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap text-text-body">
                      {formatDisplayDate(exp.date)}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-text-body">
                        {exp.title}
                      </div>
                      {exp.note && (
                        <div className="text-[11px] text-text-muted">
                          {exp.note}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-surface-tint text-primary border border-border-soft">
                        {exp.category || "Other"}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-text-muted">
                      {exp.recordedBy || "—"}
                    </td>
                    <td className="py-3 px-3 text-right font-black text-rose-700 whitespace-nowrap">
                      {formatCurrency(exp.amount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(exp)}
                        disabled={deletingId === exp._id}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-40"
                        title="খরচ মুছুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Other Expense Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-surface-card border border-border-soft rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-primary text-white flex items-center justify-between">
              <h3 className="text-sm font-black">
                নতুন শপ খরচ যোগ করুন (Add Other Expense)
              </h3>
              <button
                type="button"
                onClick={() => !saving && setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  খরচের শিরোনাম (Title) *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="যেমন: Transport / Packaging bags / Rent"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-text-body mb-1">
                    পরিমাণ (Amount ৳) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, amount: e.target.value }))
                    }
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body font-bold focus:outline-hidden focus:ring-2 focus:ring-accent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-body mb-1">
                    তারিখ (Date) *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  ক্যাটাগরি (Category)
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  মন্তব্য (Note — ঐচ্ছিক)
                </label>
                <textarea
                  rows={2}
                  value={form.note}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, note: e.target.value }))
                  }
                  placeholder="অতিরিক্ত বিবরণ..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-soft">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={saving}
                  className="px-4 py-2 rounded-xl border border-border-soft text-xs font-bold text-text-body hover:bg-surface-subtle cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {saving ? "সংরক্ষণ হচ্ছে..." : "খরচ সংরক্ষণ করুন"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hidden Strict Black & White A4 Accounts Summary Sheet for react-to-print */}
      <div className="hidden">
        <div
          ref={printRef}
          lang="bn"
          className="shop-accounts-print-sheet bg-white text-black p-4"
          style={{
            fontFamily: VOUCHER_FONT_FAMILY,
            color: "#000000",
            backgroundColor: "#ffffff",
          }}
        >
          <div
            className="w-full bg-white text-black"
            style={{ border: "1.5px solid #000000", padding: "14px 16px" }}
          >
            {/* Header */}
            <div
              className="flex items-center gap-3 pb-3 mb-3"
              style={{ borderBottom: "1.5px solid #000000" }}
            >
              {resolvedLogoSrc && (
                <div
                  className="shrink-0 w-12 h-12 rounded-full overflow-hidden flex items-center justify-center bg-white"
                  style={{ border: "1px solid #000000" }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvedLogoSrc}
                    alt="Logo"
                    width={44}
                    height={44}
                    loading="eager"
                    decoding="sync"
                    className="w-11 h-11 object-contain"
                    style={{ filter: "grayscale(100%)" }}
                  />
                </div>
              )}
              <div className="flex-1 text-center">
                <h1 className="text-base font-bold text-black">
                  {institutionNameBn}
                </h1>
                <p className="text-xs font-bold text-black">
                  AIM Shop — Accounts &amp; Profit/Loss Report
                </p>
                {addressBn && (
                  <p className="text-[10px] text-[#333333]">{addressBn}</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-bold mb-3">
              <span>
                রিপোর্ট সময়কাল: {fromDate || "—"} হতে {toDate || "—"}
              </span>
              <span>প্রিন্ট তারিখ: {getTodayYmd()}</span>
            </div>

            {/* Profit & Loss Statement Table */}
            <h2 className="text-xs font-bold mb-1.5 text-black">
              ১. আয়-ব্যয় ও লাভ-ক্ষতি সারসংক্ষেপ (Profit &amp; Loss Summary)
            </h2>
            <table
              className="w-full border-collapse text-xs mb-4 bg-white text-black"
              style={{ border: "1px solid #000000" }}
            >
              <tbody>
                <tr>
                  <td
                    className="p-2 font-semibold"
                    style={{ border: "0.75px solid #000000" }}
                  >
                    মোট বিক্রয় (Total Sales — {summary.voucherCount || 0}{" "}
                    ভাউচার)
                  </td>
                  <td
                    className="p-2 text-right font-bold font-ubuntu"
                    style={{ border: "0.75px solid #000000", width: "32%" }}
                  >
                    {formatCurrency(summary.totalSales)}
                  </td>
                </tr>
                <tr>
                  <td
                    className="p-2 font-semibold"
                    style={{ border: "0.75px solid #000000" }}
                  >
                    বিক্রীত পণ্যের ক্রয়মূল্য (Cost of Goods Sold / COGS)
                  </td>
                  <td
                    className="p-2 text-right font-bold font-ubuntu"
                    style={{ border: "0.75px solid #000000" }}
                  >
                    - {formatCurrency(summary.totalCOGS)}
                  </td>
                </tr>
                <tr>
                  <td
                    className="p-2 font-bold"
                    style={{
                      border: "1px solid #000000",
                      borderTop: "1.5px solid #000000",
                    }}
                  >
                    মোট লাভ (Gross Profit = Sales − COGS)
                  </td>
                  <td
                    className="p-2 text-right font-bold font-ubuntu"
                    style={{
                      border: "1px solid #000000",
                      borderTop: "1.5px solid #000000",
                    }}
                  >
                    {formatCurrency(summary.grossProfit)}
                  </td>
                </tr>
                <tr>
                  <td
                    className="p-2 font-semibold"
                    style={{ border: "0.75px solid #000000" }}
                  >
                    অন্যান্য শপ খরচ (Other Expenses —{" "}
                    {summary.expenseCount || 0} এন্ট্রি)
                  </td>
                  <td
                    className="p-2 text-right font-bold font-ubuntu"
                    style={{ border: "0.75px solid #000000" }}
                  >
                    - {formatCurrency(summary.totalOtherExpenses)}
                  </td>
                </tr>
                <tr>
                  <td
                    className="p-2 font-bold text-sm"
                    style={{
                      border: "1.25px solid #000000",
                      borderTop: "1.5px solid #000000",
                    }}
                  >
                    নিট লাভ / ক্ষতি (Net Profit)
                  </td>
                  <td
                    className="p-2 text-right font-bold text-sm font-ubuntu"
                    style={{
                      border: "1.25px solid #000000",
                      borderTop: "1.5px solid #000000",
                    }}
                  >
                    {formatCurrency(summary.netProfit)}
                  </td>
                </tr>
                <tr>
                  <td
                    className="p-2"
                    style={{ border: "0.75px solid #000000" }}
                  >
                    ভাউচার বাবদ আদায় (Total Collected)
                  </td>
                  <td
                    className="p-2 text-right font-bold font-ubuntu"
                    style={{ border: "0.75px solid #000000" }}
                  >
                    {formatCurrency(summary.totalCollected)}
                  </td>
                </tr>
                <tr>
                  <td
                    className="p-2"
                    style={{ border: "0.75px solid #000000" }}
                  >
                    ভাউচার বাবদ বকেয়া (Total Due)
                  </td>
                  <td
                    className="p-2 text-right font-bold font-ubuntu"
                    style={{ border: "0.75px solid #000000" }}
                  >
                    {formatCurrency(summary.totalDue)}
                  </td>
                </tr>
                <tr>
                  <td
                    className="p-2"
                    style={{ border: "0.75px solid #000000" }}
                  >
                    স্টক ক্রয় খরচ (Total Stock Purchases —{" "}
                    {summary.purchaseCount || 0} এন্ট্রি)
                  </td>
                  <td
                    className="p-2 text-right font-bold font-ubuntu"
                    style={{ border: "0.75px solid #000000" }}
                  >
                    {formatCurrency(summary.totalPurchaseCost)}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Itemized Other Expenses */}
            <h2 className="text-xs font-bold mb-1.5 text-black">
              ২. অন্যান্য খরচের বিবরণ (Other Expenses Details)
            </h2>
            <table
              className="w-full border-collapse text-[11px] mb-6 bg-white text-black"
              style={{ border: "1px solid #000000" }}
            >
              <thead>
                <tr style={{ borderBottom: "1.5px solid #000000" }}>
                  <th
                    className="p-1.5 text-center font-bold"
                    style={{ border: "0.75px solid #000000", width: "8%" }}
                  >
                    ক্র.
                  </th>
                  <th
                    className="p-1.5 text-left font-bold"
                    style={{ border: "0.75px solid #000000", width: "18%" }}
                  >
                    তারিখ
                  </th>
                  <th
                    className="p-1.5 text-left font-bold"
                    style={{ border: "0.75px solid #000000" }}
                  >
                    বিবরণ
                  </th>
                  <th
                    className="p-1.5 text-left font-bold"
                    style={{ border: "0.75px solid #000000", width: "16%" }}
                  >
                    ক্যাটাগরি
                  </th>
                  <th
                    className="p-1.5 text-right font-bold"
                    style={{ border: "0.75px solid #000000", width: "18%" }}
                  >
                    টাকা
                  </th>
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-3 text-center"
                      style={{ border: "0.75px solid #000000" }}
                    >
                      এই সময়কালে কোনো অন্যান্য খরচ নেই।
                    </td>
                  </tr>
                ) : (
                  expenses.map((exp, idx) => (
                    <tr key={exp._id}>
                      <td
                        className="p-1.5 text-center font-ubuntu"
                        style={{ border: "0.75px solid #000000" }}
                      >
                        {idx + 1}
                      </td>
                      <td
                        className="p-1.5 font-ubuntu"
                        style={{ border: "0.75px solid #000000" }}
                      >
                        {formatDisplayDate(exp.date)}
                      </td>
                      <td
                        className="p-1.5"
                        style={{ border: "0.75px solid #000000" }}
                      >
                        {exp.title}
                        {exp.note ? ` (${exp.note})` : ""}
                      </td>
                      <td
                        className="p-1.5"
                        style={{ border: "0.75px solid #000000" }}
                      >
                        {exp.category || "Other"}
                      </td>
                      <td
                        className="p-1.5 text-right font-bold font-ubuntu"
                        style={{ border: "0.75px solid #000000" }}
                      >
                        {formatCurrency(exp.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {/* Signature Lines */}
            <div className="grid grid-cols-2 gap-16 text-center text-xs font-bold pt-10 pb-4">
              <div style={{ borderTop: "1px solid #000000", paddingTop: "4px" }}>
                হিসাব প্রস্তুতকারী (Prepared By)
              </div>
              <div style={{ borderTop: "1px solid #000000", paddingTop: "4px" }}>
                অনুমোদনকারী (Principal / Admin)
              </div>
            </div>

            <PrintSocialFooter
              monochrome
              className="pt-1.5 border-t border-black"
              innerClassName="flex flex-wrap justify-center items-center gap-x-2 gap-y-0.5 text-[8.5px] font-semibold text-black"
              englishDigits
            />
          </div>
        </div>
      </div>
    </div>
  );
}
