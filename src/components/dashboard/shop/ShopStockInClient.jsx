"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  ArrowDownToLine,
  Package,
  Plus,
  Trash2,
  Calendar,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { serverRequest } from "@/lib/serverActionClient";

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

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

function createEmptyRow() {
  return {
    productId: "",
    qty: "1",
    buyPrice: "",
  };
}

export default function ShopStockInClient({
  initialProducts = [],
  initialPurchases = [],
  initialError = "",
}) {
  const router = useRouter();
  const [products, setProducts] = useState(
    Array.isArray(initialProducts) ? initialProducts : [],
  );
  const [purchases, setPurchases] = useState(
    Array.isArray(initialPurchases) ? initialPurchases : [],
  );
  const [errorBanner, setErrorBanner] = useState(initialError || "");
  const [successBanner, setSuccessBanner] = useState("");

  // Form state
  const [date, setDate] = useState(() => getTodayDateString());
  const [supplierName, setSupplierName] = useState("");
  const [note, setNote] = useState("");
  const [rows, setRows] = useState([createEmptyRow()]);
  const [submitting, setSubmitting] = useState(false);

  // History filter & expand state
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const productMap = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      map.set(p._id, p);
    }
    return map;
  }, [products]);

  const grandTotal = useMemo(() => {
    return rows.reduce((sum, row) => {
      const qty = Number(row.qty) || 0;
      const buyPrice = Number(row.buyPrice) || 0;
      if (qty > 0 && buyPrice >= 0) {
        return sum + qty * buyPrice;
      }
      return sum;
    }, 0);
  }, [rows]);

  const handleRowChange = (index, field, value) => {
    setRows((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        if (field === "productId") {
          const selected = productMap.get(value);
          return {
            ...row,
            productId: value,
            buyPrice:
              selected && selected.buyPrice !== undefined
                ? String(selected.buyPrice)
                : row.buyPrice,
          };
        }
        return { ...row, [field]: value };
      }),
    );
  };

  const handleAddRow = () => {
    setRows((prev) => [...prev, createEmptyRow()]);
  };

  const handleRemoveRow = (index) => {
    setRows((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const refreshData = async (customFrom = fromDate, customTo = toDate) => {
    setLoadingHistory(true);
    setErrorBanner("");
    try {
      const qs = new URLSearchParams();
      if (customFrom) qs.set("from", customFrom);
      if (customTo) qs.set("to", customTo);
      const historyUrl = qs.toString()
        ? `/api/shop/stock-in?${qs.toString()}`
        : "/api/shop/stock-in";

      const [prodRes, histRes] = await Promise.all([
        serverRequest("/api/shop/products?activeOnly=true", { method: "GET" }),
        serverRequest(historyUrl, { method: "GET" }),
      ]);

      const [prodData, histData] = await Promise.all([
        prodRes.json(),
        histRes.json(),
      ]);

      if (prodRes.ok && prodData.success && Array.isArray(prodData.data)) {
        setProducts(prodData.data);
      }
      if (histRes.ok && histData.success && Array.isArray(histData.data)) {
        setPurchases(histData.data);
      } else if (!histRes.ok) {
        setErrorBanner(histData.message || "ইতিহাস লোড করতে সমস্যা হয়েছে।");
      }
    } catch (err) {
      setErrorBanner(err?.message || "সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।");
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorBanner("");
    setSuccessBanner("");

    const preparedItems = [];
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      if (!row.productId) {
        toast.error(`সারি #${i + 1}: একটি পণ্য নির্বাচন করুন।`);
        return;
      }
      const qty = Number(row.qty);
      const buyPrice = Number(row.buyPrice);
      if (!Number.isFinite(qty) || qty <= 0) {
        toast.error(`সারি #${i + 1}: বৈধ পরিমাণ (Qty > 0) দিন।`);
        return;
      }
      if (
        row.buyPrice === "" ||
        !Number.isFinite(buyPrice) ||
        buyPrice < 0
      ) {
        toast.error(`সারি #${i + 1}: বৈধ ক্রয় মূল্য (Buy Price ≥ 0) দিন।`);
        return;
      }
      preparedItems.push({
        productId: row.productId,
        qty,
        buyPrice,
      });
    }

    setSubmitting(true);
    try {
      const res = await serverRequest("/api/shop/stock-in", {
        method: "POST",
        body: {
          date,
          supplierName: supplierName.trim(),
          note: note.trim(),
          items: preparedItems,
        },
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        const msg = result.message || "স্টক-ইন সংরক্ষণ করা যায়নি।";
        setErrorBanner(msg);
        toast.error(msg);
        return;
      }

      const okMsg =
        result.message || "স্টক-ইন সফলভাবে সংরক্ষণ এবং স্টক আপডেট করা হয়েছে।";
      setSuccessBanner(okMsg);
      toast.success(okMsg);

      // Reset form and refresh stock + history
      setSupplierName("");
      setNote("");
      setRows([createEmptyRow()]);
      await refreshData(fromDate, toDate);
      router.refresh();
    } catch (err) {
      const msg = err?.message || "স্টক-ইন সংরক্ষণে সার্ভার ত্রুটি হয়েছে।";
      setErrorBanner(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFilterHistory = async (e) => {
    e.preventDefault();
    await refreshData(fromDate, toDate);
  };

  const handleResetFilter = async () => {
    setFromDate("");
    setToDate("");
    await refreshData("", "");
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface-card border border-border-soft rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <ArrowDownToLine className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-primary">
              AIM Shop — Stock In (স্টক-ইন ও ক্রয় এন্ট্রি)
            </h1>
            <p className="text-xs text-text-muted">
              নতুন ক্রয়কৃত পণ্য স্টকে যোগ করুন এবং পূর্ববর্তী স্টক-ইন ইতিহাস দেখুন
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/shop/products"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-soft bg-surface-subtle hover:bg-surface-tint text-primary text-xs font-bold transition-colors"
          >
            <Package className="w-4 h-4" />
            Products (পণ্য তালিকা)
          </Link>
        </div>
      </div>

      {errorBanner && (
        <div className="p-3.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {successBanner && (
        <div className="p-3.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* Stock In Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-surface-card border border-border-soft rounded-2xl p-4 sm:p-6 shadow-xs space-y-5"
      >
        <div className="flex items-center justify-between border-b border-border-soft pb-3">
          <h2 className="text-sm sm:text-base font-black text-primary">
            নতুন স্টক-ইন ফরম (Record Purchase)
          </h2>
          {products.length === 0 && (
            <Link
              href="/dashboard/shop/products"
              className="text-xs font-bold text-rose-600 underline"
            >
              প্রথমে পণ্য যোগ করুন →
            </Link>
          )}
        </div>

        {/* Metadata fields */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-text-body mb-1">
              তারিখ (Date) *
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-text-body mb-1">
              সরবরাহকারী (Supplier Name — ঐচ্ছিক)
            </label>
            <input
              type="text"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              placeholder="যেমন: মাকতাবাতুল আশরাফ / লোকাল সাপ্লায়ার"
              className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-text-body mb-1">
              মন্তব্য (Note — ঐচ্ছিক)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="মেমো নং বা অতিরিক্ত তথ্য"
              className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
            />
          </div>
        </div>

        {/* Dynamic Items Table */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-text-body">
              পণ্যসমূহ (Items)
            </span>
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-tint hover:bg-accent/20 text-primary border border-border-soft text-xs font-bold cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              আরও সারি যোগ করুন
            </button>
          </div>

          <div className="overflow-x-auto border border-border-soft rounded-xl">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-surface-tint/60 border-b border-border-soft text-primary">
                  <th className="py-2.5 px-3 font-bold min-w-[220px]">
                    পণ্য নির্বাচন করুন *
                  </th>
                  <th className="py-2.5 px-3 font-bold w-28">পরিমাণ (Qty) *</th>
                  <th className="py-2.5 px-3 font-bold w-36">
                    ক্রয় মূল্য (৳) *
                  </th>
                  <th className="py-2.5 px-3 font-bold text-right w-36">
                    উপমোট (Subtotal)
                  </th>
                  <th className="py-2.5 px-2 font-bold text-center w-12"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft/60">
                {rows.map((row, idx) => {
                  const qtyNum = Number(row.qty) || 0;
                  const priceNum = Number(row.buyPrice) || 0;
                  const subtotal =
                    qtyNum > 0 && priceNum >= 0 ? qtyNum * priceNum : 0;

                  return (
                    <tr key={idx} className="bg-surface-card">
                      <td className="py-2.5 px-3">
                        <select
                          required
                          value={row.productId}
                          onChange={(e) =>
                            handleRowChange(idx, "productId", e.target.value)
                          }
                          className="w-full px-2.5 py-2 text-xs sm:text-sm rounded-lg border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                        >
                          <option value="">-- পণ্য নির্বাচন করুন --</option>
                          {products.map((p) => (
                            <option key={p._id} value={p._id}>
                              {p.name}
                              {p.code ? ` (${p.code})` : ""} — স্টক:{" "}
                              {p.currentStock ?? 0} {p.unit || "pcs"}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          required
                          min="1"
                          step="1"
                          value={row.qty}
                          onChange={(e) =>
                            handleRowChange(idx, "qty", e.target.value)
                          }
                          className="w-full px-2.5 py-2 text-xs sm:text-sm rounded-lg border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          required
                          min="0"
                          step="0.01"
                          value={row.buyPrice}
                          onChange={(e) =>
                            handleRowChange(idx, "buyPrice", e.target.value)
                          }
                          placeholder="0.00"
                          className="w-full px-2.5 py-2 text-xs sm:text-sm rounded-lg border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-primary whitespace-nowrap">
                        {formatCurrency(subtotal)}
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(idx)}
                          disabled={rows.length <= 1}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          title="সারি মুছুন"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Grand Total & Submit */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-border-soft">
          <div className="flex items-baseline gap-2">
            <span className="text-xs sm:text-sm font-bold text-text-muted">
              সর্বমোট ক্রয় খরচ (Grand Total):
            </span>
            <span className="text-lg sm:text-xl font-black text-primary">
              {formatCurrency(grandTotal)}
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting || products.length === 0}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <ArrowDownToLine className="w-4 h-4" />
            {submitting ? "সংরক্ষণ হচ্ছে..." : "স্টক-ইন সংরক্ষণ করুন"}
          </button>
        </div>
      </form>

      {/* Recent Stock In History */}
      <div className="bg-surface-card border border-border-soft rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border-soft flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-black text-primary">
              সাম্প্রতিক স্টক-ইন ইতিহাস (Recent Stock In History)
            </h2>
            <p className="text-xs text-text-muted">
              মোট রেকর্ড: {purchases.length} টি (বিস্তারিত দেখতে সারিতে ক্লিক করুন)
            </p>
          </div>

          <form
            onSubmit={handleFilterHistory}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="flex items-center gap-1.5 text-xs">
              <Calendar className="w-3.5 h-3.5 text-text-muted" />
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-border-soft bg-surface-subtle text-text-body text-xs"
                title="From Date"
              />
              <span className="text-text-muted">—</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-border-soft bg-surface-subtle text-text-body text-xs"
                title="To Date"
              />
            </div>

            <button
              type="submit"
              disabled={loadingHistory}
              className="px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              ফিল্টার
            </button>
            {(fromDate || toDate) && (
              <button
                type="button"
                onClick={handleResetFilter}
                disabled={loadingHistory}
                className="px-3 py-1.5 rounded-lg border border-border-soft bg-surface-subtle hover:bg-surface-tint text-text-body text-xs font-bold cursor-pointer"
              >
                রিসেট
              </button>
            )}
            <button
              type="button"
              onClick={() => refreshData(fromDate, toDate)}
              disabled={loadingHistory}
              className="p-1.5 rounded-lg border border-border-soft hover:bg-surface-subtle text-text-body cursor-pointer disabled:opacity-50"
              title="রিফ্রেশ"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingHistory ? "animate-spin" : ""}`}
              />
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-surface-tint/70 border-b border-border-soft text-primary">
                <th className="py-3 px-4 font-bold">Purchase No</th>
                <th className="py-3 px-3 font-bold">তারিখ</th>
                <th className="py-3 px-3 font-bold">সরবরাহকারী</th>
                <th className="py-3 px-3 font-bold text-center">আইটেম</th>
                <th className="py-3 px-3 font-bold text-right">মোট খরচ</th>
                <th className="py-3 px-4 font-bold">এন্ট্রিকারী (Recorded By)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft/60">
              {purchases.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-4 text-center text-text-muted text-sm"
                  >
                    এখনো কোনো স্টক-ইন রেকর্ড পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                purchases.map((pur) => {
                  const isExpanded = expandedId === pur._id;
                  const itemList = Array.isArray(pur.items) ? pur.items : [];
                  const totalQty = itemList.reduce(
                    (s, it) => s + (Number(it.qty) || 0),
                    0,
                  );

                  return (
                    <React.Fragment key={pur._id}>
                      <tr
                        onClick={() =>
                          setExpandedId(isExpanded ? null : pur._id)
                        }
                        className="hover:bg-surface-subtle/80 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 font-mono font-bold text-primary whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                            {pur.purchaseNo}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-text-body">
                          {formatDisplayDate(pur.date)}
                        </td>
                        <td className="py-3 px-3 text-text-body">
                          <div>{pur.supplierName || "—"}</div>
                          {pur.note && (
                            <div className="text-[11px] text-text-muted truncate max-w-[220px]">
                              {pur.note}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-surface-tint text-primary border border-border-soft">
                            {itemList.length} পণ্য ({totalQty} পিস)
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-black text-primary whitespace-nowrap">
                          {formatCurrency(pur.totalCost)}
                        </td>
                        <td className="py-3 px-4 text-xs text-text-muted">
                          {pur.recordedBy || "—"}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-surface-subtle/70">
                          <td colSpan={6} className="px-5 py-3">
                            <div className="rounded-xl border border-border-soft bg-surface-card p-3 space-y-2">
                              <div className="text-xs font-bold text-primary">
                                ক্রয়কৃত পণ্যের বিবরণ ({pur.purchaseNo})
                              </div>
                              <table className="w-full text-xs border-collapse">
                                <thead>
                                  <tr className="border-b border-border-soft text-text-muted">
                                    <th className="py-1.5 text-left font-bold">
                                      পণ্য
                                    </th>
                                    <th className="py-1.5 text-center font-bold">
                                      পরিমাণ
                                    </th>
                                    <th className="py-1.5 text-right font-bold">
                                      দর (Buy Price)
                                    </th>
                                    <th className="py-1.5 text-right font-bold">
                                      উপমোট
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border-soft/50">
                                  {itemList.map((it, i) => (
                                    <tr key={i}>
                                      <td className="py-1.5 font-semibold text-text-body">
                                        {it.productName}
                                      </td>
                                      <td className="py-1.5 text-center text-text-body">
                                        {it.qty}
                                      </td>
                                      <td className="py-1.5 text-right text-text-body">
                                        {formatCurrency(it.buyPrice)}
                                      </td>
                                      <td className="py-1.5 text-right font-bold text-primary">
                                        {formatCurrency(it.subtotal)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              {pur.note && (
                                <p className="text-[11px] text-text-muted pt-1 border-t border-border-soft">
                                  <strong>নোট:</strong> {pur.note}
                                </p>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
