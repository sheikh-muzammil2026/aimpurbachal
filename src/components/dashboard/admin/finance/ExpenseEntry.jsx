"use client";

import { serverRequest } from "@/lib/serverActionClient";
import siteConfig from "@/config/siteConfig";
import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { Plus, Trash2, Loader2, RefreshCw, AlertTriangle, Wallet, Banknote } from 'lucide-react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

export default function ExpenseEntry({
  expenseForm,
  setExpenseForm,
  EXPENSE_HEADS,
  FUND_ACCOUNTS = [],
  activeAdvances = [],
  loading,
  onSubmit,
  onReimbursementStatusUpdate,
  setActiveTab,
  formatBanglaNumber,
  isEditing = false
}) {
  const [isVoucherLoading, setIsVoucherLoading] = useState(false);
  const [pendingReimbursement, setPendingReimbursement] = useState(null);
  const [isStatusUpdating, setIsStatusUpdating] = useState(false);
  const prevDateRef = useRef(expenseForm.date);

  // Dedicated Auto Voucher ID Generator
  const fetchNextVoucherNo = useCallback(async () => {
    if (isEditing || !expenseForm.date) return;
    const dateParts = expenseForm.date.split('-');
    if (dateParts.length < 2) return;
    const yy = dateParts[0].slice(-2);
    const mm = dateParts[1];
    const prefix = `EXP-${mm}${yy}`;

    try {
      setIsVoucherLoading(true);
      const res = await serverRequest(`${API_BASE_URL}/api/finance/next-receipt-no?date=${expenseForm.date}&type=expense`);
      const data = await res.json();
      if (data.success && data.nextReceiptNo) {
        setExpenseForm(prev => ({
          ...prev,
          voucherNo: data.nextReceiptNo
        }));
        return;
      }
      setExpenseForm(prev => ({ ...prev, voucherNo: `${prefix}0001` }));
    } catch (err) {
      console.error("Error generating dynamic Voucher ID:", err);
      setExpenseForm(prev => ({ ...prev, voucherNo: `${prefix}0001` }));
    } finally {
      setIsVoucherLoading(false);
    }
  }, [expenseForm.date, isEditing, setExpenseForm]);

  // Auto Voucher ID Generation on date change or initial/reset load
  useEffect(() => {
    if (isEditing) return;
    const dateChanged = prevDateRef.current !== expenseForm.date;
    prevDateRef.current = expenseForm.date;

    if (!expenseForm.voucherNo || dateChanged) {
      fetchNextVoucherNo();
    }
  }, [expenseForm.date, expenseForm.voucherNo, isEditing, fetchNextVoucherNo]);

  // Handlers for Items list
  const handleAddRow = () => {
    setExpenseForm({
      ...expenseForm,
      items: [...expenseForm.items, { head: EXPENSE_HEADS[0], amount: '', institutionName: '', shopName: '', shopVoucher: '' }]
    });
  };

  const handleRemoveRow = (index) => {
    const newItems = [...expenseForm.items];
    newItems.splice(index, 1);
    setExpenseForm({ ...expenseForm, items: newItems });
  };

  const handleRowChange = (index, field, value) => {
    const newItems = [...expenseForm.items];
    newItems[index][field] = value;
    let nextAcc = expenseForm.accountNumber || siteConfig.finance.defaultAccountNumber;
    if (field === "head") {
      const h = String(value || "");
      const matchedFund = (siteConfig.finance.funds || []).find(
        (f) => !f.isDefault && Array.isArray(f.headKeywords) && f.headKeywords.some((kw) => h.includes(kw)),
      );
      if (matchedFund) {
        nextAcc = matchedFund.accountNumber;
      }
    }
    setExpenseForm({ ...expenseForm, accountNumber: nextAcc, items: newItems });
  };

  const currentExpenseTotal = expenseForm.items.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  const isAdvanceMode = expenseForm.paymentMode === "advance";
  const selectedAdvance = useMemo(
    () =>
      activeAdvances.find(
        (a) => String(a._id) === String(expenseForm.advanceId || ""),
      ) || null,
    [activeAdvances, expenseForm.advanceId],
  );

  const advanceCalc = useMemo(() => {
    if (!isAdvanceMode || !selectedAdvance) return null;
    const totalAdvance = Number(selectedAdvance.advanceAmount) || 0;
    let prevAdjusted = Number(selectedAdvance.adjustedAmount) || 0;
    if (isEditing && expenseForm.voucherNo && Array.isArray(selectedAdvance.linkedVouchers)) {
      const existingVoucher = selectedAdvance.linkedVouchers.find(
        (v) => v.voucherNo === expenseForm.voucherNo,
      );
      if (existingVoucher) {
        prevAdjusted = Math.max(0, prevAdjusted - (Number(existingVoucher.totalExpense) || 0));
      }
    }
    const newRemaining = totalAdvance - prevAdjusted - currentExpenseTotal;
    return {
      totalAdvance,
      prevAdjusted,
      currentVoucher: currentExpenseTotal,
      newRemaining,
    };
  }, [isAdvanceMode, selectedAdvance, isEditing, expenseForm.voucherNo, currentExpenseTotal]);

  const currentExpenseBalance = isAdvanceMode
    ? 0
    : (parseFloat(expenseForm.advanceAmount) || 0) - currentExpenseTotal;

  const formatAmt = (val) =>
    formatBanglaNumber(Number(val || 0).toLocaleString("en-US"));

  const handlePaymentModeChange = (mode) => {
    if (mode === "direct") {
      setExpenseForm((prev) => ({
        ...prev,
        paymentMode: "direct",
        advanceId: "",
        advanceNo: "",
      }));
    } else {
      setExpenseForm((prev) => ({
        ...prev,
        paymentMode: "advance",
        advanceAmount: "",
      }));
    }
  };

  const handleSelectAdvance = (advId) => {
    const adv = activeAdvances.find((a) => String(a._id) === String(advId));
    if (!adv) {
      setExpenseForm((prev) => ({
        ...prev,
        advanceId: "",
        advanceNo: "",
      }));
      return;
    }
    setExpenseForm((prev) => ({
      ...prev,
      paymentMode: "advance",
      advanceId: String(adv._id),
      advanceNo: adv.advanceNo,
      accountNumber: adv.accountNumber || prev.accountNumber,
      receiverName: prev.receiverName?.trim() ? prev.receiverName : adv.recipientName || "",
      advanceAmount: "",
    }));
  };

  return (
    <div className="max-w-4xl mx-auto bg-white border-2 border-emerald-900/10 rounded-2xl shadow-xs overflow-hidden print:hidden">
      {/* Header Banner */}
      <div className="bg-emerald-900 text-white p-4 sm:p-6 text-center space-y-1">
        <h2 className="text-lg sm:text-xl font-black tracking-wide">{siteConfig.name.headerBn}</h2>
        <p className="text-xs text-emerald-100 font-medium">{siteConfig.address.bn}</p>
        <div className="inline-block bg-white text-emerald-950 font-black text-xs px-3 sm:px-4 py-1 sm:py-1.5 rounded-full mt-2 sm:mt-3 shadow-xs">
          খরচ ভাউচার ফর্ম (Voucher Entry)
        </div>
      </div>

      <form onSubmit={onSubmit} className="p-4 sm:p-6 md:p-8 space-y-6">
        {/* Payment Mode Selector: Direct Payment vs Adjust from Advance */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-black text-slate-700 uppercase tracking-wide">
              ব্যয় পরিশোধের ধরন নির্বাচন করুন
            </span>
            <span className="text-[11px] text-slate-500">
              {isAdvanceMode
                ? "অগ্রিম থেকে সমন্বয় করলে নগদ ব্যালেন্সে ডাবল-কাউন্টিং হবে না"
                : "সরাসরি ফান্ড/ক্যাশ থেকে ব্যয় হিসেবে হিসাবভুক্ত হবে"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handlePaymentModeChange("direct")}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border-2 transition-all cursor-pointer ${
                !isAdvanceMode
                  ? "bg-emerald-900 text-white border-emerald-900 shadow-xs"
                  : "bg-white text-slate-700 border-slate-200 hover:border-emerald-300"
              }`}
            >
              <Banknote className="w-4 h-4 shrink-0" />
              <span>সরাসরি নগদ / ব্যাংক ব্যয়</span>
            </button>

            <button
              type="button"
              onClick={() => handlePaymentModeChange("advance")}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border-2 transition-all cursor-pointer ${
                isAdvanceMode
                  ? "bg-indigo-700 text-white border-indigo-700 shadow-xs"
                  : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300"
              }`}
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span>অগ্রিম থেকে সমন্বয়</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                  isAdvanceMode
                    ? "bg-white/20 text-white"
                    : "bg-indigo-50 text-indigo-700"
                }`}
              >
                {formatBanglaNumber(activeAdvances.length)}
              </span>
            </button>
          </div>

          {/* Active Advances Dropdown & Live Balance Summary */}
          {isAdvanceMode && (
            <div className="pt-2 border-t border-slate-200 space-y-3">
              {activeAdvances.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
                  <span>কোনো চলমান অগ্রিম হিসাব পাওয়া যায়নি। আগে একটি অগ্রিম ইস্যু করুন।</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("advance")}
                    className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-bold text-[11px] cursor-pointer"
                  >
                    + নতুন অগ্রিম ইস্যু করুন
                  </button>
                </div>
              ) : (
                <div>
                  <label className="text-[11px] font-bold text-indigo-900 block mb-1">
                    চলমান অগ্রিম ভাউচার নির্বাচন করুন <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={expenseForm.advanceId || ""}
                    onChange={(e) => handleSelectAdvance(e.target.value)}
                    required={isAdvanceMode}
                    className="w-full px-3 py-2.5 rounded-xl border-2 border-indigo-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-600"
                  >
                    <option value="">-- একটি চলমান অগ্রিম নির্বাচন করুন --</option>
                    {activeAdvances.map((adv) => (
                      <option key={adv._id} value={adv._id}>
                        {adv.advanceNo} — {adv.recipientName} (মোট অগ্রিম: ৳
                        {formatAmt(adv.advanceAmount)} | অবশিষ্ট: ৳
                        {formatAmt(adv.remainingBalance)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {advanceCalc && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-indigo-50/70 border border-indigo-200 rounded-xl p-3 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 block font-semibold">
                        মোট অগ্রিম
                      </span>
                      <span className="font-black text-slate-900">
                        ৳ {formatAmt(advanceCalc.totalAdvance)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block font-semibold">
                        পূর্বে সমন্বয়কৃত
                      </span>
                      <span className="font-black text-indigo-800">
                        ৳ {formatAmt(advanceCalc.prevAdjusted)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block font-semibold">
                        বর্তমান ভাউচার
                      </span>
                      <span className="font-black text-rose-700">
                        ৳ {formatAmt(advanceCalc.currentVoucher)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block font-semibold">
                        নতুন অবশিষ্ট ব্যালেন্স
                      </span>
                      <span
                        className={`font-black ${
                          advanceCalc.newRemaining < 0
                            ? "text-rose-700"
                            : "text-emerald-700"
                        }`}
                      >
                        ৳ {formatAmt(advanceCalc.newRemaining)}
                      </span>
                    </div>
                  </div>

                  {advanceCalc.newRemaining < 0 && (
                    <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl p-2.5 text-[11px] text-rose-800 font-semibold">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                      <span>
                        সতর্কতা: বর্তমান ভাউচারটি অবশিষ্ট অগ্রিম ব্যালেন্সের চেয়ে{" "}
                        <strong>৳ {formatAmt(Math.abs(advanceCalc.newRemaining))}</strong>{" "}
                        বেশি! ভাউচারটি সংরক্ষণ করা যাবে এবং অগ্রিম চূড়ান্ত সমন্বয়ের সময় অতিরিক্ত অংশ প্রাপককে পরিশোধ দেখানো হবে।
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Voucher Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-bold text-slate-600">ভাউচার নম্বর (Voucher ID)</label>
              {!isEditing && (
                <button
                  type="button"
                  onClick={fetchNextVoucherNo}
                  disabled={isVoucherLoading}
                  className="text-[10px] text-emerald-700 hover:text-emerald-900 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                  title="ভাউচার নম্বর রিফ্রেশ করুন"
                >
                  <RefreshCw className={`w-3 h-3 ${isVoucherLoading ? 'animate-spin' : ''}`} />
                  <span>নতুন কোড</span>
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type="text"
                placeholder={isVoucherLoading ? "লোড হচ্ছে..." : "স্বয়ংক্রিয় তৈরি হবে"}
                value={expenseForm.voucherNo}
                readOnly
                className="px-3 py-2 bg-slate-100/80 border border-slate-200 rounded-xl text-xs w-full focus:outline-none font-mono font-bold text-slate-700 cursor-not-allowed select-none"
                required
              />
              {isVoucherLoading && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="w-3.5 h-3.5 text-emerald-700 animate-spin" />
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-600 block mb-1">খরচকারির নাম (Spender Name)</label>
            <input
              type="text"
              placeholder="খরচকারির নাম লিখুন"
              value={expenseForm.receiverName}
              onChange={(e) => setExpenseForm({ ...expenseForm, receiverName: e.target.value })}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700"
              required
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-600 block mb-1">তারিখ</label>
            <input
              type="date"
              value={expenseForm.date}
              onChange={(e) => {
                const selectedDate = e.target.value;
                const parts = selectedDate.split('-');
                setExpenseForm({
                  ...expenseForm,
                  date: selectedDate,
                  month: parts.length >= 2 ? `${parts[0]}-${parts[1]}` : expenseForm.month
                });
              }}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700"
              required
            />
          </div>

          {!isAdvanceMode && (
            <div>
              <label className="text-[10px] font-bold text-slate-600 block mb-1">গৃহীত অগ্রীম টাকা (ঐচ্ছিক)</label>
              <input
                type="number"
                placeholder="যেমন: ৫০০০"
                value={expenseForm.advanceAmount}
                onChange={(e) => setExpenseForm({ ...expenseForm, advanceAmount: e.target.value })}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700"
              />
            </div>
          )}

          <div>
            <label className="text-[10px] font-bold text-slate-600 block mb-1">চেক নং (ঐচ্ছিক)</label>
            <input
              type="text"
              placeholder="চেক নং (ব্যাংক হলে)"
              value={expenseForm.chequeNo}
              onChange={(e) => setExpenseForm({ ...expenseForm, chequeNo: e.target.value })}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-600 block mb-1">
              ফান্ড / ব্যাংক হিসাব (Fund Account)
            </label>
            <select
              value={expenseForm.accountNumber || siteConfig.finance.defaultAccountNumber}
              onChange={(e) =>
                setExpenseForm({ ...expenseForm, accountNumber: e.target.value })
              }
              className="px-3 py-2 border border-emerald-200 bg-emerald-50/30 rounded-xl text-xs font-bold text-emerald-950 w-full focus:outline-none focus:border-emerald-700"
            >
              {FUND_ACCOUNTS.map((f, idx) => (
                <option
                  key={f.fundKey || f.accountNumber || idx}
                  value={f.accountNumber || f.fundKey || ""}
                >
                  {f.nameBn}
                  {f.accountNumber ? ` (${f.accountNumber})` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Voucher Items */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-t border-slate-100 pt-4 gap-2">
            <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">ব্যয়ের হিসাব/খাতসমূহ</h3>
            <button
              type="button"
              onClick={handleAddRow}
              className="flex items-center gap-1 text-[11px] font-black text-emerald-800 hover:text-emerald-950 transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> খরচ খাত যোগ করুন
            </button>
          </div>

          {expenseForm.items.map((item, idx) => (
            <div key={idx} className="p-4 border border-slate-200 rounded-xl space-y-3 bg-slate-50/30 relative">
              {expenseForm.items.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveRow(idx)}
                  className="absolute top-2 right-2 p-1 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  title="মুছে ফেলুন"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-505 block mb-1">ব্যয়ের খাত</label>
                  <select
                    value={item.head}
                    onChange={(e) => handleRowChange(idx, 'head', e.target.value)}
                    className="px-2 py-1.5 border border-slate-200 rounded-lg text-xs w-full focus:outline-none focus:border-emerald-700 bg-white"
                  >
                    {EXPENSE_HEADS.map(head => (
                      <option key={head} value={head}>{head}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="text-[10px] font-bold text-slate-505 block mb-1">সরবরাহকারী প্রতিষ্ঠান</label>
                  <input
                    type="text"
                    placeholder="সরবরাহকারী প্রতিষ্ঠান"
                    value={item.institutionName || ''}
                    onChange={(e) => handleRowChange(idx, 'institutionName', e.target.value)}
                    className="px-2 py-1.5 border border-slate-200 rounded-lg text-xs w-full focus:outline-none focus:border-emerald-700 bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-505 block mb-1">মেমো নং</label>
                  <input
                    type="text"
                    placeholder="মেমো নং"
                    value={item.shopVoucher || ''}
                    onChange={(e) => handleRowChange(idx, 'shopVoucher', e.target.value)}
                    className="px-2 py-1.5 border border-slate-200 rounded-lg text-xs w-full focus:outline-none focus:border-emerald-700 bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-505 block mb-1">টাকার পরিমাণ (৳)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="টাকা (৳)"
                    min="0"
                    value={item.amount}
                    onChange={(e) => handleRowChange(idx, 'amount', e.target.value)}
                    className="px-2 py-1.5 border border-slate-200 rounded-lg text-xs w-full focus:outline-none focus:border-emerald-700 text-right bg-white"
                    required
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Deficit / Reimbursement Section (Direct Mode Only) */}
        {!isAdvanceMode && currentExpenseBalance < 0 && (
          <div
            className={`border-t border-dashed pt-4 space-y-3 p-4 rounded-xl transition-colors ${
              expenseForm.reimbursement?.status === 'paid'
                ? 'border-emerald-200 bg-emerald-50/40'
                : 'border-slate-200 bg-rose-50/30'
            }`}
          >
            <h4
              className={`text-xs font-black flex items-center gap-1 ${
                expenseForm.reimbursement?.status === 'paid'
                  ? 'text-emerald-900'
                  : 'text-rose-900'
              }`}
            >
              <span>{expenseForm.reimbursement?.status === 'paid' ? '✅' : '⚠️'}</span> ঘাটতি বা ঋণ পরিশোধের বিবরণী (Reimbursement Details)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-1">পরিশোধের মাধ্যম</label>
                <select
                  value={expenseForm.reimbursement?.method || 'Cash'}
                  onChange={(e) => setExpenseForm({
                    ...expenseForm,
                    reimbursement: {
                      ...(expenseForm.reimbursement || {}),
                      method: e.target.value
                    }
                  })}
                  className="px-3 py-2 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700 bg-white"
                >
                  <option value="Cash">নগদ</option>
                  <option value="Bank">ব্যাংক</option>
                  <option value="bKash">বিকাশ</option>
                  <option value="Nagad">নগদ মোবাইল ব্যাংকিং</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-1">পরিশোধের তারিখ</label>
                <input
                  type="date"
                  value={expenseForm.reimbursement?.date || ''}
                  onChange={(e) => setExpenseForm({
                    ...expenseForm,
                    reimbursement: {
                      ...(expenseForm.reimbursement || {}),
                      date: e.target.value
                    }
                  })}
                  className="px-3 py-2 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700 bg-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-1">পরিশোধের অবস্থা / Status</label>
                <div className="flex items-center gap-2 mt-1.5">
                  <input
                    type="checkbox"
                    id="reimbursementStatusCheckbox"
                    checked={expenseForm.reimbursement?.status === 'paid'}
                    onChange={(e) => {
                      const nextStatus = e.target.checked ? 'paid' : 'unpaid';
                      setPendingReimbursement({
                        ...(expenseForm.reimbursement || {}),
                        method: expenseForm.reimbursement?.method || 'Cash',
                        date:
                          expenseForm.reimbursement?.date ||
                          expenseForm.date ||
                          new Date().toISOString().split('T')[0],
                        status: nextStatus,
                      });
                    }}
                    className="w-4 h-4 text-emerald-800 focus:ring-emerald-700 border-slate-300 rounded cursor-pointer"
                  />
                  <label htmlFor="reimbursementStatusCheckbox" className="text-xs font-bold text-slate-700 cursor-pointer select-none">
                    পরিশোধিত (Paid)
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Calculations Banner */}
        <div className="border-t border-slate-100 pt-4 grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/50 p-4 rounded-xl">
          <div>
            <label className="text-[10px] font-bold text-slate-600 block mb-1">মন্তব্য/খরচের অতিরিক্ত বিবরণ</label>
            <textarea
              placeholder="ভাউচার বা খরচ সংক্রান্ত অতিরিক্ত নোট"
              value={expenseForm.description}
              onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700 h-16 resize-none"
            />
          </div>

          <div className="flex flex-col justify-end text-left md:text-right text-xs font-bold space-y-1">
            <div className="flex justify-between border-b border-slate-200/60 pb-1 gap-2">
              <span className="text-slate-500">মোট খরচ:</span>
              <span className="text-rose-950 font-black">৳ {formatBanglaNumber(currentExpenseTotal.toLocaleString('bn-BD'))}</span>
            </div>
            {isAdvanceMode && advanceCalc ? (
              <div className="flex justify-between gap-2 text-indigo-800">
                <span>অগ্রিম ({selectedAdvance?.advanceNo}) পর অবশিষ্ট:</span>
                <span className={`font-black ${advanceCalc.newRemaining < 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                  ৳ {formatAmt(advanceCalc.newRemaining)}
                </span>
              </div>
            ) : expenseForm.advanceAmount ? (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">উদ্বৃত্ত/ঋণ:</span>
                <span className={`font-black ${currentExpenseBalance >= 0 ? 'text-emerald-800' : (expenseForm.reimbursement?.status === 'paid' ? 'text-emerald-600' : 'text-rose-850')}`}>
                  {currentExpenseBalance >= 0 ? 'উদ্বৃত্ত: ' : 'ঘাটতি/ঋণ: '} 
                  ৳ {formatBanglaNumber(Math.abs(currentExpenseBalance).toLocaleString('bn-BD'))}
                  {currentExpenseBalance < 0 && expenseForm.reimbursement?.status === 'paid' && ' (paid)'}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="w-full sm:w-auto px-5 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-650 hover:bg-slate-100 transition-colors order-2 sm:order-1"
          >
            বাতিল করুন
          </button>
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto px-6 py-2.5 bg-rose-800 hover:bg-rose-950 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-colors order-1 sm:order-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'ভাউচার সেভ করুন'}
          </button>
        </div>
      </form>

      {/* Reimbursement Status Confirmation Modal */}
      {pendingReimbursement && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-slide-in">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3 bg-amber-50/70">
              <div className="p-2 bg-amber-100 text-amber-800 rounded-xl shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                পরিশোধের অবস্থা পরিবর্তন নিশ্চিতকরণ
              </h3>
            </div>

            <div className="p-6 space-y-3">
              <p className="text-xs sm:text-sm text-slate-700 font-semibold leading-relaxed">
                আপনি কি নিশ্চিতভাবে এই খরচের ঘাটতি বা ঋণ পরিশোধের অবস্থা পরিবর্তন করতে চান?
              </p>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs flex items-center justify-between">
                <span className="text-slate-500 font-bold">নতুন অবস্থা:</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-black ${
                    pendingReimbursement.status === 'paid'
                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                      : 'bg-rose-100 text-rose-900 border border-rose-200'
                  }`}
                >
                  {pendingReimbursement.status === 'paid'
                    ? 'পরিশোধিত (Paid)'
                    : 'অপরিশোধিত (Unpaid)'}
                </span>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isStatusUpdating}
                onClick={() => setPendingReimbursement(null)}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition-colors disabled:opacity-50"
              >
                বাতিল করুন
              </button>
              <button
                type="button"
                disabled={isStatusUpdating}
                onClick={async () => {
                  try {
                    setIsStatusUpdating(true);
                    if (onReimbursementStatusUpdate) {
                      const ok = await onReimbursementStatusUpdate(pendingReimbursement);
                      if (ok !== false) {
                        setPendingReimbursement(null);
                      }
                    } else {
                      setExpenseForm({
                        ...expenseForm,
                        reimbursement: pendingReimbursement,
                      });
                      setPendingReimbursement(null);
                    }
                  } finally {
                    setIsStatusUpdating(false);
                  }
                }}
                className="px-5 py-2 bg-emerald-800 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-60"
              >
                {isStatusUpdating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>আপডেট হচ্ছে...</span>
                  </>
                ) : (
                  <span>হ্যাঁ, নিশ্চিত করুন</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
