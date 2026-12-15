"use client";

import React, { useState, useMemo, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import {
  Clock,
  Search,
  RefreshCw,
  Eye,
  CheckCircle,
  AlertCircle,
  Loader2,
  Trash2,
  Edit3,
  X,
  Plus,
  Printer,
} from "lucide-react";
import { serverRequest } from "@/lib/serverActionClient";
import IncomeVoucherHtmlLayout from "@/components/dashboard/finance/IncomeVoucherHtmlLayout";
import ExpenseVoucherHtmlLayout from "@/components/dashboard/finance/ExpenseVoucherHtmlLayout";
import ExpenseVoucherPdfActions from "@/components/dashboard/finance/ExpenseVoucherPdfActions";

const IncomeVoucherPdfActions = dynamic(
  () => import("@/components/dashboard/finance/IncomeVoucherPdfActions"),
  {
    ssr: false,
    loading: () => (
      <button
        disabled
        className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 opacity-60 cursor-not-allowed"
      >
        <Printer className="w-4 h-4 animate-spin" /> লোড হচ্ছে...
      </button>
    ),
  },
);

const API_BASE_URL =
  process.env.NEXT_PUBLIC_SERVER_API ||
  process.env.NEXT_PUBLIC_SERVER_URL ||
  "http://localhost:5000";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const formatBanglaNumber = (val) =>
  String(val ?? "").replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)] || d);

const parsePayerName = (payerName = "") => {
  if (!payerName) return { donorName: "N/A", studentId: "" };
  if (payerName.includes(" / ")) {
    const parts = payerName.split(" / ");
    return { donorName: parts[0] || "N/A", studentId: parts[1] || "" };
  }
  return { donorName: payerName, studentId: "" };
};

