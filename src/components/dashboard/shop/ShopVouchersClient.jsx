"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  Receipt,
  ShoppingCart,
  Search,
  Calendar,
  Printer,
  Wallet,
  RefreshCw,
  AlertTriangle,
  X,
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

const BUYER_TYPE_BADGE = {
  student: "Student",
  teacher: "Teacher",
  other: "Other",
};

export default function ShopVouchersClient({
  initialVouchers = [],
  initialError = "",
}) {
  const router = useRouter();
  const [vouchers, setVouchers] = useState(
    Array.isArray(initialVouchers) ? initialVouchers : [],
  );
  const [errorBanner, setErrorBanner] = useState(initialError || "");

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(false);

  // Modals
  const [activePrintVoucher, setActivePrintVoucher] = useState(null);
  const [dueModalVoucher, setDueModalVoucher] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [payNote, setPayNote] = useState("");
  const [paying, setPaying] = useState(false);

  const filteredVouchers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vouchers.filter((v) => {
      if (
        statusFilter !== "all" &&
        String(v.paymentStatus || "").toLowerCase() !== statusFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${v.voucherNo || ""} ${v.buyerName || ""} ${v.buyerPhone || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [vouchers, search, statusFilter]);

  const stats = useMemo(() => {
    let totalSales = 0;
    let totalCollected = 0;
    let totalDue = 0;
    for (const v of filteredVouchers) {
      totalSales += Number(v.totalAmount) || 0;
      totalCollected += Number(v.paidAmount) || 0;
      totalDue += Number(v.dueAmount) || 0;
    }
    return {
      count: filteredVouchers.length,
      totalSales,
      totalCollected,
      totalDue,
    };
  }, [filteredVouchers]);

  const fetchVouchers = async ({
    customSearch = search,
    customStatus = statusFilter,
    customFrom = fromDate,
    customTo = toDate,
  } = {}) => {
    setLoading(true);
    setErrorBanner("");
    try {
      const qs = new URLSearchParams();
      if (customSearch.trim()) qs.set("search", customSearch.trim());
      if (customStatus && customStatus !== "all") qs.set("status", customStatus);
      if (customFrom) qs.set("from", customFrom);
      if (customTo) qs.set("to", customTo);

      const url = qs.toString()
        ? `/api/shop/vouchers?${qs.toString()}`
        : "/api/shop/vouchers";

      const res = await serverRequest(url, { method: "GET" });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        setVouchers(data.data);
      } else {
        setErrorBanner(data.message || "ভাউচার তালিকা লোড করা যায়নি।");
      }
    } catch (err) {
      setErrorBanner(err?.message || "সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।");
    } finally {
      setLoading(false);
    }
  };

  const handleFilterSubmit = async (e) => {
    e.preventDefault();
    await fetchVouchers();
  };

  const handleResetFilters = async () => {
    setSearch("");
    setStatusFilter("all");
    setFromDate("");
    setToDate("");
    await fetchVouchers({
      customSearch: "",
      customStatus: "all",
      customFrom: "",
      customTo: "",
    });
  };

  const openDueModal = (voucher) => {
    setDueModalVoucher(voucher);
    setPayAmount(String(voucher.dueAmount || 0));
    setPayNote("");
  };

  const handleCollectDue = async (e) => {
    e.preventDefault();
    if (!dueModalVoucher) return;

    const amountNum = Number(payAmount);
    const maxDue = Number(dueModalVoucher.dueAmount) || 0;
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      toast.error("বৈধ টাকার পরিমাণ প্রদান করুন।");
      return;
    }
    if (amountNum > maxDue) {
      toast.error(`সর্বোচ্চ বকেয়া পরিমাণ ${formatCurrency(maxDue)}।`);
      return;
    }

    setPaying(true);
    try {
      const res = await serverRequest(
        `/api/shop/vouchers/${dueModalVoucher._id}/pay`,
        {
          method: "PATCH",
          body: {
            amount: amountNum,
            note: payNote.trim(),
          },
        },
      );
      const result = await res.json();

      if (!res.ok || !result.success) {
        toast.error(result.message || "বকেয়া আদায় করা যায়নি।");
        return;
      }

      toast.success(result.message || "বকেয়া সফলভাবে আদায় করা হয়েছে।");
      if (result.data) {
        setVouchers((prev) =>
          prev.map((item) =>
            item._id === dueModalVoucher._id ? result.data : item,
          ),
        );
      } else {
        await fetchVouchers();
      }

      setDueModalVoucher(null);
      router.refresh();
    } catch (err) {
      toast.error(err?.message || "বকেয়া আদায়ে সার্ভার ত্রুটি হয়েছে।");
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface-card border border-border-soft rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-primary">
              AIM Shop — Vouchers (বিক্রয় ভাউচার তালিকা)
            </h1>
            <p className="text-xs text-text-muted">
              সকল বিক্রয় ভাউচার দেখুন, A5 সাদা-কালো প্রিন্ট করুন এবং বকেয়া
              আদায় করুন
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fetchVouchers()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border-soft bg-surface-card hover:bg-surface-subtle text-text-body text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
            />
            রিফ্রেশ
          </button>
          <Link
            href="/dashboard/shop/sell"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition-colors"
          >
            <ShoppingCart className="w-4 h-4" />
            নতুন বিক্রয় (Sell)
          </Link>
        </div>
      </div>

      {errorBanner && (
        <div className="p-3.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-text-muted">মোট ভাউচার</p>
          <p className="text-2xl font-black text-primary mt-1">{stats.count}</p>
        </div>
        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-text-muted">মোট বিক্রয়</p>
          <p className="text-xl sm:text-2xl font-black text-primary mt-1">
            {formatCurrency(stats.totalSales)}
          </p>
        </div>
        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-text-muted">মোট আদায়</p>
          <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">
            {formatCurrency(stats.totalCollected)}
          </p>
        </div>
        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-text-muted">মোট বকেয়া</p>
          <p
            className={`text-xl sm:text-2xl font-black mt-1 ${
              stats.totalDue > 0 ? "text-rose-600" : "text-emerald-700"
            }`}
          >
            {formatCurrency(stats.totalDue)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <form
        onSubmit={handleFilterSubmit}
        className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ভাউচার নং (SHP-1001) বা ক্রেতার নাম/ফোন দিয়ে খুঁজুন..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs sm:text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body font-semibold focus:outline-hidden focus:ring-2 focus:ring-accent"
          >
            <option value="all">সকল স্ট্যাটাস (All)</option>
            <option value="paid">Paid (পরিশোধিত)</option>
            <option value="partial">Partial (আংশিক)</option>
            <option value="due">Due (বকেয়া)</option>
          </select>

          <div className="flex items-center gap-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-text-muted" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-2.5 py-2 rounded-xl border border-border-soft bg-surface-subtle text-text-body text-xs"
              title="From Date"
            />
            <span className="text-text-muted">—</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-2.5 py-2 rounded-xl border border-border-soft bg-surface-subtle text-text-body text-xs"
              title="To Date"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            ফিল্টার
          </button>

          {(search || statusFilter !== "all" || fromDate || toDate) && (
            <button
              type="button"
              onClick={handleResetFilters}
              disabled={loading}
              className="px-3 py-2 rounded-xl border border-border-soft bg-surface-subtle hover:bg-surface-tint text-text-body text-xs font-bold cursor-pointer"
            >
              রিসেট
            </button>
          )}
        </div>
      </form>

      {/* Vouchers Table */}
      <div className="bg-surface-card border border-border-soft rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-surface-tint/70 border-b border-border-soft text-primary">
                <th className="py-3 px-4 font-bold">Voucher No</th>
                <th className="py-3 px-3 font-bold">তারিখ</th>
                <th className="py-3 px-3 font-bold">ক্রেতা (Buyer)</th>
                <th className="py-3 px-3 font-bold text-center">আইটেম</th>
                <th className="py-3 px-3 font-bold text-right">মোট</th>
                <th className="py-3 px-3 font-bold text-right">পরিশোধিত</th>
                <th className="py-3 px-3 font-bold text-right">বকেয়া</th>
                <th className="py-3 px-3 font-bold text-center">স্ট্যাটাস</th>
                <th className="py-3 px-4 font-bold text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft/60">
              {filteredVouchers.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-10 px-4 text-center text-text-muted text-sm"
                  >
                    কোনো ভাউচার পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                filteredVouchers.map((v) => {
                  const items = Array.isArray(v.items) ? v.items : [];
                  const totalQty = items.reduce(
                    (sum, it) => sum + (Number(it.qty) || 0),
                    0,
                  );
                  const due = Number(v.dueAmount) || 0;
                  const status = String(v.paymentStatus || "paid").toLowerCase();

                  return (
                    <tr
                      key={v._id}
                      className="hover:bg-surface-subtle/80 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-primary whitespace-nowrap">
                        {v.voucherNo}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-text-body">
                        {formatDisplayDate(v.date)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-text-body">
                          {v.buyerName || "সাধারণ ক্রেতা"}
                        </div>
                        <div className="text-[11px] text-text-muted flex items-center gap-1.5">
                          <span>
                            {BUYER_TYPE_BADGE[v.buyerType] || "Other"}
                          </span>
                          {v.buyerPhone && (
                            <span className="font-mono">• {v.buyerPhone}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-surface-tint text-primary border border-border-soft">
                          {items.length} ({totalQty})
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-text-body whitespace-nowrap">
                        {formatCurrency(v.totalAmount)}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-emerald-700 whitespace-nowrap">
                        {formatCurrency(v.paidAmount)}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <span
                          className={`font-black ${
                            due > 0
                              ? "text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200"
                              : "text-text-muted"
                          }`}
                        >
                          {formatCurrency(due)}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase ${
                            status === "paid"
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                              : status === "partial"
                                ? "bg-amber-100 text-amber-800 border border-amber-200"
                                : "bg-rose-100 text-rose-700 border border-rose-200"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setActivePrintVoucher(v)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border-soft bg-surface-subtle hover:bg-surface-tint text-primary text-xs font-bold cursor-pointer transition-colors"
                            title="ভাউচার দেখুন ও প্রিন্ট করুন"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Print</span>
                          </button>
                          {due > 0 && (
                            <button
                              type="button"
                              onClick={() => openDueModal(v)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer transition-colors"
                              title="বকেয়া আদায় করুন"
                            >
                              <Wallet className="w-3.5 h-3.5" />
                              <span>Collect Due</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View / Print A5 Modal */}
      {activePrintVoucher && (
        <ShopVoucherPrintModal
          voucher={activePrintVoucher}
          onClose={() => setActivePrintVoucher(null)}
        />
      )}

      {/* Collect Due Payment Modal */}
      {dueModalVoucher && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-surface-card border border-border-soft rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-primary text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black">
                  বকেয়া আদায় (Collect Due Payment)
                </h3>
                <p className="text-[11px] text-border-soft font-mono">
                  {dueModalVoucher.voucherNo} —{" "}
                  {dueModalVoucher.buyerName || "সাধারণ ক্রেতা"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => !paying && setDueModalVoucher(null)}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCollectDue} className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-2 text-center bg-surface-subtle border border-border-soft rounded-xl p-3 text-xs">
                <div>
                  <div className="text-text-muted">মোট</div>
                  <div className="font-bold text-text-body">
                    {formatCurrency(dueModalVoucher.totalAmount)}
                  </div>
                </div>
                <div>
                  <div className="text-text-muted">পরিশোধিত</div>
                  <div className="font-bold text-emerald-700">
                    {formatCurrency(dueModalVoucher.paidAmount)}
                  </div>
                </div>
                <div>
                  <div className="text-text-muted">বকেয়া</div>
                  <div className="font-black text-rose-600">
                    {formatCurrency(dueModalVoucher.dueAmount)}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  আদায়যোগ্য টাকার পরিমাণ (Amount ৳) *
                </label>
                <input
                  type="number"
                  required
                  min="0.01"
                  max={dueModalVoucher.dueAmount}
                  step="0.01"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body font-bold focus:outline-hidden focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  মন্তব্য (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="নগদ / বিকাশ ইত্যাদি"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-soft">
                <button
                  type="button"
                  onClick={() => setDueModalVoucher(null)}
                  disabled={paying}
                  className="px-4 py-2 rounded-xl border border-border-soft text-xs font-bold text-text-body hover:bg-surface-subtle cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={paying}
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {paying ? "সংরক্ষণ হচ্ছে..." : "বকেয়া আদায় নিশ্চিত করুন"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
