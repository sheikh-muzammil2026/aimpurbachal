"use client";

import React, { useState, useMemo, useRef } from "react";
import {
  Wallet,
  PlusCircle,
  Search,
  CheckCircle2,
  Printer,
  ChevronDown,
  ChevronUp,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  FileText,
  AlertTriangle,
} from "lucide-react";
import { serverRequest } from "@/lib/serverActionClient";
import siteConfig from "@/config/siteConfig";
import AdvanceSlipHtmlLayout from "@/components/print/AdvanceSlipHtmlLayout";
import { useReliablePrint } from "@/components/print/VoucherSharedParts";

const PAYMENT_METHODS = [
  { value: "Cash", label: "নগদ (Cash)" },
  { value: "Bank", label: "ব্যাংক (Bank)" },
  { value: "Cheque", label: "চেক (Cheque)" },
  { value: "Bkash", label: "বিকাশ (bKash)" },
  { value: "Nagad", label: "নগদ মোবাইল (Nagad)" },
];

function getTodayLocalDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function AdvanceManagementTab({
  advances = [],
  funds = [],
  loading = false,
  apiBaseUrl = "",
  getAuthHeaders,
  formatBanglaNumber,
  onAdvancesUpdated,
  onCreateLinkedExpense,
  showToast,
}) {
  const defaultAccountNumber =
    funds.find((f) => f.isDefault)?.accountNumber ||
    funds[0]?.accountNumber ||
    siteConfig.finance.defaultAccountNumber;

  const [form, setForm] = useState({
    recipientName: "",
    recipientRole: "",
    phone: "",
    accountNumber: defaultAccountNumber,
    purpose: "",
    issueDate: getTodayLocalDate(),
    paymentMethod: "Cash",
    advanceAmount: "",
    notes: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [statusFilter, setStatusFilter] = useState("active"); // "active" | "settled" | "all"
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  // Settlement modal state
  const [settleTarget, setSettleTarget] = useState(null);
  const [settleDate, setSettleDate] = useState(getTodayLocalDate());
  const [settleNote, setSettleNote] = useState("");
  const [settling, setSettling] = useState(false);

  // Print slip modal state
  const [printTarget, setPrintTarget] = useState(null); // { advance, mode }
  const slipPrintRef = useRef(null);

  const handlePrintSlip = useReliablePrint({
    contentRef: slipPrintRef,
    documentTitle: `Advance-Slip-${printTarget?.advance?.advanceNo || "ADB"}`,
    size: "A5 portrait",
    margin: "0mm",
    extraCss: `
      html, body {
        width: 100% !important;
        height: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
      }
      .advance-slip-a5-sheet {
        width: 148mm !important;
        max-width: 148mm !important;
        min-height: 209mm !important;
        margin: 0 auto !important;
        padding: 6mm !important;
        box-sizing: border-box !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
    `,
  });

  const summary = useMemo(() => {
    const active = advances.filter((a) => a.status === "active");
    const settled = advances.filter((a) => a.status === "settled");
    return {
      activeCount: active.length,
      settledCount: settled.length,
      totalActiveAdvance: active.reduce(
        (s, a) => s + (Number(a.advanceAmount) || 0),
        0,
      ),
      totalActiveAdjusted: active.reduce(
        (s, a) => s + (Number(a.adjustedAmount) || 0),
        0,
      ),
      totalActiveRemaining: active.reduce(
        (s, a) => s + (Number(a.remainingBalance) || 0),
        0,
      ),
    };
  }, [advances]);

  const filteredAdvances = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return advances.filter((adv) => {
      if (statusFilter !== "all" && adv.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(adv.advanceNo || "").toLowerCase().includes(q) ||
        String(adv.recipientName || "").toLowerCase().includes(q) ||
        String(adv.recipientRole || "").toLowerCase().includes(q) ||
        String(adv.phone || "").toLowerCase().includes(q) ||
        String(adv.purpose || "").toLowerCase().includes(q) ||
        String(adv.fundNameBn || "").toLowerCase().includes(q)
      );
    });
  }, [advances, statusFilter, searchQuery]);

  const formatAmt = (val) =>
    formatBanglaNumber(Number(val || 0).toLocaleString("en-US"));

  const handleIssueAdvance = async (e) => {
    e.preventDefault();
    if (!form.recipientName.trim()) {
      showToast?.("প্রাপকের নাম প্রদান করুন।", "error");
      return;
    }
    const amt = parseFloat(form.advanceAmount);
    if (!amt || amt <= 0) {
      showToast?.("সঠিক অগ্রিম টাকার পরিমাণ প্রদান করুন।", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await serverRequest(`${apiBaseUrl}/api/finance/advances`, {
        method: "POST",
        headers: getAuthHeaders
          ? getAuthHeaders(true)
          : { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          accountNumber: form.accountNumber || defaultAccountNumber,
          advanceAmount: amt,
        }),
      });
      const data = await res.json();

      if (data?.success) {
        showToast?.(
          data.message || "অগ্রিম ভাউচার সফলভাবে ইস্যু করা হয়েছে!",
          "success",
        );
        setForm({
          recipientName: "",
          recipientRole: "",
          phone: "",
          accountNumber: form.accountNumber || defaultAccountNumber,
          purpose: "",
          issueDate: getTodayLocalDate(),
          paymentMethod: "Cash",
          advanceAmount: "",
          notes: "",
        });
        await onAdvancesUpdated?.();
        if (data.data) {
          setPrintTarget({ advance: data.data, mode: "issue" });
        }
      } else {
        showToast?.(
          data?.message || "অগ্রিম সংরক্ষণ করতে সমস্যা হয়েছে।",
          "error",
        );
      }
    } catch (err) {
      console.error("Issue advance error:", err);
      showToast?.("অগ্রিম ইস্যু করতে নেটওয়ার্ক ত্রুটি হয়েছে।", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const openSettleModal = (adv) => {
    setSettleTarget(adv);
    setSettleDate(getTodayLocalDate());
    setSettleNote("");
  };

  const handleConfirmSettle = async () => {
    if (!settleTarget?._id) return;
    setSettling(true);
    try {
      const res = await serverRequest(
        `${apiBaseUrl}/api/finance/advances/${settleTarget._id}/settle`,
        {
          method: "POST",
          headers: getAuthHeaders
            ? getAuthHeaders(true)
            : { "Content-Type": "application/json" },
          body: JSON.stringify({
            settledDate: settleDate,
            settlementNote: settleNote,
          }),
        },
      );
      const data = await res.json();
      if (data?.success) {
        showToast?.(
          data.message || "অগ্রিম সফলভাবে সমন্বয় ও ক্লোজ করা হয়েছে!",
          "success",
        );
        setSettleTarget(null);
        await onAdvancesUpdated?.();
        if (data.data) {
          setPrintTarget({ advance: data.data, mode: "settlement" });
        }
      } else {
        showToast?.(
          data?.message || "অগ্রিম সমন্বয় করতে সমস্যা হয়েছে।",
          "error",
        );
      }
    } catch (err) {
      console.error("Settle advance error:", err);
      showToast?.("অগ্রিম সমন্বয়ে ত্রুটি হয়েছে।", "error");
    } finally {
      setSettling(false);
    }
  };

  const settleRawDiff = settleTarget
    ? Number(settleTarget.advanceAmount || 0) -
      Number(settleTarget.adjustedAmount || 0)
    : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>চলমান অগ্রিম হিসাব</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black text-slate-800 mt-1.5">
            {formatBanglaNumber(summary.activeCount)} টি
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            সমন্বিত সম্পন্ন: {formatBanglaNumber(summary.settledCount)} টি
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-emerald-700 text-xs font-bold">
            <span>চলমান মোট অগ্রিম প্রদান</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-800 mt-1.5">
            ৳ {formatAmt(summary.totalActiveAdvance)}
          </p>
          <p className="text-[11px] text-emerald-600/80 mt-0.5">
            সক্রিয় অগ্রিম ভাউচারের যোগফল
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-blue-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-blue-700 text-xs font-bold">
            <span>ভাউচারের মাধ্যমে সমন্বয়কৃত</span>
            <FileText className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-blue-800 mt-1.5">
            ৳ {formatAmt(summary.totalActiveAdjusted)}
          </p>
          <p className="text-[11px] text-blue-600/80 mt-0.5">
            একাধিক ব্যয় ভাউচারে সমন্বিত
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-amber-800 text-xs font-bold">
            <span>অবশিষ্ট অসমন্বিত ব্যালেন্স</span>
            <ArrowDownLeft className="w-4 h-4 text-amber-600" />
          </div>
          <p
            className={`text-2xl font-black mt-1.5 ${
              summary.totalActiveRemaining < 0
                ? "text-rose-700"
                : "text-amber-700"
            }`}
          >
            ৳ {formatAmt(summary.totalActiveRemaining)}
          </p>
          <p className="text-[11px] text-amber-700/80 mt-0.5">
            সমন্বয় বা ফেরত অপেক্ষমাণ
          </p>
        </div>
      </div>

      {/* Issue New Advance Form */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-800 to-emerald-950 px-5 py-3.5 text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="text-base font-bold leading-tight">
                নতুন অগ্রিম প্রদান (Issue Advance)
              </h2>
              <p className="text-[11px] text-emerald-100/80">
                ইউনিক ভাউচার আইডি (ADB-ddmmyy001) স্বয়ংক্রিয়ভাবে তৈরি হবে
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleIssueAdvance} className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                প্রাপকের নাম <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.recipientName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, recipientName: e.target.value }))
                }
                placeholder="যেমন: মাওলানা আব্দুর রহিম"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                পদবি / দায়িত্ব
              </label>
              <input
                type="text"
                value={form.recipientRole}
                onChange={(e) =>
                  setForm((p) => ({ ...p, recipientRole: e.target.value }))
                }
                placeholder="যেমন: শিক্ষক / ক্রয় প্রতিনিধি"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                মোবাইল নম্বর
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) =>
                  setForm((p) => ({ ...p, phone: e.target.value }))
                }
                placeholder="01XXXXXXXXX"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ফান্ড / ব্যাংক হিসাব <span className="text-rose-500">*</span>
              </label>
              <select
                value={form.accountNumber}
                onChange={(e) =>
                  setForm((p) => ({ ...p, accountNumber: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
              >
                {funds.map((f, idx) => (
                  <option
                    key={f.fundKey || f.accountNumber || idx}
                    value={f.accountNumber || f.fundKey || ""}
                  >
                    {f.nameBn || f.name}
                    {f.accountNumber ? ` (${f.accountNumber.slice(-4)})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                প্রদানের তারিখ <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={form.issueDate}
                onChange={(e) =>
                  setForm((p) => ({ ...p, issueDate: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                পরিশোধের মাধ্যম
              </label>
              <select
                value={form.paymentMethod}
                onChange={(e) =>
                  setForm((p) => ({ ...p, paymentMethod: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.value} value={pm.value}>
                    {pm.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                অগ্রিম প্রদানের উদ্দেশ্য / বিবরণ
              </label>
              <input
                type="text"
                value={form.purpose}
                onChange={(e) =>
                  setForm((p) => ({ ...p, purpose: e.target.value }))
                }
                placeholder="যেমন: বোর্ডিং বাজার, স্টেশনারি ও ইলেকট্রিক সামগ্রী ক্রয় বাবদ"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-800 mb-1">
                অগ্রিম প্রদানের পরিমাণ (৳) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={form.advanceAmount}
                onChange={(e) =>
                  setForm((p) => ({ ...p, advanceAmount: e.target.value }))
                }
                placeholder="যেমন: 50000"
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-emerald-400 text-sm font-bold text-emerald-900 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <input
              type="text"
              value={form.notes}
              onChange={(e) =>
                setForm((p) => ({ ...p, notes: e.target.value }))
              }
              placeholder="অতিরিক্ত মন্তব্য (ঐচ্ছিক)"
              className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white rounded-xl text-sm font-bold flex items-center gap-2 transition-colors shadow-xs cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              {submitting ? "সংরক্ষণ হচ্ছে..." : "অগ্রিম ইস্যু করুন ও স্লিপ দেখুন"}
            </button>
          </div>
        </form>
      </div>

      {/* Active & Settled Advances Tracker Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "active", label: `চলমান (${formatBanglaNumber(summary.activeCount)})` },
              { id: "settled", label: `সমন্বিত (${formatBanglaNumber(summary.settledCount)})` },
              { id: "all", label: `সকল (${formatBanglaNumber(advances.length)})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-emerald-700 text-white shadow-xs"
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
              placeholder="ADB আইডি, প্রাপক বা উদ্দেশ্য খুঁজুন..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            অগ্রিম হিসাবের তালিকা লোড হচ্ছে...
          </div>
        ) : filteredAdvances.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            এই ফিল্টারে কোনো অগ্রিম হিসাব পাওয়া যায়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <th className="px-4 py-3">অগ্রিম নং ও তারিখ</th>
                  <th className="px-4 py-3">প্রাপকের নাম ও উদ্দেশ্য</th>
                  <th className="px-4 py-3 text-right">মোট অগ্রিম</th>
                  <th className="px-4 py-3 text-right">সমন্বয়কৃত ব্যয়</th>
                  <th className="px-4 py-3 text-right">অবশিষ্ট ব্যালেন্স</th>
                  <th className="px-4 py-3 text-center">স্ট্যাটাস</th>
                  <th className="px-4 py-3 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAdvances.map((adv) => {
                  const isExpanded = expandedId === adv._id;
                  const linkedVouchers = Array.isArray(adv.linkedVouchers)
                    ? adv.linkedVouchers
                    : [];
                  const rem = Number(adv.remainingBalance) || 0;

                  return (
                    <React.Fragment key={adv._id}>
                      <tr className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3 align-top">
                          <div className="font-mono font-bold text-emerald-800 text-xs">
                            {adv.advanceNo}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {formatBanglaNumber(adv.issueDate)}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {adv.fundNameBn || adv.fundName}
                          </div>
                        </td>

                        <td className="px-4 py-3 align-top">
                          <div className="font-bold text-slate-800">
                            {adv.recipientName}
                          </div>
                          {(adv.recipientRole || adv.phone) && (
                            <div className="text-[11px] text-slate-500">
                              {[adv.recipientRole, adv.phone]
                                .filter(Boolean)
                                .join(" • ")}
                            </div>
                          )}
                          {adv.purpose && (
                            <div className="text-[11px] text-slate-600 mt-0.5 line-clamp-1">
                              {adv.purpose}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right align-top font-bold text-slate-800 whitespace-nowrap">
                          ৳ {formatAmt(adv.advanceAmount)}
                        </td>

                        <td className="px-4 py-3 text-right align-top whitespace-nowrap">
                          <div className="font-bold text-rose-700">
                            ৳ {formatAmt(adv.adjustedAmount)}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : adv._id)
                            }
                            className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                          >
                            {formatBanglaNumber(linkedVouchers.length)}টি ভাউচার
                            {isExpanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        </td>

                        <td className="px-4 py-3 text-right align-top whitespace-nowrap">
                          {adv.status === "settled" ? (
                            <div className="space-y-0.5">
                              <span className="font-bold text-emerald-700">
                                ৳ ০ (নিষ্পত্তি)
                              </span>
                              {Number(adv.returnedAmount) > 0 && (
                                <div className="text-[10px] text-emerald-700">
                                  ফেরত: ৳ {formatAmt(adv.returnedAmount)}
                                </div>
                              )}
                              {Number(adv.extraPaidAmount) > 0 && (
                                <div className="text-[10px] text-amber-700">
                                  অতিরিক্ত পরিশোধ: ৳{" "}
                                  {formatAmt(adv.extraPaidAmount)}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div>
                              <span
                                className={`font-black ${
                                  rem < 0
                                    ? "text-rose-700"
                                    : rem === 0
                                      ? "text-emerald-700"
                                      : "text-amber-700"
                                }`}
                              >
                                ৳ {formatAmt(rem)}
                              </span>
                              {rem < 0 && (
                                <div className="text-[10px] text-rose-600 font-semibold">
                                  প্রাপক পাবেন ৳ {formatAmt(Math.abs(rem))}
                                </div>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3 text-center align-top">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              adv.status === "settled"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {adv.status === "settled" ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" /> সমন্বিত
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3" /> চলমান
                              </>
                            )}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-right align-top">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setPrintTarget({ advance: adv, mode: "auto" })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              title="অগ্রিম স্লিপ প্রিন্ট করুন"
                            >
                              <Printer className="w-3.5 h-3.5" /> স্লিপ
                            </button>

                            {adv.status === "active" && (
                              <>
                                {onCreateLinkedExpense && (
                                  <button
                                    type="button"
                                    onClick={() => onCreateLinkedExpense(adv)}
                                    className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                    title="এই অগ্রিম থেকে ব্যয় ভাউচার তৈরি করুন"
                                  >
                                    <ArrowUpRight className="w-3.5 h-3.5" /> ব্যয় ভাউচার
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openSettleModal(adv)}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" /> হিসাব সমন্বয় / ক্লোজ করুন
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Linked Expense Vouchers Row */}
                      {isExpanded && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={7} className="px-6 py-3">
                            <div className="bg-white rounded-xl border border-slate-200 p-3">
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="text-xs font-bold text-slate-700">
                                  সংযুক্ত ব্যয় ভাউচার তালিকা ({adv.advanceNo})
                                </h4>
                                {adv.status === "settled" && adv.settledDate && (
                                  <span className="text-[11px] text-emerald-700 font-semibold">
                                    সমন্বয়ের তারিখ:{" "}
                                    {formatBanglaNumber(adv.settledDate)}
                                    {adv.settlementNote
                                      ? ` — ${adv.settlementNote}`
                                      : ""}
                                  </span>
                                )}
                              </div>

                              {linkedVouchers.length === 0 ? (
                                <p className="text-xs text-slate-500 py-2">
                                  এখনো কোনো ব্যয় ভাউচার এই অগ্রিমের সাথে যুক্ত করা হয়নি।
                                </p>
                              ) : (
                                <table className="w-full text-xs border-collapse">
                                  <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                                      <th className="px-2.5 py-1.5 text-left">ভাউচার নং</th>
                                      <th className="px-2.5 py-1.5 text-left">তারিখ</th>
                                      <th className="px-2.5 py-1.5 text-left">ব্যয়ের খাতসমূহ</th>
                                      <th className="px-2.5 py-1.5 text-center">স্ট্যাটাস</th>
                                      <th className="px-2.5 py-1.5 text-right">পরিমাণ</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {linkedVouchers.map((v) => (
                                      <tr key={v._id}>
                                        <td className="px-2.5 py-1.5 font-mono font-bold text-slate-800">
                                          {v.voucherNo}
                                        </td>
                                        <td className="px-2.5 py-1.5 text-slate-600">
                                          {formatBanglaNumber(v.date)}
                                        </td>
                                        <td className="px-2.5 py-1.5 text-slate-700">
                                          {Array.isArray(v.items)
                                            ? v.items
                                                .map(
                                                  (it) =>
                                                    `${it.head} (৳${formatAmt(it.amount)})`,
                                                )
                                                .join(", ")
                                            : "—"}
                                        </td>
                                        <td className="px-2.5 py-1.5 text-center">
                                          <span
                                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                              v.status === "pending"
                                                ? "bg-amber-100 text-amber-800"
                                                : "bg-emerald-100 text-emerald-800"
                                            }`}
                                          >
                                            {v.status === "pending"
                                              ? "অনুমোদন অপেক্ষমাণ"
                                              : "অনুমোদিত"}
                                          </span>
                                        </td>
                                        <td className="px-2.5 py-1.5 text-right font-bold text-rose-700">
                                          ৳ {formatAmt(v.totalExpense)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Settlement Confirmation Modal */}
      {settleTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="bg-emerald-900 text-white px-5 py-3.5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">
                  অগ্রিম চূড়ান্ত সমন্বয় ও ক্লোজ করুন
                </h3>
                <p className="text-[11px] text-emerald-200 font-mono">
                  {settleTarget.advanceNo} — {settleTarget.recipientName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettleTarget(null)}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 rounded-xl border border-slate-200 p-3.5 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-600">মোট অগ্রিম প্রদান:</span>
                  <span className="font-bold text-slate-900">
                    ৳ {formatAmt(settleTarget.advanceAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    মোট সমন্বয়কৃত ব্যয় (
                    {formatBanglaNumber(settleTarget.linkedVoucherCount || 0)}টি
                    ভাউচার):
                  </span>
                  <span className="font-bold text-rose-700">
                    ৳ {formatAmt(settleTarget.adjustedAmount)}
                  </span>
                </div>
                <div className="border-t border-slate-200 pt-2 flex justify-between items-center">
                  {settleRawDiff > 0 ? (
                    <>
                      <span className="font-bold text-emerald-800">
                        ক্যাশে নগদ ফেরত জমা হবে:
                      </span>
                      <span className="text-base font-black text-emerald-700">
                        ৳ {formatAmt(settleRawDiff)}
                      </span>
                    </>
                  ) : settleRawDiff < 0 ? (
                    <>
                      <span className="font-bold text-amber-800">
                        প্রাপককে অতিরিক্ত পরিশোধ করতে হবে:
                      </span>
                      <span className="text-base font-black text-amber-700">
                        ৳ {formatAmt(Math.abs(settleRawDiff))}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-bold text-emerald-800">
                        ব্যালেন্স পার্থক্য:
                      </span>
                      <span className="text-base font-black text-emerald-700">
                        ৳ ০ (সম্পূর্ণ সমান)
                      </span>
                    </>
                  )}
                </div>
              </div>

              {settleRawDiff > 0 && (
                <div className="flex items-start gap-2 bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>
                    এই ক্লোজ নিশ্চিত করলে <strong>৳ {formatAmt(settleRawDiff)}</strong>{" "}
                    নগদ ফেরত হিসেবে ফান্ডের ব্যালেন্সে যোগ হয়ে যাবে।
                  </p>
                </div>
              )}

              {settleRawDiff < 0 && (
                <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3 text-amber-900">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>
                    ব্যয় অগ্রিমের চেয়ে বেশি হওয়ায়{" "}
                    <strong>৳ {formatAmt(Math.abs(settleRawDiff))}</strong>{" "}
                    অতিরিক্ত পরিশোধ হিসেবে ফান্ড থেকে সমন্বয় হবে।
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    সমন্বয়ের তারিখ
                  </label>
                  <input
                    type="date"
                    value={settleDate}
                    onChange={(e) => setSettleDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    সমন্বয় নোট (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={settleNote}
                    onChange={(e) => setSettleNote(e.target.value)}
                    placeholder="যেমন: অবশিষ্ট টাকা নগদ ক্যাশে জমা হয়েছে"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSettleTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  disabled={settling}
                  onClick={handleConfirmSettle}
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {settling ? "সমন্বয় হচ্ছে..." : "নিশ্চিত করুন ও স্লিপ প্রিন্ট করুন"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* A5 Advance Issue / Settlement Print Preview Modal */}
      {printTarget?.advance && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-amber-300" />
                <span className="text-xs font-bold">
                  অগ্রিম স্লিপ প্রিন্ট প্রিভিউ —{" "}
                  <span className="font-mono text-amber-300">
                    {printTarget.advance.advanceNo}
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePrintSlip()}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> প্রিন্ট স্লিপ (A5)
                </button>
                <button
                  type="button"
                  onClick={() => setPrintTarget(null)}
                  className="p-1.5 rounded-xl hover:bg-white/15 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-100 overflow-y-auto flex justify-center">
              <div ref={slipPrintRef} className="shadow-md bg-white">
                <AdvanceSlipHtmlLayout
                  advance={printTarget.advance}
                  mode={printTarget.mode || "auto"}
                  formatBanglaNumber={formatBanglaNumber}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