export default function PendingVouchersClientPage({
  initialPending = null,
  initialUser = null,
}) {
  const [vouchers, setVouchers] = useState(() =>
    Array.isArray(initialPending?.data) ? initialPending.data : [],
  );
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [typeFilter, setTypeFilter] = useState("all"); // "all" | "expense" | "income"
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState({ type: "", msg: "" });

  // Preview / Print modal
  const [printData, setPrintData] = useState(null);
  const incomeVoucherRef = useRef(null);
  const expenseVoucherRef = useRef(null);

  // Inline Edit modal
  const [editTarget, setEditTarget] = useState(null);
  const [editSaving, setEditSaving] = useState(false);

  const showToast = useCallback((type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast({ type: "", msg: "" }), 4500);
  }, []);

  const getAuthHeaders = useCallback(
    (includeJson = false) => {
      const headers = {};
      if (includeJson) headers["Content-Type"] = "application/json";
      if (initialUser?.email) headers["x-user-email"] = initialUser.email;
      if (initialUser?.role) headers["x-user-role"] = initialUser.role;
      return headers;
    },
    [initialUser],
  );

  const fetchPending = useCallback(async () => {
    setLoading(true);
    try {
      const res = await serverRequest(
        `${API_BASE_URL}/api/finance/pending-vouchers`,
        { headers: getAuthHeaders(false) },
      );
      const data = await res.json();
      if (data?.success) {
        setVouchers(Array.isArray(data.data) ? data.data : []);
      } else {
        showToast("error", data?.message || "পেন্ডিং ভাউচার লোড করা যায়নি।");
      }
    } catch (err) {
      console.error("Fetch pending vouchers error:", err);
      showToast("error", "সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders, showToast]);

  const handleApprove = async (tx) => {
    if (!window.confirm("আপনি কি নিশ্চিত যে এই ভাউচারটি অনুমোদন করতে চান?")) {
      return;
    }
    setActionLoadingId(tx._id);
    try {
      const res = await serverRequest(`${API_BASE_URL}/api/finance/approve`, {
        method: "PUT",
        headers: getAuthHeaders(true),
        body: JSON.stringify({ id: tx._id, type: tx.type }),
      });
      const data = await res.json();
      if (data?.success) {
        showToast("success", "ভাউচারটি সফলভাবে অনুমোদন করা হয়েছে!");
        await fetchPending();
      } else {
        showToast("error", data?.message || "অনুমোদন করা যায়নি।");
      }
    } catch (err) {
      console.error("Approve voucher error:", err);
      showToast("error", "অনুমোদন করতে সমস্যা হয়েছে।");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDelete = async (tx) => {
    if (!window.confirm("আপনি কি নিশ্চিত যে এই পেন্ডিং ভাউচারটি মুছে ফেলতে চান?")) {
      return;
    }
    setActionLoadingId(tx._id);
    try {
      const res = await serverRequest(`${API_BASE_URL}/api/finance/delete`, {
        method: "DELETE",
        headers: getAuthHeaders(true),
        body: JSON.stringify({ id: tx._id, type: tx.type }),
      });
      const data = await res.json();
      if (data?.success) {
        showToast("success", "পেন্ডিং ভাউচারটি সফলভাবে মুছে ফেলা হয়েছে!");
        await fetchPending();
      } else {
        showToast("error", data?.message || "মুছে ফেলা যায়নি।");
      }
    } catch (err) {
      console.error("Delete voucher error:", err);
      showToast("error", "মুছে ফেলতে সমস্যা হয়েছে।");
    } finally {
      setActionLoadingId(null);
    }
  };

  const openEditModal = (tx) => {
    setEditTarget({
      ...tx,
      items: Array.isArray(tx.items)
        ? tx.items.map((it) => ({
            head: it.head || "",
            amount: String(it.amount ?? ""),
            institutionName: it.institutionName || "",
            shopVoucher: it.shopVoucher || "",
          }))
        : [],
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTarget?._id) return;
    const validItems = (editTarget.items || []).filter(
      (it) => String(it.head || "").trim() && parseFloat(it.amount) > 0,
    );
    if (validItems.length === 0) {
      showToast("error", "কমপক্ষে একটি খাত ও সঠিক টাকার পরিমাণ প্রদান করুন।");
      return;
    }

    setEditSaving(true);
    try {
      const isIncome = editTarget.type === "income";
      const url = isIncome
        ? `${API_BASE_URL}/api/finance/income/${editTarget._id}`
        : `${API_BASE_URL}/api/finance/expense/${editTarget._id}`;

      const payload = isIncome
        ? {
            receiptNo: editTarget.receiptNo,
            accountNumber: editTarget.accountNumber,
            payerName: editTarget.payerName,
            payerType: editTarget.payerType,
            donorName: editTarget.donorName,
            studentId: editTarget.studentId,
            studentName: editTarget.studentName,
            className: editTarget.className,
            discount: editTarget.discount || 0,
            lateFee: editTarget.lateFee || 0,
            date: editTarget.date,
            month:
              (editTarget.date || "").slice(0, 7) || editTarget.month,
            paymentMethod: editTarget.paymentMethod || "Cash",
            description: editTarget.description || "",
            items: validItems,
          }
        : {
            voucherNo: editTarget.voucherNo,
            accountNumber: editTarget.accountNumber,
            receiverName: editTarget.receiverName,
            advanceId: editTarget.advanceId || "",
            advanceAmount: editTarget.advanceAmount || 0,
            chequeNo: editTarget.chequeNo || "",
            date: editTarget.date,
            month:
              (editTarget.date || "").slice(0, 7) || editTarget.month,
            description: editTarget.description || "",
            reimbursement: editTarget.reimbursement || null,
            items: validItems,
          };

      const res = await serverRequest(url, {
        method: "PUT",
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data?.success) {
        showToast("success", "পেন্ডিং ভাউচার সফলভাবে আপডেট করা হয়েছে!");
        setEditTarget(null);
        await fetchPending();
      } else {
        showToast("error", data?.message || "ভাউচার আপডেট করা যায়নি।");
      }
    } catch (err) {
      console.error("Save pending edit error:", err);
      showToast("error", "আপডেট করতে সমস্যা হয়েছে।");
    } finally {
      setEditSaving(false);
    }
  };

  const summary = useMemo(() => {
    const exp = vouchers.filter((v) => v.type === "expense");
    const inc = vouchers.filter((v) => v.type === "income");
    return {
      total: vouchers.length,
      expenseCount: exp.length,
      incomeCount: inc.length,
      totalAmount: vouchers.reduce(
        (s, v) => s + Number(v.totalExpense || v.totalIncome || 0),
        0,
      ),
    };
  }, [vouchers]);

  const filteredVouchers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vouchers.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (!q) return true;
      const hay = [
        tx.voucherNo,
        tx.receiptNo,
        tx.advanceNo,
        tx.receiverName,
        tx.payerName,
        tx.description,
        tx.fundNameBn,
        ...(Array.isArray(tx.items) ? tx.items.map((i) => i.head) : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [vouchers, typeFilter, searchQuery]);

  return (
    <div className="space-y-6 w-full max-w-full overflow-x-hidden">
      {/* Toast Notification */}
      {toast.msg && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-white text-xs font-bold ${
            toast.type === "error" ? "bg-rose-600" : "bg-emerald-600"
          }`}
        >
          {toast.type === "error" ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-primary flex items-center gap-2">
            <Clock className="w-6 h-6 text-amber-600" />
            <span>পেন্ডিং ভাউচার অনুমোদন ও ব্যবস্থাপনা</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            অনুমোদনের জন্য অপেক্ষারত ব্যয় ও আয় ভাউচার যাচাই, সম্পাদনা, অনুমোদন ও প্রিন্ট করুন
          </p>
        </div>

        <button
          type="button"
          onClick={fetchPending}
          disabled={loading}
          className="self-start sm:self-auto px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          রিফ্রেশ করুন
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-xs">
          <p className="text-xs font-bold text-amber-800">মোট পেন্ডিং ভাউচার</p>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {formatBanglaNumber(summary.total)} টি
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            ব্যয়: {formatBanglaNumber(summary.expenseCount)} টি • আয়:{" "}
            {formatBanglaNumber(summary.incomeCount)} টি
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-rose-200 p-4 shadow-xs">
          <p className="text-xs font-bold text-rose-700">পেন্ডিং ব্যয় ভাউচার</p>
          <p className="text-2xl font-black text-rose-800 mt-1">
            {formatBanglaNumber(summary.expenseCount)} টি
          </p>
          <p className="text-[11px] text-rose-600/80 mt-0.5">
            অনুমোদনের পর মূল ব্যয় হিসাবে যুক্ত হবে
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-bold text-slate-600">মোট পেন্ডিং পরিমাণ</p>
          <p className="text-2xl font-black text-slate-900 mt-1">
            ৳ {formatBanglaNumber(summary.totalAmount.toLocaleString("bn-BD"))}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            অনুমোদন অপেক্ষমাণ সর্বমোট লেনদেন
          </p>
        </div>
      </div>

      {/* Filters & Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {[
              { id: "all", label: `সকল (${formatBanglaNumber(summary.total)})` },
              {
                id: "expense",
                label: `ব্যয় (${formatBanglaNumber(summary.expenseCount)})`,
              },
              {
                id: "income",
                label: `আয় (${formatBanglaNumber(summary.incomeCount)})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  typeFilter === tab.id
                    ? "bg-emerald-800 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ভাউচার নং, ADB আইডি, নাম বা খাত খুঁজুন..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center py-12 gap-2">
            <Loader2 className="w-8 h-8 text-emerald-800 animate-spin" />
            <span className="text-xs text-slate-500 font-bold">লোড হচ্ছে...</span>
          </div>
        ) : filteredVouchers.length === 0 ? (
          <div className="text-center py-12 text-xs text-slate-400 font-semibold">
            কোনো পেন্ডিং ভাউচার পাওয়া যায়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                  <th className="p-3 text-center w-14">প্রকার</th>
                  <th className="p-3">তারিখ</th>
                  <th className="p-3">রসিদ/ভাউচার নং</th>
                  <th className="p-3">নাম (দাতা/গ্রহীতা)</th>
                  <th className="p-3">খাত ও বিবরণ</th>
                  <th className="p-3 text-right">টাকার পরিমাণ</th>
                  <th className="p-3 text-center w-56">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                {filteredVouchers.map((tx) => {
                  const isBusy = actionLoadingId === tx._id;
                  return (
                    <tr
                      key={tx._id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="p-3 text-center">
                        {tx.type === "income" ? (
                          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full font-bold inline-block">
                            আয়
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-rose-50 text-rose-800 border border-rose-200 rounded-full font-bold inline-block">
                            ব্যয়
                          </span>
                        )}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {formatBanglaNumber(tx.date)}
                      </td>
                      <td className="p-3 font-mono font-bold text-slate-900">
                        <div>
                          {tx.type === "income" ? tx.receiptNo : tx.voucherNo}
                        </div>
                        {tx.type === "expense" && tx.advanceNo && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                            অগ্রিম সমন্বয় ({tx.advanceNo})
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-slate-800">
                        {tx.type === "income" ? tx.payerName : tx.receiverName}
                      </td>
                      <td className="p-3">
                        <div className="text-slate-800 font-bold">
                          {(tx.items || []).map((it) => it.head).join(", ")}
                        </div>
                        {tx.accountNumber && (
                          <span className="inline-block text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 mt-1">
                            🏦 {tx.fundNameBn || tx.fundName || tx.accountNumber}{" "}
                            ({tx.accountNumber.slice(-4)})
                          </span>
                        )}
                        {tx.description && (
                          <span className="text-[10px] text-slate-400 block font-normal mt-0.5">
                            {tx.description}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right font-black text-slate-900 whitespace-nowrap">
                        ৳{" "}
                        {formatBanglaNumber(
                          (tx.totalIncome || tx.totalExpense || 0).toLocaleString(
                            "bn-BD",
                          ),
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPrintData(tx)}
                            className="px-2.5 py-1.5 bg-slate-700 hover:bg-slate-900 text-white rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer"
                            title="ভাউচার দেখুন / প্রিন্ট করুন"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>দেখুন</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleApprove(tx)}
                            className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-900 disabled:opacity-50 text-white rounded-lg text-[10px] font-black cursor-pointer"
                          >
                            এপ্রুভ
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditModal(tx)}
                            className="px-2.5 py-1.5 bg-blue-700 hover:bg-blue-900 disabled:opacity-50 text-white rounded-lg text-[10px] font-black flex items-center gap-0.5 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" /> ইডিট
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(tx)}
                            className="px-2.5 py-1.5 bg-rose-700 hover:bg-rose-900 disabled:opacity-50 text-white rounded-lg text-[10px] font-black flex items-center gap-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> ডিলিট
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inline Pending Voucher Edit Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">পেন্ডিং ভাউচার সম্পাদনা</h3>
                <p className="text-[11px] text-slate-300 font-mono">
                  {editTarget.type === "income"
                    ? editTarget.receiptNo
                    : editTarget.voucherNo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEdit}
              className="p-5 space-y-4 overflow-y-auto text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    তারিখ
                  </label>
                  <input
                    type="date"
                    required
                    value={editTarget.date || ""}
                    onChange={(e) =>
                      setEditTarget((p) => ({ ...p, date: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {editTarget.type === "income"
                      ? "দাতা / শিক্ষার্থীর নাম"
                      : "খরচকারী / গ্রহীতার নাম"}
                  </label>
                  <input
                    type="text"
                    required
                    value={
                      editTarget.type === "income"
                        ? editTarget.payerName || ""
                        : editTarget.receiverName || ""
                    }
                    onChange={(e) =>
                      setEditTarget((p) =>
                        p.type === "income"
                          ? { ...p, payerName: e.target.value }
                          : { ...p, receiverName: e.target.value },
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700">খাতসমূহ</label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditTarget((p) => ({
                        ...p,
                        items: [
                          ...(p.items || []),
                          {
                            head: "",
                            amount: "",
                            institutionName: "",
                            shopVoucher: "",
                          },
                        ],
                      }))
                    }
                    className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> খাত যোগ করুন
                  </button>
                </div>

                {(editTarget.items || []).map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      required
                      placeholder="খাতের নাম"
                      value={item.head}
                      onChange={(e) => {
                        const next = [...editTarget.items];
                        next[idx] = { ...next[idx], head: e.target.value };
                        setEditTarget((p) => ({ ...p, items: next }));
                      }}
                      className="col-span-7 px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      placeholder="টাকা"
                      value={item.amount}
                      onChange={(e) => {
                        const next = [...editTarget.items];
                        next[idx] = { ...next[idx], amount: e.target.value };
                        setEditTarget((p) => ({ ...p, items: next }));
                      }}
                      className="col-span-4 px-3 py-2 rounded-xl border border-slate-300 text-right font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="button"
                      disabled={editTarget.items.length <= 1}
                      onClick={() => {
                        const next = editTarget.items.filter((_, i) => i !== idx);
                        setEditTarget((p) => ({ ...p, items: next }));
                      }}
                      className="col-span-1 p-2 text-rose-600 hover:bg-rose-50 rounded-lg disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  বিবরণ / মন্তব্য
                </label>
                <textarea
                  rows={2}
                  value={editTarget.description || ""}
                  onChange={(e) =>
                    setEditTarget((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold cursor-pointer"
                >
                  {editSaving ? "আপডেট হচ্ছে..." : "পরিবর্তন সংরক্ষণ করুন"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Voucher View & Print Modal */}
      {printData && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`bg-white rounded-2xl shadow-2xl border border-slate-200 w-full ${
              printData.type === "income" ? "max-w-5xl" : "max-w-2xl"
            } overflow-hidden flex flex-col max-h-[92vh]`}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-xs sm:text-sm font-bold text-slate-800">
                {printData.type === "income"
                  ? "আদায় রসিদ প্রিভিউ (পেন্ডিং)"
                  : "ব্যয় ভাউচার প্রিভিউ (পেন্ডিং)"}
              </h3>
              <button
                type="button"
                onClick={() => setPrintData(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-auto flex-1 bg-slate-100 flex justify-center">
              {printData.type === "income" ? (
                <div
                  ref={incomeVoucherRef}
                  className="bg-white border border-slate-300 shadow-md inline-block"
                >
                  <IncomeVoucherHtmlLayout
                    tx={printData}
                    formatBanglaNumber={formatBanglaNumber}
                    parsePayerName={parsePayerName}
                  />
                </div>
              ) : (
                <div
                  ref={expenseVoucherRef}
                  className="bg-white border border-slate-300 shadow-md inline-block"
                >
                  <ExpenseVoucherHtmlLayout
                    tx={printData}
                    formatBanglaNumber={formatBanglaNumber}
                    parsePayerName={parsePayerName}
                  />
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setPrintData(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                বন্ধ করুন
              </button>
              {printData.type === "income" ? (
                <IncomeVoucherPdfActions
                  tx={printData}
                  contentRef={incomeVoucherRef}
                />
              ) : (
                <ExpenseVoucherPdfActions
                  tx={printData}
                  contentRef={expenseVoucherRef}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
