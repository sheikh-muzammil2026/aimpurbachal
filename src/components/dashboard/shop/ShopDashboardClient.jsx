"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Store,
  ShoppingCart,
  ArrowDownToLine,
  Package,
  Receipt,
  Wallet,
  AlertTriangle,
  RefreshCw,
  Printer,
  CheckCircle2,
  TrendingUp,
  Boxes,
  ArrowRight,
} from "lucide-react";
import { serverRequest } from "@/lib/serverActionClient";
import ShopVoucherPrintModal from "@/components/dashboard/shop/ShopVoucherPrint";

function formatCurrency(val) {
  const num = Number(val) || 0;
  return `৳ ${num.toLocaleString("en-IN", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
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

const EMPTY_DASHBOARD = {
  todayDate: "",
  todaySales: 0,
  todayCollected: 0,
  todayVoucherCount: 0,
  todayExpenses: 0,
  totalDue: 0,
  dueVoucherCount: 0,
  monthSales: 0,
  monthDue: 0,
  activeProductsCount: 0,
  totalStockUnits: 0,
  totalInventoryValue: 0,
  lowStockCount: 0,
  lowStockProducts: [],
  recentVouchers: [],
  recentPurchases: [],
};

export default function ShopDashboardClient({
  initialDashboard = null,
  initialError = "",
}) {
  const [dashboard, setDashboard] = useState(
    initialDashboard || EMPTY_DASHBOARD,
  );
  const [errorBanner, setErrorBanner] = useState(initialError || "");
  const [refreshing, setRefreshing] = useState(false);
  const [printVoucher, setPrintVoucher] = useState(null);

  const handleRefresh = async () => {
    setRefreshing(true);
    setErrorBanner("");
    try {
      const res = await serverRequest("/api/shop/dashboard", { method: "GET" });
      const data = await res.json();
      if (res.ok && data.success && data.data) {
        setDashboard(data.data);
      } else {
        setErrorBanner(data.message || "ড্যাশবোর্ড রিফ্রেশ করা যায়নি।");
      }
    } catch (err) {
      setErrorBanner(err?.message || "সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।");
    } finally {
      setRefreshing(false);
    }
  };

  const lowStockProducts = Array.isArray(dashboard.lowStockProducts)
    ? dashboard.lowStockProducts
    : [];
  const recentVouchers = Array.isArray(dashboard.recentVouchers)
    ? dashboard.recentVouchers
    : [];
  const recentPurchases = Array.isArray(dashboard.recentPurchases)
    ? dashboard.recentPurchases
    : [];

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface-card border border-border-soft rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-primary">
              AIM Shop — Overview Dashboard
            </h1>
            <p className="text-xs text-text-muted">
              আজকের বিক্রয়, বকেয়া, মজুদ মূল্য এবং লো-স্টক অ্যালার্টের একনজরে
              সারসংক্ষেপ
              {dashboard.todayDate ? ` (${dashboard.todayDate})` : ""}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-soft bg-surface-subtle hover:bg-surface-tint text-text-body text-xs font-bold cursor-pointer disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
          রিফ্রেশ
        </button>
      </div>

      {errorBanner && (
        <div className="p-3.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Quick Action Buttons */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          href="/dashboard/shop/sell"
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-black shadow-xs transition-colors"
        >
          <ShoppingCart className="w-4 h-4" />
          + New Sale / Voucher
        </Link>
        <Link
          href="/dashboard/shop/stock-in"
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-surface-card hover:bg-surface-tint border border-border-soft text-primary text-xs sm:text-sm font-black shadow-xs transition-colors"
        >
          <ArrowDownToLine className="w-4 h-4" />
          + Stock In
        </Link>
        <Link
          href="/dashboard/shop/products"
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-surface-card hover:bg-surface-tint border border-border-soft text-primary text-xs sm:text-sm font-black shadow-xs transition-colors"
        >
          <Package className="w-4 h-4" />
          + Add Product
        </Link>
        <Link
          href="/dashboard/shop/accounts"
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-surface-card hover:bg-surface-tint border border-border-soft text-primary text-xs sm:text-sm font-black shadow-xs transition-colors"
        >
          <Wallet className="w-4 h-4" />
          + Add Expense / Accounts
        </Link>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-text-muted text-[11px] font-bold">
            <span>আজকের বিক্রয়</span>
            <TrendingUp className="w-3.5 h-3.5 text-primary" />
          </div>
          <p className="text-lg sm:text-xl font-black text-primary mt-1.5">
            {formatCurrency(dashboard.todaySales)}
          </p>
          <p className="text-[10px] text-text-muted mt-0.5">
            {dashboard.todayVoucherCount || 0} ভাউচার
          </p>
        </div>

        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <div className="text-text-muted text-[11px] font-bold">
            আজকের আদায়
          </div>
          <p className="text-lg sm:text-xl font-black text-emerald-700 mt-1.5">
            {formatCurrency(dashboard.todayCollected)}
          </p>
          <p className="text-[10px] text-text-muted mt-0.5">
            নগদ / প্রাপ্ত
          </p>
        </div>

        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <div className="text-text-muted text-[11px] font-bold">
            আজকের খরচ
          </div>
          <p className="text-lg sm:text-xl font-black text-amber-700 mt-1.5">
            {formatCurrency(dashboard.todayExpenses)}
          </p>
          <p className="text-[10px] text-text-muted mt-0.5">অন্যান্য ব্যয়</p>
        </div>

        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <div className="text-text-muted text-[11px] font-bold">মোট বকেয়া</div>
          <p
            className={`text-lg sm:text-xl font-black mt-1.5 ${
              (Number(dashboard.totalDue) || 0) > 0
                ? "text-rose-600"
                : "text-emerald-700"
            }`}
          >
            {formatCurrency(dashboard.totalDue)}
          </p>
          <p className="text-[10px] text-text-muted mt-0.5">
            {dashboard.dueVoucherCount || 0} ভাউচারে বাকি
          </p>
        </div>

        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-text-muted text-[11px] font-bold">
            <span>মজুদ মূল্য</span>
            <Boxes className="w-3.5 h-3.5 text-primary" />
          </div>
          <p className="text-lg sm:text-xl font-black text-primary mt-1.5">
            {formatCurrency(dashboard.totalInventoryValue)}
          </p>
          <p className="text-[10px] text-text-muted mt-0.5">
            {dashboard.totalStockUnits || 0} ইউনিট স্টকে
          </p>
        </div>

        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <div className="text-text-muted text-[11px] font-bold">
            সক্রিয় পণ্য
          </div>
          <p className="text-lg sm:text-xl font-black text-primary mt-1.5">
            {dashboard.activeProductsCount || 0}
          </p>
          <p
            className={`text-[10px] font-bold mt-0.5 ${
              lowStockProducts.length > 0
                ? "text-rose-600"
                : "text-emerald-700"
            }`}
          >
            {lowStockProducts.length} লো-স্টক
          </p>
        </div>
      </div>

      {/* Low Stock Alert Panel */}
      {lowStockProducts.length > 0 ? (
        <div className="bg-surface-card border border-rose-300 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-rose-700">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <div>
                <h2 className="text-sm font-black">
                  লো-স্টক অ্যালার্ট ({lowStockProducts.length} টি পণ্য রিস্টক
                  প্রয়োজন)
                </h2>
                <p className="text-[11px] text-rose-600/90">
                  নিচের পণ্যগুলোর বর্তমান স্টক নির্ধারিত সীমার নিচে বা সমান
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/shop/stock-in"
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
            >
              Stock In করুন
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {lowStockProducts.slice(0, 12).map((p) => (
              <div
                key={p._id}
                className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-rose-200 bg-rose-50/70"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {p.name}
                  </div>
                  <div className="text-[10px] text-slate-600">
                    {p.category || "Other"}
                    {p.code ? ` • ${p.code}` : ""} • অ্যালার্ট ≤{" "}
                    {p.lowStockAlert}
                  </div>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-rose-600 text-white whitespace-nowrap">
                  {p.currentStock} {p.unit || "pcs"}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>সকল সক্রিয় পণ্যের স্টক পর্যাপ্ত অবস্থায় রয়েছে।</span>
        </div>
      )}

      {/* Recent Activity Mini Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent 5 Vouchers */}
        <div className="bg-surface-card border border-border-soft rounded-2xl shadow-xs overflow-hidden">
          <div className="px-4 py-3.5 border-b border-border-soft flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-black text-primary">
                সাম্প্রতিক বিক্রয় ভাউচার (Recent Vouchers)
              </h2>
            </div>
            <Link
              href="/dashboard/shop/vouchers"
              className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
            >
              সব দেখুন <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-surface-tint/60 border-b border-border-soft text-primary">
                  <th className="py-2.5 px-3 font-bold">ভাউচার</th>
                  <th className="py-2.5 px-2.5 font-bold">ক্রেতা</th>
                  <th className="py-2.5 px-2.5 font-bold text-right">মোট</th>
                  <th className="py-2.5 px-2.5 font-bold text-center">স্ট্যাটাস</th>
                  <th className="py-2.5 px-3 font-bold text-right">প্রিন্ট</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft/60">
                {recentVouchers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-text-muted"
                    >
                      এখনো কোনো বিক্রয় ভাউচার নেই।
                    </td>
                  </tr>
                ) : (
                  recentVouchers.map((v) => {
                    const status = String(
                      v.paymentStatus || "paid",
                    ).toLowerCase();
                    return (
                      <tr
                        key={v._id}
                        className="hover:bg-surface-subtle/80 transition-colors"
                      >
                        <td className="py-2.5 px-3">
                          <div className="font-mono font-bold text-primary">
                            {v.voucherNo}
                          </div>
                          <div className="text-[10px] text-text-muted">
                            {formatDisplayDate(v.date)}
                          </div>
                        </td>
                        <td className="py-2.5 px-2.5 font-semibold text-text-body max-w-[140px] truncate">
                          {v.buyerName || "সাধারণ ক্রেতা"}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-bold text-text-body whitespace-nowrap">
                          {formatCurrency(v.totalAmount)}
                        </td>
                        <td className="py-2.5 px-2.5 text-center">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                              status === "paid"
                                ? "bg-emerald-100 text-emerald-800"
                                : status === "partial"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setPrintVoucher(v)}
                            className="p-1.5 rounded-lg border border-border-soft hover:bg-surface-tint text-primary cursor-pointer"
                            title="A5 প্রিন্ট"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent 5 Stock-In Records */}
        <div className="bg-surface-card border border-border-soft rounded-2xl shadow-xs overflow-hidden">
          <div className="px-4 py-3.5 border-b border-border-soft flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ArrowDownToLine className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-black text-primary">
                সাম্প্রতিক স্টক-ইন (Recent Stock In)
              </h2>
            </div>
            <Link
              href="/dashboard/shop/stock-in"
              className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
            >
              সব দেখুন <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-surface-tint/60 border-b border-border-soft text-primary">
                  <th className="py-2.5 px-3 font-bold">Purchase No</th>
                  <th className="py-2.5 px-2.5 font-bold">সরবরাহকারী</th>
                  <th className="py-2.5 px-2.5 font-bold text-center">আইটেম</th>
                  <th className="py-2.5 px-3 font-bold text-right">মোট খরচ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft/60">
                {recentPurchases.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-8 text-center text-text-muted"
                    >
                      এখনো কোনো স্টক-ইন রেকর্ড নেই।
                    </td>
                  </tr>
                ) : (
                  recentPurchases.map((pur) => {
                    const items = Array.isArray(pur.items) ? pur.items : [];
                    return (
                      <tr
                        key={pur._id}
                        className="hover:bg-surface-subtle/80 transition-colors"
                      >
                        <td className="py-2.5 px-3">
                          <div className="font-mono font-bold text-primary">
                            {pur.purchaseNo}
                          </div>
                          <div className="text-[10px] text-text-muted">
                            {formatDisplayDate(pur.date)}
                          </div>
                        </td>
                        <td className="py-2.5 px-2.5 font-semibold text-text-body max-w-[160px] truncate">
                          {pur.supplierName || "—"}
                        </td>
                        <td className="py-2.5 px-2.5 text-center font-bold text-text-muted">
                          {items.length} টি
                        </td>
                        <td className="py-2.5 px-3 text-right font-black text-primary whitespace-nowrap">
                          {formatCurrency(pur.totalCost)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Inline A5 Voucher Print Modal */}
      {printVoucher && (
        <ShopVoucherPrintModal
          voucher={printVoucher}
          onClose={() => setPrintVoucher(null)}
        />
      )}
    </div>
  );
}
