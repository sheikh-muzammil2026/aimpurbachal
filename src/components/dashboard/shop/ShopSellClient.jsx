"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  ShoppingCart,
  Plus,
  Trash2,
  Receipt,
  Package,
  ArrowDownToLine,
  AlertTriangle,
  CheckCircle2,
  Printer,
} from "lucide-react";
import { serverRequest } from "@/lib/serverActionClient";
import ShopVoucherPrintModal from "@/components/dashboard/shop/ShopVoucherPrint";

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

function round2(val) {
  return Math.round(((Number(val) || 0) + Number.EPSILON) * 100) / 100;
}

function createEmptyRow() {
  return {
    productId: "",
    qty: "1",
    sellPrice: "",
  };
}

export default function ShopSellClient({
  initialProducts = [],
  initialError = "",
}) {
  const router = useRouter();
  const [products, setProducts] = useState(
    Array.isArray(initialProducts) ? initialProducts : [],
  );
  const [errorBanner, setErrorBanner] = useState(initialError || "");
  const [lastCreatedVoucher, setLastCreatedVoucher] = useState(null);
  const [printVoucher, setPrintVoucher] = useState(null);

  // Voucher form fields
  const [date, setDate] = useState(() => getTodayDateString());
  const [buyerName, setBuyerName] = useState("");
  const [buyerType, setBuyerType] = useState("other");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [note, setNote] = useState("");
  const [rows, setRows] = useState([createEmptyRow()]);
  const [discountInput, setDiscountInput] = useState("0");
  const [paidInput, setPaidInput] = useState("");
  const [paidTouched, setPaidTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const productMap = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      map.set(p._id, p);
    }
    return map;
  }, [products]);

  const subtotal = useMemo(() => {
    return round2(
      rows.reduce((sum, row) => {
        const q = Number(row.qty) || 0;
        const rate = Number(row.sellPrice) || 0;
        if (q > 0 && rate >= 0) return sum + q * rate;
        return sum;
      }, 0),
    );
  }, [rows]);

  const discount = useMemo(() => {
    const raw = Number(discountInput);
    if (!Number.isFinite(raw) || raw < 0) return 0;
    return round2(Math.min(raw, subtotal));
  }, [discountInput, subtotal]);

  const grandTotal = useMemo(
    () => round2(Math.max(0, subtotal - discount)),
    [subtotal, discount],
  );

  const effectivePaidValue = paidTouched ? paidInput : String(grandTotal);

  const paidAmount = useMemo(() => {
    const raw = Number(effectivePaidValue);
    if (effectivePaidValue === "" || !Number.isFinite(raw) || raw < 0) return 0;
    return round2(Math.min(raw, grandTotal));
  }, [effectivePaidValue, grandTotal]);

  const dueAmount = useMemo(
    () => round2(Math.max(0, grandTotal - paidAmount)),
    [grandTotal, paidAmount],
  );

  const paymentStatus = useMemo(() => {
    if (grandTotal <= 0) return "paid";
    if (dueAmount <= 0) return "paid";
    if (paidAmount > 0) return "partial";
    return "due";
  }, [grandTotal, paidAmount, dueAmount]);

  const getOtherRowsQtyForProduct = (productId, excludeIndex) => {
    if (!productId) return 0;
    return rows.reduce((sum, r, idx) => {
      if (idx === excludeIndex || r.productId !== productId) return sum;
      return sum + (Number(r.qty) || 0);
    }, 0);
  };

  const handleRowChange = (index, field, value) => {
    setRows((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;

        if (field === "productId") {
          const selected = productMap.get(value);
          const available = selected ? Number(selected.currentStock) || 0 : 0;
          const usedElsewhere = getOtherRowsQtyForProduct(value, index);
          const remaining = Math.max(0, available - usedElsewhere);
          const currentQty = Number(row.qty) || 1;
          const clampedQty =
            remaining > 0 ? Math.min(Math.max(1, currentQty), remaining) : 1;

          return {
            ...row,
            productId: value,
            qty: String(clampedQty),
            sellPrice:
              selected && selected.sellPrice !== undefined
                ? String(selected.sellPrice)
                : "",
          };
        }

        if (field === "qty") {
          if (value === "") return { ...row, qty: "" };
          const num = Number(value);
          if (!Number.isFinite(num)) return row;
          const selected = productMap.get(row.productId);
          if (selected) {
            const available = Number(selected.currentStock) || 0;
            const usedElsewhere = getOtherRowsQtyForProduct(
              row.productId,
              index,
            );
            const maxAllowed = Math.max(0, available - usedElsewhere);
            if (num > maxAllowed) {
              toast.warn(
                `"${selected.name}"-এর সর্বোচ্চ মজুদ ${maxAllowed} ${selected.unit || "pcs"}।`,
              );
              return { ...row, qty: String(maxAllowed) };
            }
          }
          return { ...row, qty: value };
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

  const handleFullPaid = () => {
    setPaidTouched(false);
    setPaidInput(String(grandTotal));
  };

  const refreshInStockProducts = async () => {
    try {
      const res = await serverRequest("/api/shop/products?activeOnly=true", {
        method: "GET",
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        setProducts(
          data.data.filter((p) => (Number(p.currentStock) || 0) > 0),
        );
      }
    } catch (_) {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorBanner("");

    const preparedItems = [];
    const qtyTotals = new Map();

    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      if (!row.productId) {
        toast.error(`সারি #${i + 1}: একটি পণ্য নির্বাচন করুন।`);
        return;
      }
      const prod = productMap.get(row.productId);
      if (!prod) {
        toast.error(`সারি #${i + 1}: নির্বাচিত পণ্যটি স্টকে নেই।`);
        return;
      }
      const qty = Number(row.qty);
      const sellPrice = Number(row.sellPrice);

      if (!Number.isFinite(qty) || qty <= 0) {
        toast.error(`সারি #${i + 1}: বৈধ পরিমাণ (Qty > 0) দিন।`);
        return;
      }
      if (
        row.sellPrice === "" ||
        !Number.isFinite(sellPrice) ||
        sellPrice < 0
      ) {
        toast.error(`সারি #${i + 1}: বৈধ বিক্রয় মূল্য দিন।`);
        return;
      }

      const nextQty = (qtyTotals.get(row.productId) || 0) + qty;
      const available = Number(prod.currentStock) || 0;
      if (nextQty > available) {
        toast.error(
          `"${prod.name}"-এর পর্যাপ্ত স্টক নেই (মজুদ: ${available} ${prod.unit || "pcs"})।`,
        );
        return;
      }
      qtyTotals.set(row.productId, nextQty);
      preparedItems.push({
        productId: row.productId,
        qty,
        sellPrice,
      });
    }

    const rawDiscount = Number(discountInput || 0);
    if (!Number.isFinite(rawDiscount) || rawDiscount < 0 || rawDiscount > subtotal) {
      toast.error("ডিসকাউন্ট ০ থেকে উপমোটের মধ্যে হতে হবে।");
      return;
    }

    const rawPaid =
      effectivePaidValue === "" ? 0 : Number(effectivePaidValue);
    if (!Number.isFinite(rawPaid) || rawPaid < 0 || rawPaid > grandTotal) {
      toast.error("পরিশোধিত টাকা ০ থেকে সর্বমোট টাকার মধ্যে হতে হবে।");
      return;
    }

    setSubmitting(true);
    try {
      const res = await serverRequest("/api/shop/vouchers", {
        method: "POST",
        body: {
          date,
          buyerName: buyerName.trim(),
          buyerType,
          buyerPhone: buyerPhone.trim(),
          note: note.trim(),
          items: preparedItems,
          discount: round2(rawDiscount),
          paidAmount: round2(rawPaid),
        },
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        const msg = result.message || "ভাউচার তৈরি করা যায়নি।";
        setErrorBanner(msg);
        toast.error(msg);
        return;
      }

      toast.success(result.message || "বিক্রয় ভাউচার সফলভাবে তৈরি হয়েছে।");
      setLastCreatedVoucher(result.data);
      setPrintVoucher(result.data);

      // Reset form for next sale
      setBuyerName("");
      setBuyerType("other");
      setBuyerPhone("");
      setNote("");
      setRows([createEmptyRow()]);
      setDiscountInput("0");
      setPaidTouched(false);
      setPaidInput("");

      await refreshInStockProducts();
      router.refresh();
    } catch (err) {
      const msg = err?.message || "ভাউচার সংরক্ষণে সার্ভার ত্রুটি হয়েছে।";
      setErrorBanner(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface-card border border-border-soft rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-primary">
              AIM Shop — Sell / New Voucher (নতুন বিক্রয় ভাউচার)
            </h1>
            <p className="text-xs text-text-muted">
              পণ্য বিক্রয় করুন, স্টক স্বয়ংক্রিয়ভাবে হালনাগাদ করুন এবং A5
              সাদা-কালো ভাউচার প্রিন্ট করুন
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/shop/vouchers"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-soft bg-surface-subtle hover:bg-surface-tint text-primary text-xs font-bold transition-colors"
          >
            <Receipt className="w-4 h-4" />
            Vouchers
          </Link>
          <Link
            href="/dashboard/shop/products"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-soft bg-surface-subtle hover:bg-surface-tint text-primary text-xs font-bold transition-colors"
          >
            <Package className="w-4 h-4" />
            Products
          </Link>
          <Link
            href="/dashboard/shop/stock-in"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-soft bg-surface-subtle hover:bg-surface-tint text-primary text-xs font-bold transition-colors"
          >
            <ArrowDownToLine className="w-4 h-4" />
            Stock In
          </Link>
        </div>
      </div>

      {errorBanner && (
        <div className="p-3.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {lastCreatedVoucher && (
        <div className="p-3.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-900 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
            <span>
              সর্বশেষ তৈরি ভাউচার:{" "}
              <strong className="font-mono">{lastCreatedVoucher.voucherNo}</strong>{" "}
              — মোট {formatCurrency(lastCreatedVoucher.totalAmount)} (পরিশোধিত:{" "}
              {formatCurrency(lastCreatedVoucher.paidAmount)})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPrintVoucher(lastCreatedVoucher)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-black text-white text-xs font-bold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Voucher (A5 B&amp;W)
          </button>
        </div>
      )}

      {products.length === 0 && (
        <div className="p-4 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
          <span>
            বর্তমানে স্টকে কোনো সক্রিয় পণ্য নেই। বিক্রয় শুরু করতে প্রথমে স্টক-ইন
            করুন।
          </span>
          <Link
            href="/dashboard/shop/stock-in"
            className="px-3.5 py-1.5 rounded-xl bg-primary text-white text-xs font-bold"
          >
            Stock In পেজে যান →
          </Link>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        {/* Left: Buyer Info + Dynamic Items */}
        <div className="lg:col-span-8 space-y-5">
          {/* Buyer Information Card */}
          <div className="bg-surface-card border border-border-soft rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-black text-primary border-b border-border-soft pb-2.5">
              ক্রেতা ও ভাউচারের তথ্য (Buyer &amp; Voucher Details)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  তারিখ (Date) *
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  ক্রেতার ধরন (Buyer Type)
                </label>
                <select
                  value={buyerType}
                  onChange={(e) => setBuyerType(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                >
                  <option value="student">Student (শিক্ষার্থী)</option>
                  <option value="teacher">Teacher (শিক্ষক)</option>
                  <option value="other">Other (সাধারণ)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  ক্রেতার নাম (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="শিক্ষার্থী / শিক্ষক / ক্রেতার নাম"
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  মোবাইল নম্বর (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body font-mono focus:outline-hidden focus:ring-2 focus:ring-accent"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-xs font-bold text-text-body mb-1">
                  মন্তব্য / নোট (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="অতিরিক্ত কোনো নোট থাকলে লিখুন"
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>
          </div>

          {/* Items Selection Card */}
          <div className="bg-surface-card border border-border-soft rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between border-b border-border-soft pb-2.5">
              <h2 className="text-sm font-black text-primary">
                বিক্রয়কৃত পণ্যসমূহ (Items)
              </h2>
              <button
                type="button"
                onClick={handleAddRow}
                disabled={products.length === 0}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-tint hover:bg-accent/20 text-primary border border-border-soft text-xs font-bold cursor-pointer disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                পণ্য সারি যোগ করুন
              </button>
            </div>

            <div className="overflow-x-auto border border-border-soft rounded-xl">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-surface-tint/60 border-b border-border-soft text-primary">
                    <th className="py-2.5 px-3 font-bold min-w-[210px]">
                      পণ্য নির্বাচন করুন *
                    </th>
                    <th className="py-2.5 px-2.5 font-bold w-24">পরিমাণ *</th>
                    <th className="py-2.5 px-2.5 font-bold w-28">
                      বিক্রয় দর (৳) *
                    </th>
                    <th className="py-2.5 px-3 font-bold text-right w-28">
                      উপমোট
                    </th>
                    <th className="py-2.5 px-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-soft/60">
                  {rows.map((row, idx) => {
                    const selected = productMap.get(row.productId);
                    const available = selected
                      ? Number(selected.currentStock) || 0
                      : 0;
                    const usedElsewhere = getOtherRowsQtyForProduct(
                      row.productId,
                      idx,
                    );
                    const maxAllowed = Math.max(0, available - usedElsewhere);
                    const qtyNum = Number(row.qty) || 0;
                    const priceNum = Number(row.sellPrice) || 0;
                    const lineSubtotal =
                      qtyNum > 0 && priceNum >= 0
                        ? round2(qtyNum * priceNum)
                        : 0;

                    return (
                      <tr key={idx} className="bg-surface-card align-top">
                        <td className="py-2.5 px-3 space-y-1">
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
                                {p.code ? ` (${p.code})` : ""} — ৳{p.sellPrice}
                              </option>
                            ))}
                          </select>
                          {selected && (
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  selected.isLowStock
                                    ? "bg-rose-100 text-rose-700 border border-rose-200"
                                    : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                }`}
                              >
                                মজুদ: {available} {selected.unit || "pcs"}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-2.5">
                          <input
                            type="number"
                            required
                            min="1"
                            max={selected ? Math.max(1, maxAllowed) : undefined}
                            step="1"
                            value={row.qty}
                            onChange={(e) =>
                              handleRowChange(idx, "qty", e.target.value)
                            }
                            className="w-full px-2.5 py-2 text-xs sm:text-sm rounded-lg border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                          />
                        </td>
                        <td className="py-2.5 px-2.5">
                          <input
                            type="number"
                            required
                            min="0"
                            step="0.01"
                            value={row.sellPrice}
                            onChange={(e) =>
                              handleRowChange(idx, "sellPrice", e.target.value)
                            }
                            placeholder="0"
                            className="w-full px-2.5 py-2 text-xs sm:text-sm rounded-lg border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-primary whitespace-nowrap pt-4">
                          {formatCurrency(lineSubtotal)}
                        </td>
                        <td className="py-2.5 px-2 text-center pt-3">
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
        </div>

        {/* Right: Payment Summary Panel */}
        <div className="lg:col-span-4 bg-surface-card border border-border-soft rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 lg:sticky lg:top-4">
          <div className="flex items-center justify-between border-b border-border-soft pb-2.5">
            <h2 className="text-sm font-black text-primary">
              বিল সারসংক্ষেপ (Bill Summary)
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase ${
                paymentStatus === "paid"
                  ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                  : paymentStatus === "partial"
                    ? "bg-amber-100 text-amber-800 border border-amber-200"
                    : "bg-rose-100 text-rose-700 border border-rose-200"
              }`}
            >
              {paymentStatus}
            </span>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-text-muted font-semibold">
                উপমোট (Subtotal)
              </span>
              <span className="font-bold text-text-body">
                {formatCurrency(subtotal)}
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-text-muted mb-1">
                ছাড় (Discount ৳)
              </label>
              <input
                type="number"
                min="0"
                max={subtotal}
                step="0.01"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body font-bold focus:outline-hidden focus:ring-2 focus:ring-accent"
              />
            </div>

            <div className="flex items-center justify-between py-2.5 border-y border-border-soft">
              <span className="font-black text-primary">
                সর্বমোট (Grand Total)
              </span>
              <span className="text-xl font-black text-primary">
                {formatCurrency(grandTotal)}
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-text-body">
                  পরিশোধিত টাকা (Paid Amount ৳)
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleFullPaid}
                    className="px-2 py-0.5 rounded-md bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[10px] font-bold cursor-pointer"
                  >
                    Full Paid
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaidTouched(true);
                      setPaidInput("0");
                    }}
                    className="px-2 py-0.5 rounded-md bg-rose-100 hover:bg-rose-200 text-rose-700 text-[10px] font-bold cursor-pointer"
                  >
                    Full Due
                  </button>
                </div>
              </div>
              <input
                type="number"
                min="0"
                max={grandTotal}
                step="0.01"
                value={effectivePaidValue}
                onChange={(e) => {
                  setPaidTouched(true);
                  setPaidInput(e.target.value);
                }}
                className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body font-bold focus:outline-hidden focus:ring-2 focus:ring-accent"
              />
            </div>

            <div
              className={`flex items-center justify-between p-3 rounded-xl border ${
                dueAmount > 0
                  ? "bg-rose-50 border-rose-200 text-rose-700"
                  : "bg-emerald-50 border-emerald-200 text-emerald-800"
              }`}
            >
              <span className="text-xs font-bold">বকেয়া (Due Amount)</span>
              <span className="text-base font-black">
                {formatCurrency(dueAmount)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || products.length === 0}
            className="w-full py-3 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-black shadow-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            {submitting
              ? "ভাউচার তৈরি হচ্ছে..."
              : "ভাউচার তৈরি ও প্রিন্ট করুন"}
          </button>
        </div>
      </form>

      {/* Immediate Printable A5 B&W Voucher Modal */}
      {printVoucher && (
        <ShopVoucherPrintModal
          voucher={printVoucher}
          onClose={() => setPrintVoucher(null)}
          title="বিক্রয় ভাউচার প্রিভিউ ও প্রিন্ট (A5 B&W)"
        />
      )}
    </div>
  );
}
