"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  Package,
  Plus,
  Search,
  Edit3,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ArrowDownToLine,
  X,
  Power,
} from "lucide-react";
import { serverRequest } from "@/lib/serverActionClient";

const DEFAULT_CATEGORIES = ["Book", "Uniform", "Stationery", "Khata", "Other"];
const DEFAULT_UNITS = ["pcs", "dozen", "set", "pack", "box"];

const EMPTY_FORM = {
  name: "",
  code: "",
  category: "Book",
  unit: "pcs",
  buyPrice: "0",
  sellPrice: "",
  currentStock: "0",
  lowStockAlert: "5",
  isActive: true,
};

function formatCurrency(val) {
  const num = Number(val) || 0;
  return `৳ ${num.toLocaleString("en-IN", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function ShopProductsClient({
  initialProducts = [],
  initialError = "",
}) {
  const router = useRouter();
  const [products, setProducts] = useState(
    Array.isArray(initialProducts) ? initialProducts : [],
  );
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [showInactive, setShowInactive] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorBanner, setErrorBanner] = useState(initialError || "");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const categoryOptions = useMemo(() => {
    const set = new Set(DEFAULT_CATEGORIES);
    for (const p of products) {
      if (p?.category) set.add(p.category);
    }
    return Array.from(set);
  }, [products]);

  const stats = useMemo(() => {
    let activeCount = 0;
    let lowStockCount = 0;
    let totalUnits = 0;

    for (const p of products) {
      const stock = Number(p.currentStock) || 0;
      const alert =
        p.lowStockAlert !== undefined && p.lowStockAlert !== null
          ? Number(p.lowStockAlert)
          : 5;
      if (p.isActive !== false) {
        activeCount += 1;
        if (stock <= alert) lowStockCount += 1;
      }
      totalUnits += stock;
    }

    return {
      total: products.length,
      activeCount,
      lowStockCount,
      totalUnits,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (!showInactive && p.isActive === false) return false;
      if (
        categoryFilter !== "all" &&
        String(p.category || "").toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      const isLow =
        typeof p.isLowStock === "boolean"
          ? p.isLowStock
          : (Number(p.currentStock) || 0) <= (Number(p.lowStockAlert) ?? 5);
      if (onlyLowStock && !isLow) return false;

      if (q) {
        const hay = `${p.name || ""} ${p.code || ""} ${p.category || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, categoryFilter, onlyLowStock, showInactive]);

  const fetchProducts = async () => {
    setRefreshing(true);
    setErrorBanner("");
    try {
      const res = await serverRequest("/api/shop/products", { method: "GET" });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        setProducts(data.data);
      } else {
        setErrorBanner(data.message || "পণ্যের তালিকা রিফ্রেশ করা যায়নি।");
      }
    } catch (err) {
      setErrorBanner(err?.message || "সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।");
    } finally {
      setRefreshing(false);
    }
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.name || "",
      code: product.code || "",
      category: product.category || "Other",
      unit: product.unit || "pcs",
      buyPrice: String(product.buyPrice ?? 0),
      sellPrice: String(product.sellPrice ?? 0),
      currentStock: String(product.currentStock ?? 0),
      lowStockAlert: String(product.lowStockAlert ?? 5),
      isActive: product.isActive !== false,
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      toast.error("পণ্যের নাম প্রদান করুন।");
      return;
    }

    const sellPriceNum = Number(form.sellPrice);
    if (
      form.sellPrice === "" ||
      !Number.isFinite(sellPriceNum) ||
      sellPriceNum < 0
    ) {
      toast.error("বৈধ বিক্রয় মূল্য (Sell Price) প্রদান করুন।");
      return;
    }

    const buyPriceNum = form.buyPrice === "" ? 0 : Number(form.buyPrice);
    if (!Number.isFinite(buyPriceNum) || buyPriceNum < 0) {
      toast.error("বৈধ ক্রয় মূল্য (Buy Price) প্রদান করুন।");
      return;
    }

    const lowStockNum =
      form.lowStockAlert === "" ? 5 : Number(form.lowStockAlert);
    if (!Number.isFinite(lowStockNum) || lowStockNum < 0) {
      toast.error("বৈধ লো-স্টক অ্যালার্ট সংখ্যা প্রদান করুন।");
      return;
    }

    const payload = {
      name: trimmedName,
      code: form.code.trim(),
      category: form.category || "Other",
      unit: form.unit || "pcs",
      buyPrice: buyPriceNum,
      sellPrice: sellPriceNum,
      lowStockAlert: lowStockNum,
      isActive: Boolean(form.isActive),
    };

    if (!editingProduct) {
      const initialStockNum =
        form.currentStock === "" ? 0 : Number(form.currentStock);
      if (!Number.isFinite(initialStockNum) || initialStockNum < 0) {
        toast.error("বৈধ প্রারম্ভিক স্টক প্রদান করুন।");
        return;
      }
      payload.currentStock = initialStockNum;
    }

    setSaving(true);
    try {
      const endpoint = editingProduct
        ? `/api/shop/products/${editingProduct._id}`
        : "/api/shop/products";
      const method = editingProduct ? "PATCH" : "POST";

      const res = await serverRequest(endpoint, {
        method,
        body: payload,
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        toast.error(result.message || "পণ্য সংরক্ষণ করা যায়নি।");
        return;
      }

      toast.success(
        result.message ||
          (editingProduct
            ? "পণ্য সফলভাবে আপডেট হয়েছে।"
            : "নতুন পণ্য যোগ করা হয়েছে।"),
      );

      if (editingProduct && result.data) {
        setProducts((prev) =>
          prev.map((item) =>
            item._id === editingProduct._id ? result.data : item,
          ),
        );
      } else if (result.data) {
        setProducts((prev) => [result.data, ...prev]);
      } else {
        await fetchProducts();
      }

      setIsModalOpen(false);
      setEditingProduct(null);
      router.refresh();
    } catch (err) {
      toast.error(err?.message || "সার্ভারে সংযোগে সমস্যা হয়েছে।");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (product) => {
    setBusyId(product._id);
    try {
      const nextActive = product.isActive === false;
      const res = await serverRequest(`/api/shop/products/${product._id}`, {
        method: "PATCH",
        body: { isActive: nextActive },
      });
      const result = await res.json();
      if (!res.ok || !result.success) {
        toast.error(result.message || "স্ট্যাটাস পরিবর্তন করা যায়নি।");
        return;
      }
      setProducts((prev) =>
        prev.map((item) =>
          item._id === product._id ? result.data || { ...item, isActive: nextActive } : item,
        ),
      );
      toast.success(
        nextActive
          ? `"${product.name}" সক্রিয় (Active) করা হয়েছে।`
          : `"${product.name}" নিষ্ক্রিয় (Inactive) করা হয়েছে।`,
      );
      router.refresh();
    } catch (err) {
      toast.error(err?.message || "স্ট্যাটাস আপডেটে সমস্যা হয়েছে।");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `আপনি কি "${product.name}" মুছে ফেলতে চান?\n(স্টক বা ক্রয় ইতিহাস থাকলে এটি স্থায়ীভাবে না মুছে নিষ্ক্রিয় করা হবে।)`,
    );
    if (!confirmed) return;

    setBusyId(product._id);
    try {
      const res = await serverRequest(`/api/shop/products/${product._id}`, {
        method: "DELETE",
      });
      const result = await res.json();
      if (!res.ok || !result.success) {
        toast.error(result.message || "পণ্য মুছে ফেলা যায়নি।");
        return;
      }

      if (result.softDeleted && result.data) {
        setProducts((prev) =>
          prev.map((item) => (item._id === product._id ? result.data : item)),
        );
        toast.info(result.message || "পণ্যটি নিষ্ক্রিয় (Inactive) করা হয়েছে।");
      } else {
        setProducts((prev) => prev.filter((item) => item._id !== product._id));
        toast.success(result.message || "পণ্যটি স্থায়ীভাবে মুছে ফেলা হয়েছে।");
      }
      router.refresh();
    } catch (err) {
      toast.error(err?.message || "পণ্য মুছে ফেলতে সমস্যা হয়েছে।");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface-card border border-border-soft rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-primary">
              AIM Shop — Products (পণ্য তালিকা)
            </h1>
            <p className="text-xs text-text-muted">
              দোকানের সকল পণ্য, ক্রয়-বিক্রয় মূল্য এবং বর্তমান স্টক পরিচালনা করুন
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/shop/stock-in"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-soft bg-surface-subtle hover:bg-surface-tint text-primary text-xs font-bold transition-colors"
          >
            <ArrowDownToLine className="w-4 h-4" />
            Stock In (স্টক-ইন)
          </Link>
          <button
            type="button"
            onClick={fetchProducts}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border-soft bg-surface-card hover:bg-surface-subtle text-text-body text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            রিফ্রেশ
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            নতুন পণ্য যোগ করুন
          </button>
        </div>
      </div>

      {errorBanner && (
        <div className="p-3.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-text-muted">মোট পণ্য</p>
          <p className="text-2xl font-black text-primary mt-1">{stats.total}</p>
        </div>
        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-text-muted">সক্রিয় পণ্য</p>
          <p className="text-2xl font-black text-emerald-700 mt-1">
            {stats.activeCount}
          </p>
        </div>
        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-text-muted">
            লো-স্টক অ্যালার্ট
          </p>
          <p
            className={`text-2xl font-black mt-1 ${
              stats.lowStockCount > 0 ? "text-rose-600" : "text-emerald-700"
            }`}
          >
            {stats.lowStockCount}
          </p>
        </div>
        <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-text-muted">
            মোট স্টক ইউনিট
          </p>
          <p className="text-2xl font-black text-primary mt-1">
            {stats.totalUnits}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-surface-card border border-border-soft rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="পণ্যের নাম, কোড (SKU) বা ক্যাটাগরি দিয়ে খুঁজুন..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs sm:text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body font-semibold focus:outline-hidden focus:ring-2 focus:ring-accent"
          >
            <option value="all">সকল ক্যাটাগরি</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-body px-2.5 py-2 rounded-xl border border-border-soft bg-surface-subtle cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyLowStock}
              onChange={(e) => setOnlyLowStock(e.target.checked)}
              className="rounded accent-rose-600"
            />
            <span>লো-স্টক</span>
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-body px-2.5 py-2 rounded-xl border border-border-soft bg-surface-subtle cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              className="rounded accent-primary"
            />
            <span>নিষ্ক্রিয় সহ</span>
          </label>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-surface-card border border-border-soft rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-surface-tint/70 border-b border-border-soft text-primary">
                <th className="py-3 px-4 font-bold">পণ্য (Product)</th>
                <th className="py-3 px-3 font-bold">কোড / SKU</th>
                <th className="py-3 px-3 font-bold">ক্যাটাগরি</th>
                <th className="py-3 px-3 font-bold text-right">ক্রয় মূল্য</th>
                <th className="py-3 px-3 font-bold text-right">বিক্রয় মূল্য</th>
                <th className="py-3 px-3 font-bold text-center">বর্তমান স্টক</th>
                <th className="py-3 px-3 font-bold text-center">স্ট্যাটাস</th>
                <th className="py-3 px-4 font-bold text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft/60">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 px-4 text-center text-text-muted text-sm"
                  >
                    কোনো পণ্য পাওয়া যায়নি। নতুন পণ্য যোগ করতে উপরের বাটনে ক্লিক
                    করুন।
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const stock = Number(product.currentStock) || 0;
                  const alert =
                    product.lowStockAlert !== undefined &&
                    product.lowStockAlert !== null
                      ? Number(product.lowStockAlert)
                      : 5;
                  const isLow = stock <= alert;
                  const isActive = product.isActive !== false;
                  const isBusy = busyId === product._id;

                  return (
                    <tr
                      key={product._id}
                      className={`hover:bg-surface-subtle/80 transition-colors ${
                        !isActive ? "opacity-65" : ""
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="font-bold text-text-body">
                          {product.name}
                        </div>
                        <div className="text-[11px] text-text-muted">
                          একক: {product.unit || "pcs"} • অ্যালার্ট: ≤ {alert}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-text-muted">
                        {product.code || "—"}
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-surface-tint text-primary border border-border-soft">
                          {product.category || "Other"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-text-body whitespace-nowrap">
                        {formatCurrency(product.buyPrice)}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-primary whitespace-nowrap">
                        {formatCurrency(product.sellPrice)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold whitespace-nowrap ${
                            isLow
                              ? "bg-rose-100 text-rose-700 border border-rose-300"
                              : "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          }`}
                          title={
                            isLow
                              ? `Low Stock Alert (≤ ${alert})`
                              : "Stock Healthy"
                          }
                        >
                          {isLow && <AlertTriangle className="w-3 h-3" />}
                          {stock} {product.unit || "pcs"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-300">
                            <XCircle className="w-3 h-3" />
                            Inactive
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            disabled={isBusy}
                            className="p-1.5 rounded-lg border border-border-soft hover:bg-surface-tint text-primary transition-colors cursor-pointer disabled:opacity-40"
                            title="পণ্য সম্পাদনা (Edit)"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(product)}
                            disabled={isBusy}
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer disabled:opacity-40 ${
                              isActive
                                ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            }`}
                            title={
                              isActive
                                ? "নিষ্ক্রিয় করুন (Deactivate)"
                                : "সক্রিয় করুন (Activate)"
                            }
                          >
                            <Power className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            disabled={isBusy}
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-40"
                            title="পণ্য মুছুন / নিষ্ক্রিয় করুন"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-surface-card border border-border-soft rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden my-auto">
            <div className="px-5 py-3.5 bg-primary text-white flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-black">
                {editingProduct
                  ? "পণ্যের তথ্য সম্পাদনা (Edit Product)"
                  : "নতুন পণ্য যোগ করুন (Add Product)"}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-text-body mb-1">
                    পণ্যের নাম (Product Name) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="যেমন: Arabic Grammar Book"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-body mb-1">
                    কোড / SKU (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, code: e.target.value }))
                    }
                    placeholder="যেমন: BK-101"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body font-mono focus:outline-hidden focus:ring-2 focus:ring-accent"
                  />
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
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-body mb-1">
                    একক (Unit)
                  </label>
                  <select
                    value={form.unit}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, unit: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                  >
                    {DEFAULT_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-body mb-1">
                    লো-স্টক অ্যালার্ট (Low Stock ≤)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.lowStockAlert}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        lowStockAlert: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-body mb-1">
                    ক্রয় মূল্য (Buy Price ৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.buyPrice}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, buyPrice: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-body mb-1">
                    বিক্রয় মূল্য (Sell Price ৳) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={form.sellPrice}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        sellPrice: e.target.value,
                      }))
                    }
                    placeholder="0"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                  />
                </div>

                {!editingProduct ? (
                  <div>
                    <label className="block text-xs font-bold text-text-body mb-1">
                      প্রারম্ভিক স্টক (Initial Stock)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.currentStock}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          currentStock: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-border-soft bg-surface-subtle text-text-body focus:outline-hidden focus:ring-2 focus:ring-accent"
                    />
                  </div>
                ) : (
                  <div className="sm:col-span-2 rounded-xl bg-surface-subtle border border-border-soft px-3 py-2 text-[11px] text-text-muted">
                    বর্তমান স্টক:{" "}
                    <strong className="text-text-body">
                      {editingProduct.currentStock ?? 0}{" "}
                      {editingProduct.unit || "pcs"}
                    </strong>{" "}
                    — স্টক বাড়াতে{" "}
                    <Link
                      href="/dashboard/shop/stock-in"
                      className="text-primary font-bold underline"
                    >
                      Stock In
                    </Link>{" "}
                    ব্যবহার করুন।
                  </div>
                )}

                <div className="flex items-center pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-text-body cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(form.isActive)}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          isActive: e.target.checked,
                        }))
                      }
                      className="rounded accent-primary w-4 h-4"
                    />
                    <span>পণ্য সক্রিয় (Active)</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-soft">
                <button
                  type="button"
                  onClick={closeModal}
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
                  {saving
                    ? "সংরক্ষণ হচ্ছে..."
                    : editingProduct
                      ? "আপডেট করুন"
                      : "পণ্য সংরক্ষণ করুন"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
