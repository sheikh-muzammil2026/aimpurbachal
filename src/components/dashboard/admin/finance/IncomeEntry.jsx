"use client";

import { serverRequest } from "@/lib/serverActionClient";
import siteConfig from "@/config/siteConfig";
import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import {
  TrendingUp,
  Plus,
  Trash2,
  Loader2,
  RefreshCw,
  Search,
  UserCheck,
  History,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  X,
} from "lucide-react";
import {
  LATE_FEE_LABEL,
  calculateLateFee,
  getLateFeeRuleHint,
  sanitizeFeeHeadLabel,
} from "@/lib/financeLateFee";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

export default function IncomeEntry({
  incomeForm,
  setIncomeForm,
  INCOME_HEADS,
  FUND_ACCOUNTS = [],
  initialCategories = [],
  loading,
  onSubmit,
  setActiveTab,
  formatBanglaNumber,
  isEditing = false,
}) {
  const [dbCategories, setDbCategories] = useState(
    () => (Array.isArray(initialCategories) ? initialCategories : []),
  );
  const [isReceiptLoading, setIsReceiptLoading] = useState(false);
  const prevDateRef = useRef(incomeForm.date);

  // Dual Student Search Combobox State (ID or Name)
  const [studentQuery, setStudentQuery] = useState(
    () =>
      incomeForm.studentId
        ? `${incomeForm.studentName || ""} (${incomeForm.studentId})`.trim()
        : "",
  );
  const [searchResults, setSearchResults] = useState([]);
  const [isSearchingStudents, setIsSearchingStudents] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const comboboxRef = useRef(null);

  // Live Student Finance Ledger & History State
  const [studentLedger, setStudentLedger] = useState(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerError, setLedgerError] = useState("");
  const [lateFeeManualOverride, setLateFeeManualOverride] = useState(false);
  const [lateFeeValue, setLateFeeValue] = useState(
    () => (incomeForm.lateFee !== undefined ? String(incomeForm.lateFee) : "0"),
  );

  // Load database categories only if not provided from SSR
  useEffect(() => {
    if (Array.isArray(initialCategories) && initialCategories.length > 0) {
      return;
    }
    let active = true;
    serverRequest(`${API_BASE_URL}/api/finance/categories`)
      .then((res) => res.json())
      .then((data) => {
        if (active && data.success && Array.isArray(data.data)) {
          setDbCategories(data.data);
        }
      })
      .catch((err) => {
        console.error("Error fetching db categories:", err);
      });
    return () => {
      active = false;
    };
  }, [initialCategories]);

  // Merge static heads with DB categories and any active custom voucher heads
  const mergedIncomeHeads = useMemo(() => {
    const dbNames = dbCategories
      .map((c) => sanitizeFeeHeadLabel(c.name))
      .filter(Boolean);
    const staticNames = INCOME_HEADS.map((h) => sanitizeFeeHeadLabel(h)).filter(
      (h) => h && !dbNames.includes(h),
    );
    const formItemNames = (Array.isArray(incomeForm.items) ? incomeForm.items : [])
      .map((it) => sanitizeFeeHeadLabel(it.head))
      .filter(Boolean);
    const merged = Array.from(new Set([...dbNames, ...staticNames, ...formItemNames]));
    if (!merged.includes(LATE_FEE_LABEL)) {
      merged.push(LATE_FEE_LABEL);
    }
    return merged;
  }, [dbCategories, INCOME_HEADS, incomeForm.items]);

  // Close combobox on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (comboboxRef.current && !comboboxRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // Dedicated Auto Receipt ID Generator
  const fetchNextReceiptNo = useCallback(async () => {
    if (isEditing || !incomeForm.date) return;
    const dateParts = incomeForm.date.split("-");
    if (dateParts.length < 2) return;
    const yy = dateParts[0].slice(-2);
    const mm = dateParts[1];
    const prefix = `INC-${mm}${yy}`;

    try {
      setIsReceiptLoading(true);
      const res = await serverRequest(
        `${API_BASE_URL}/api/finance/next-receipt-no?date=${incomeForm.date}&type=income`,
      );
      const data = await res.json();
      if (data.success && data.nextReceiptNo) {
        setIncomeForm((prev) => ({
          ...prev,
          receiptNo: data.nextReceiptNo,
        }));
        return;
      }
      setIncomeForm((prev) => ({ ...prev, receiptNo: `${prefix}0001` }));
    } catch (err) {
      console.error("Error generating dynamic Receipt ID:", err);
      setIncomeForm((prev) => ({ ...prev, receiptNo: `${prefix}0001` }));
    } finally {
      setIsReceiptLoading(false);
    }
  }, [incomeForm.date, isEditing, setIncomeForm]);

  // Auto Receipt ID Generation on date change or initial/reset load
  useEffect(() => {
    if (isEditing) return;
    const dateChanged = prevDateRef.current !== incomeForm.date;
    prevDateRef.current = incomeForm.date;

    if (!incomeForm.receiptNo || dateChanged) {
      fetchNextReceiptNo();
    }
  }, [incomeForm.date, incomeForm.receiptNo, isEditing, fetchNextReceiptNo]);

  // Debounced Dual Student Search (ID or Name)
  useEffect(() => {
    if (incomeForm.payerType !== "student" || !showDropdown) return;
    const q = studentQuery.trim();

    let active = true;
    const timer = setTimeout(async () => {
      try {
        setIsSearchingStudents(true);
        const url = `${API_BASE_URL}/api/finance/students/search?q=${encodeURIComponent(q)}&limit=12`;
        const res = await serverRequest(url);
        const data = await res.json();
        if (active && data.success && Array.isArray(data.data)) {
          setSearchResults(data.data);
          setHighlightedIndex(-1);
        }
      } catch (err) {
        console.error("Student search error:", err);
      } finally {
        if (active) setIsSearchingStudents(false);
      }
    }, 240);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [studentQuery, incomeForm.payerType, showDropdown]);

  // Fetch Student Finance Ledger & Payment History whenever a studentId or date changes
  useEffect(() => {
    const cleanId = String(incomeForm.studentId || "").trim();
    if (incomeForm.payerType !== "student" || !cleanId) {
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      try {
        setLedgerLoading(true);
        setLedgerError("");
        const res = await serverRequest(
          `${API_BASE_URL}/api/finance/students/${encodeURIComponent(cleanId)}/ledger?date=${encodeURIComponent(incomeForm.date || "")}`,
        );
        const data = await res.json();
        if (!active) return;

        if (data.success && data.data) {
          const ledger = data.data;
          setStudentLedger(ledger);
          setIncomeForm((prev) => ({
            ...prev,
            studentName: ledger.student?.name || prev.studentName,
            className: ledger.student?.className || prev.className,
          }));

          if (!lateFeeManualOverride) {
            const autoFee = calculateLateFee(
              ledger.summary?.dueMonthsCount || 0,
              incomeForm.date,
            );
            setLateFeeValue(String(autoFee));
            setIncomeForm((prev) => ({ ...prev, lateFee: autoFee }));
          }
        } else {
          setStudentLedger(null);
          setLedgerError(data.message || "শিক্ষার্থীর তথ্য পাওয়া যায়নি।");
        }
      } catch (err) {
        if (!active) return;
        console.error("Student ledger load error:", err);
        setLedgerError("বকেয়া তথ্য লোড করতে সমস্যা হয়েছে।");
      } finally {
        if (active) setLedgerLoading(false);
      }
    }, 280);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    incomeForm.studentId,
    incomeForm.payerType,
    incomeForm.date,
    lateFeeManualOverride,
    setIncomeForm,
  ]);

  const handleSelectStudent = (student) => {
    setLateFeeManualOverride(false);
    setShowDropdown(false);
    setStudentQuery(`${student.name} (${student.studentId})`);
    setIncomeForm((prev) => ({
      ...prev,
      studentId: student.studentId,
      studentName: student.name,
      className: student.className,
    }));
  };

  const handleClearStudent = () => {
    setStudentQuery("");
    setStudentLedger(null);
    setLedgerError("");
    setLateFeeManualOverride(false);
    setLateFeeValue("0");
    setIncomeForm((prev) => ({
      ...prev,
      studentId: "",
      studentName: "",
      className: "",
      lateFee: 0,
      paidMonths: [],
      dueVoucherId: "",
      dueVoucherNo: "",
    }));
  };

  // Sync Late Fee row inside incomeForm.items
  const syncLateFeeRowInItems = useCallback(
    (feeAmount) => {
      const numeric = Math.max(0, parseFloat(feeAmount) || 0);
      setIncomeForm((prev) => {
        const withoutLate = prev.items.filter(
          (it) => sanitizeFeeHeadLabel(it.head) !== LATE_FEE_LABEL,
        );
        const nextItems =
          numeric > 0
            ? [...withoutLate, { head: LATE_FEE_LABEL, amount: String(numeric) }]
            : withoutLate.length > 0
              ? withoutLate
              : [{ head: mergedIncomeHeads[0] || INCOME_HEADS[0], amount: "" }];
        return {
          ...prev,
          lateFee: numeric,
          items: nextItems,
        };
      });
    },
    [setIncomeForm, mergedIncomeHeads, INCOME_HEADS],
  );

  // One-click populate dues (Honors saved activeDueVoucher edited amounts & discount if present)
  const handleApplyDuesToVoucher = () => {
    if (!studentLedger) return;
    const { summary, rates, unpaidMonths, activeDueVoucher } = studentLedger;
    const nextItems = [];

    if (activeDueVoucher && Array.isArray(activeDueVoucher.items) && activeDueVoucher.items.length > 0) {
      let tuitionDue = 0;
      let boardingDue = 0;
      const monthMap = new Map((unpaidMonths || []).map((m) => [m.month, m]));

      for (const it of activeDueVoucher.items) {
        const amt = Math.max(0, Number(it.amount) || 0);
        if (amt <= 0) continue;
        if (it.category === "monthly") {
          const mRow = monthMap.get(it.month);
          const tFee = Number(mRow?.tuitionFee ?? rates.monthlyTuition) || 0;
          const bFee = Number(mRow?.boardingFee ?? rates.monthlyBoarding) || 0;
          if (bFee > 0 && tFee > 0) {
            const tPart = Math.min(amt, tFee);
            tuitionDue += tPart;
            boardingDue += Math.max(0, amt - tPart);
          } else {
            tuitionDue += amt;
          }
        } else if (it.category === "session") {
          nextItems.push({ head: "সেশন ভর্তি ফি", amount: String(amt) });
        } else {
          nextItems.push({
            head: sanitizeFeeHeadLabel(it.head || it.label || "অন্যান্য"),
            amount: String(amt),
          });
        }
      }
      if (boardingDue > 0) {
        nextItems.unshift({
          head: "বোর্ডিং ফি (থাকা+খাওয়া)",
          amount: String(Math.round((boardingDue + Number.EPSILON) * 100) / 100),
        });
      }
      if (tuitionDue > 0) {
        nextItems.unshift({
          head: "মাসিক টিউশন",
          amount: String(Math.round((tuitionDue + Number.EPSILON) * 100) / 100),
        });
      }

      const activeLateFee = Math.max(
        0,
        parseFloat(
          lateFeeManualOverride ? lateFeeValue : (activeDueVoucher.lateFee ?? lateFeeValue),
        ) || 0,
      );
      if (activeLateFee > 0) {
        nextItems.push({ head: LATE_FEE_LABEL, amount: String(activeLateFee) });
      }

      const coveredMonths =
        Array.isArray(activeDueVoucher.selectedMonths) &&
        activeDueVoucher.selectedMonths.length > 0
          ? activeDueVoucher.selectedMonths
          : unpaidMonths.map((m) => m.month);

      setIncomeForm((prev) => ({
        ...prev,
        accountNumber: siteConfig.finance.defaultAccountNumber,
        lateFee: activeLateFee,
        discount:
          (Number(activeDueVoucher.discountAmount) || 0) > 0
            ? String(activeDueVoucher.discountAmount)
            : "",
        paidMonths: coveredMonths,
        dueVoucherId: activeDueVoucher._id || "",
        dueVoucherNo: activeDueVoucher.voucherNo || "",
        items:
          nextItems.length > 0
            ? nextItems
            : [{ head: "মাসিক টিউশন", amount: String(rates.monthlyTuition || "") }],
        description:
          prev.description || `বকেয়া ভাউচার: ${activeDueVoucher.voucherNo || ""}`.trim(),
      }));
      return;
    }

    if (unpaidMonths.length > 0) {
      const tuitionDue = unpaidMonths.reduce(
        (sum, m) => sum + Math.min(m.dueAmount, m.tuitionFee || rates.monthlyTuition),
        0,
      );
      const boardingDue = Math.max(0, summary.monthlyDueTotal - tuitionDue);

      if (tuitionDue > 0) {
        nextItems.push({ head: "মাসিক টিউশন", amount: String(tuitionDue) });
      }
      if (boardingDue > 0) {
        nextItems.push({
          head: "বোর্ডিং ফি (থাকা+খাওয়া)",
          amount: String(boardingDue),
        });
      }
    }

    if (summary.sessionFeeDue > 0) {
      nextItems.push({
        head: "সেশন ভর্তি ফি",
        amount: String(summary.sessionFeeDue),
      });
    }

    const activeLateFee = Math.max(0, parseFloat(lateFeeValue) || 0);
    if (activeLateFee > 0) {
      nextItems.push({ head: LATE_FEE_LABEL, amount: String(activeLateFee) });
    }

    if (nextItems.length === 0) {
      nextItems.push({
        head: "মাসিক টিউশন",
        amount: String(rates.monthlyTuition || ""),
      });
    }

    const coveredMonths = unpaidMonths.map((m) => m.month);
    const monthsNote =
      unpaidMonths.length > 0
        ? `বকেয়া মাস: ${unpaidMonths.map((m) => m.labelBn).join(", ")}`
        : "";

    setIncomeForm((prev) => ({
      ...prev,
      accountNumber: siteConfig.finance.defaultAccountNumber,
      lateFee: activeLateFee,
      paidMonths: coveredMonths,
      dueVoucherId: "",
      dueVoucherNo: "",
      items: nextItems,
      description: prev.description || monthsNote,
    }));
  };

  // Toggle selectable on-demand fees (Exam Fee / Software Fee)
  const isSelectableFeeActive = (headName) =>
    incomeForm.items.some(
      (it) =>
        sanitizeFeeHeadLabel(it.head) === headName &&
        parseFloat(it.amount) > 0,
    );

  const handleToggleSelectableFee = (feeObj) => {
    const exists = isSelectableFeeActive(feeObj.head);
    setIncomeForm((prev) => {
      if (exists) {
        const remaining = prev.items.filter(
          (it) => sanitizeFeeHeadLabel(it.head) !== feeObj.head,
        );
        return {
          ...prev,
          items:
            remaining.length > 0
              ? remaining
              : [{ head: mergedIncomeHeads[0] || INCOME_HEADS[0], amount: "" }],
        };
      }
      // Replace single blank default row if empty
      const cleaned = prev.items.filter(
        (it) => it.amount !== "" && parseFloat(it.amount) > 0,
      );
      return {
        ...prev,
        items: [
          ...cleaned,
          { head: feeObj.head, amount: String(feeObj.amount || 0) },
        ],
      };
    });
  };

  // Handlers for Items list
  const handleAddRow = () => {
    setIncomeForm({
      ...incomeForm,
      items: [
        ...incomeForm.items,
        { head: mergedIncomeHeads[0] || INCOME_HEADS[0], amount: "" },
      ],
    });
  };

  const handleRemoveRow = (index) => {
    const newItems = [...incomeForm.items];
    newItems.splice(index, 1);
    setIncomeForm({ ...incomeForm, items: newItems });
  };

  const inferAccountFromHead = (headVal) => {
    const h = String(headVal || "");
    const funds = siteConfig.finance.funds || [];
    const nonDefault = funds.find(
      (f) => !f.isDefault && Array.isArray(f.headKeywords) && f.headKeywords.some((kw) => h.includes(kw)),
    );
    if (nonDefault) return nonDefault.accountNumber;
    const defaultFund = funds.find(
      (f) => f.isDefault && Array.isArray(f.headKeywords) && f.headKeywords.some((kw) => h.includes(kw)),
    );
    if (defaultFund) return defaultFund.accountNumber;
    return null;
  };

  const handleRowChange = (index, field, value) => {
    const newItems = [...incomeForm.items];
    newItems[index] = {
      ...newItems[index],
      [field]: field === "head" ? sanitizeFeeHeadLabel(value) : value,
    };
    let nextAcc = incomeForm.accountNumber || siteConfig.finance.defaultAccountNumber;
    if (field === "head") {
      const cleanVal = sanitizeFeeHeadLabel(value);
      const found = dbCategories.find(
        (c) => sanitizeFeeHeadLabel(c.name) === cleanVal,
      );
      if (found && found.presetFee > 0) {
        newItems[index].amount = found.presetFee.toString();
      }
      const inferred = inferAccountFromHead(cleanVal);
      if (inferred) {
        nextAcc = inferred;
      }
    }
    setIncomeForm({ ...incomeForm, accountNumber: nextAcc, items: newItems });
  };

  const currentIncomeTotal = incomeForm.items.reduce(
    (sum, item) => sum + (parseFloat(item.amount) || 0),
    0,
  );
  const finalTotal = Math.max(
    0,
    currentIncomeTotal - (parseFloat(incomeForm.discount) || 0),
  );

  const activeAutoLateFee = studentLedger
    ? calculateLateFee(studentLedger.summary?.dueMonthsCount || 0, incomeForm.date)
    : 0;
  const displayedLateFee = Math.max(0, parseFloat(lateFeeValue) || 0);
  const activeDueVoucherDiscount = Number(studentLedger?.summary?.discountAmount) || 0;
  const netPayableWithOverride = studentLedger
    ? Math.max(
        0,
        (studentLedger.summary?.currentDue || 0) +
          displayedLateFee -
          activeDueVoucherDiscount,
      )
    : 0;

  return (
    <div className="max-w-5xl mx-auto bg-white rounded-2xl border border-emerald-900/10 shadow-xs p-4 sm:p-6 md:p-8 print:hidden">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-6">
        <div className="p-2.5 sm:p-3 bg-emerald-50 text-emerald-800 rounded-xl shrink-0">
          <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>
        <div>
          <h2 className="text-base sm:text-lg font-bold text-emerald-950">
            আয় এন্ট্রি করুন (রসিদ ফরম)
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            মাদরাসার আয়ের খাত অনুযায়ী সরাসরি কালেকশন এন্ট্রি ও শিক্ষার্থী বকেয়া ট্র্যাকিং
          </p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-6">
        {/* Metadata Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-600">
                রসিদ নম্বর
              </label>
              {!isEditing && (
                <button
                  type="button"
                  onClick={fetchNextReceiptNo}
                  disabled={isReceiptLoading}
                  className="text-[10px] text-emerald-700 hover:text-emerald-900 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                  title="রসিদ নম্বর রিফ্রেশ করুন"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${isReceiptLoading ? "animate-spin" : ""}`}
                  />
                  <span>নতুন কোড</span>
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type="text"
                placeholder={
                  isReceiptLoading ? "লোড হচ্ছে..." : "স্বয়ংক্রিয় তৈরি হবে"
                }
                value={incomeForm.receiptNo}
                readOnly
                className="px-3 py-2.5 bg-slate-100/80 border border-slate-200 rounded-xl text-xs w-full focus:outline-none font-mono font-bold text-slate-700 cursor-not-allowed select-none"
                required
              />
              {isReceiptLoading && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="w-3.5 h-3.5 text-emerald-700 animate-spin" />
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">
              পেমেন্ট মেথড
            </label>
            <select
              value={incomeForm.paymentMethod}
              onChange={(e) =>
                setIncomeForm({ ...incomeForm, paymentMethod: e.target.value })
              }
              className="px-3 py-2.5 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700"
            >
              <option value="Cash">নগদ / ক্যাশ</option>
              <option value="Bank">ব্যাংক</option>
              <option value="Cheque">চেক</option>
              <option value="bKash">বিকাশ</option>
              <option value="Nagad">নগদ মোবাইল ব্যাংকিং</option>
              <option value="Rocket">রকেট</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-bold text-slate-600 block mb-1">
              ফান্ড / ব্যাংক হিসাব (Fund Account)
            </label>
            <select
              value={incomeForm.accountNumber || siteConfig.finance.defaultAccountNumber}
              onChange={(e) =>
                setIncomeForm({ ...incomeForm, accountNumber: e.target.value })
              }
              className="px-3 py-2.5 border border-emerald-200 bg-emerald-50/30 rounded-xl text-xs font-bold text-emerald-950 w-full focus:outline-none focus:border-emerald-700"
            >
              {FUND_ACCOUNTS.map((f, idx) => (
                <option
                  key={f.fundKey || f.accountNumber || idx}
                  value={f.accountNumber || f.fundKey || ""}
                >
                  {f.name} — {f.nameBn}
                  {f.accountNumber ? ` (Acc: ${f.accountNumber})` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Donor vs Student Toggle */}
          <div className="sm:col-span-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
            <label className="text-xs font-bold text-slate-600 block mb-2">
              জমার ধরণ (Payer Type)
            </label>
            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-xs text-slate-700 font-bold cursor-pointer">
                <input
                  type="radio"
                  name="payerType"
                  value="donor"
                  checked={incomeForm.payerType === "donor"}
                  onChange={() => {
                    handleClearStudent();
                    setIncomeForm((prev) => ({
                      ...prev,
                      payerType: "donor",
                      studentId: "",
                      studentName: "",
                      className: "",
                      lateFee: 0,
                      paidMonths: [],
                    }));
                  }}
                  className="w-4 h-4 text-emerald-800 focus:ring-emerald-700 border-slate-300"
                />
                দাতা (Donor)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 font-bold cursor-pointer">
                <input
                  type="radio"
                  name="payerType"
                  value="student"
                  checked={incomeForm.payerType === "student"}
                  onChange={() =>
                    setIncomeForm((prev) => ({
                      ...prev,
                      payerType: "student",
                      donorName: "",
                    }))
                  }
                  className="w-4 h-4 text-emerald-800 focus:ring-emerald-700 border-slate-300"
                />
                শিক্ষার্থী (Student)
              </label>
            </div>
          </div>

          {/* Donor Input */}
          {incomeForm.payerType === "donor" && (
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-slate-600 block mb-1">
                দাতার নাম
              </label>
              <input
                type="text"
                placeholder="দাতার নাম লিখুন"
                value={incomeForm.donorName || ""}
                onChange={(e) =>
                  setIncomeForm({ ...incomeForm, donorName: e.target.value })
                }
                className="px-3 py-2.5 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700"
                required
              />
            </div>
          )}

          {/* Enhanced Dual Search Student Selection (ID or Name Autocomplete) */}
          {incomeForm.payerType === "student" && (
            <>
              <div className="sm:col-span-2 relative" ref={comboboxRef}>
                <label className="text-xs font-bold text-primary block mb-1">
                  শিক্ষার্থী খুঁজুন — আইডি অথবা নাম লিখুন (Dual Search)
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="শিক্ষার্থীর আইডি (যেমন: 0401) অথবা নাম লিখুন..."
                    value={studentQuery}
                    onFocus={() => setShowDropdown(true)}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStudentQuery(val);
                      setShowDropdown(true);
                      if (!val.trim()) {
                        handleClearStudent();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (!showDropdown || searchResults.length === 0) return;
                      if (e.key === "ArrowDown") {
                        e.preventDefault();
                        setHighlightedIndex((prev) =>
                          prev < searchResults.length - 1 ? prev + 1 : 0,
                        );
                      } else if (e.key === "ArrowUp") {
                        e.preventDefault();
                        setHighlightedIndex((prev) =>
                          prev > 0 ? prev - 1 : searchResults.length - 1,
                        );
                      } else if (e.key === "Enter" && highlightedIndex >= 0) {
                        e.preventDefault();
                        handleSelectStudent(searchResults[highlightedIndex]);
                      } else if (e.key === "Escape") {
                        setShowDropdown(false);
                      }
                    }}
                    className="pl-9 pr-10 py-2.5 border-2 border-border-soft bg-surface-subtle/60 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 w-full focus:outline-none focus:border-accent"
                  />
                  {isSearchingStudents ? (
                    <Loader2 className="w-4 h-4 text-accent animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                  ) : studentQuery ? (
                    <button
                      type="button"
                      onClick={handleClearStudent}
                      className="p-1 text-slate-400 hover:text-rose-600 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                      title="মুছে ফেলুন"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : null}
                </div>

                {/* Instant Autocomplete Suggestions Dropdown */}
                {showDropdown && (
                  <div className="absolute z-40 mt-1.5 w-full bg-white border border-border-soft rounded-xl shadow-xl max-h-64 overflow-y-auto divide-y divide-slate-100">
                    {isSearchingStudents && searchResults.length === 0 ? (
                      <div className="p-3 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />
                        <span>শিক্ষার্থী খোঁজা হচ্ছে...</span>
                      </div>
                    ) : searchResults.length === 0 ? (
                      <div className="p-3 text-center text-xs text-slate-400">
                        কোনো মিল পাওয়া যায়নি। অন্য নাম বা আইডি দিয়ে চেষ্টা করুন।
                      </div>
                    ) : (
                      searchResults.map((stu, idx) => (
                        <button
                          key={stu._id || stu.studentId}
                          type="button"
                          onClick={() => handleSelectStudent(stu)}
                          className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            idx === highlightedIndex
                              ? "bg-surface-tint"
                              : "hover:bg-slate-50"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {stu.name}
                              {stu.nameEn && stu.nameEn !== stu.name && (
                                <span className="text-[10px] text-slate-400 font-normal ml-1.5">
                                  ({stu.nameEn})
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                              <span>শ্রেণি: {stu.className}</span>
                              {stu.roll && (
                                <span>
                                  • রোল: {formatBanglaNumber(stu.roll)}
                                </span>
                              )}
                              <span
                                className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                                  stu.isResidential
                                    ? "bg-indigo-50 text-indigo-700"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {stu.residentialType}
                              </span>
                            </div>
                          </div>
                          <span className="font-mono text-xs font-black bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-lg shrink-0">
                            ID: {stu.studentId}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">
                  শিক্ষার্থীর আইডি (Student ID)
                </label>
                <input
                  type="text"
                  placeholder="শিক্ষার্থীর আইডি"
                  value={incomeForm.studentId || ""}
                  onChange={(e) =>
                    setIncomeForm({ ...incomeForm, studentId: e.target.value })
                  }
                  className="px-3 py-2.5 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700 font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">
                  শিক্ষার্থীর নাম
                </label>
                <input
                  type="text"
                  placeholder="নাম (সার্চ করলে স্বয়ংক্রিয় আসবে)"
                  value={incomeForm.studentName || ""}
                  onChange={(e) =>
                    setIncomeForm({
                      ...incomeForm,
                      studentName: e.target.value,
                    })
                  }
                  className="px-3 py-2.5 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">
                  ক্লাসের নাম
                </label>
                <input
                  type="text"
                  placeholder="শ্রেণি (সার্চ করলে স্বয়ংক্রিয় আসবে)"
                  value={incomeForm.className || ""}
                  onChange={(e) =>
                    setIncomeForm({ ...incomeForm, className: e.target.value })
                  }
                  className="px-3 py-2.5 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700"
                  required
                />
              </div>
            </>
          )}

          <div className={incomeForm.payerType === "student" ? "" : "sm:col-span-2"}>
            <label className="text-xs font-bold text-slate-600 block mb-1">
              তারিখ
            </label>
            <input
              type="date"
              value={incomeForm.date}
              onChange={(e) => {
                const selectedDate = e.target.value;
                const parts = selectedDate.split("-");
                setIncomeForm({
                  ...incomeForm,
                  date: selectedDate,
                  month:
                    parts.length >= 2
                      ? `${parts[0]}-${parts[1]}`
                      : incomeForm.month,
                });
              }}
              className="px-3 py-2.5 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700"
              required
            />
          </div>
        </div>

        {/* Live Student Finance Summary & Payment History Panel */}
        {incomeForm.payerType === "student" && incomeForm.studentId && (
          <div className="rounded-2xl border border-border-soft bg-surface-subtle/60 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft/50 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-primary shrink-0" />
                <h3 className="text-xs sm:text-sm font-black text-primary">
                  শিক্ষার্থীর আর্থিক সারসংক্ষেপ ও পেমেন্ট হিস্টোরি
                </h3>
              </div>
              {studentLedger?.student && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                  <span className="px-2 py-0.5 rounded-full bg-white border border-border-soft text-primary">
                    {studentLedger.student.className}
                    {studentLedger.student.roll
                      ? ` • রোল ${formatBanglaNumber(studentLedger.student.roll)}`
                      : ""}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800">
                    {studentLedger.student.residentialType} • মাসিক ৳{" "}
                    {formatBanglaNumber(
                      (
                        studentLedger.rates?.expectedMonthlyTotal || 0
                      ).toLocaleString("bn-BD"),
                    )}
                  </span>
                </div>
              )}
            </div>

            {ledgerLoading ? (
              <div className="py-6 flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-accent" />
                <span>বকেয়া ও পেমেন্ট হিস্টোরি লোড হচ্ছে...</span>
              </div>
            ) : ledgerError ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{ledgerError}</span>
              </div>
            ) : studentLedger ? (
              <>
                {/* 4 KPI Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-white p-3 rounded-xl border border-slate-200/80">
                    <p className="text-[10px] font-bold text-slate-500">
                      মোট নির্ধারিত ফি (সেশন)
                    </p>
                    <p className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
                      ৳{" "}
                      {formatBanglaNumber(
                        (
                          studentLedger.summary?.totalExpected || 0
                        ).toLocaleString("bn-BD"),
                      )}
                    </p>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-emerald-200/80">
                    <p className="text-[10px] font-bold text-emerald-700">
                      মোট পরিশোধিত
                    </p>
                    <p className="text-base sm:text-lg font-black text-emerald-800 mt-0.5">
                      ৳{" "}
                      {formatBanglaNumber(
                        (
                          studentLedger.summary?.totalPaid || 0
                        ).toLocaleString("bn-BD"),
                      )}
                    </p>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-rose-200/80">
                    <p className="text-[10px] font-bold text-rose-700">
                      বর্তমান বকেয়া
                    </p>
                    <p className="text-base sm:text-lg font-black text-rose-700 mt-0.5">
                      ৳{" "}
                      {formatBanglaNumber(
                        (
                          studentLedger.summary?.currentDue || 0
                        ).toLocaleString("bn-BD"),
                      )}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      বকেয়া মাস:{" "}
                      {formatBanglaNumber(
                        studentLedger.summary?.dueMonthsCount || 0,
                      )}{" "}
                      টি
                      {studentLedger.summary?.sessionFeeDue > 0
                        ? ` + সেশন ফি ৳${formatBanglaNumber(studentLedger.summary.sessionFeeDue)}`
                        : ""}
                    </p>
                  </div>

                  <div className="bg-primary text-white p-3 rounded-xl shadow-xs">
                    <p className="text-[10px] font-bold text-surface-tint/90">
                      সর্বমোট প্রদেয় ({LATE_FEE_LABEL} সহ)
                    </p>
                    <p className="text-base sm:text-lg font-black mt-0.5">
                      ৳{" "}
                      {formatBanglaNumber(
                        netPayableWithOverride.toLocaleString("bn-BD"),
                      )}
                    </p>
                    <p className="text-[10px] text-amber-200 font-semibold mt-0.5">
                      {LATE_FEE_LABEL}: ৳ {formatBanglaNumber(displayedLateFee)}
                      {activeDueVoucherDiscount > 0
                        ? ` • ছাড়: -৳ ${formatBanglaNumber(activeDueVoucherDiscount)}`
                        : ""}
                    </p>
                  </div>
                </div>

                {/* Unpaid Months Pills + Auto বিলম্ব ফি Box + Selectable Exam/Software Fees */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                  {/* Left: Unpaid Months & One-Click Fill */}
                  <div className="lg:col-span-7 bg-white p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        <span>অপরিশোধিত মাস ও সেশন ফি</span>
                      </span>
                      <button
                        type="button"
                        onClick={handleApplyDuesToVoucher}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-900 text-white text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>বকেয়া ও {LATE_FEE_LABEL} ফর্মে যুক্ত করুন</span>
                      </button>
                    </div>

                    {studentLedger.unpaidMonths?.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {studentLedger.unpaidMonths.map((m) => (
                          <span
                            key={m.month}
                            className="text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-rose-50 text-rose-800 border border-rose-200"
                          >
                            {m.labelBn} (৳{formatBanglaNumber(m.dueAmount)})
                          </span>
                        ))}
                        {studentLedger.summary?.sessionFeeDue > 0 && (
                          <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200">
                            সেশন ফি (৳
                            {formatBanglaNumber(
                              studentLedger.summary.sessionFeeDue,
                            )}
                            )
                          </span>
                        )}
                      </div>
                    ) : studentLedger.summary?.sessionFeeDue > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200">
                          সেশন ফি বকেয়া: ৳
                          {formatBanglaNumber(
                            studentLedger.summary.sessionFeeDue,
                          )}
                        </span>
                      </div>
                    ) : (
                      <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>চলতি মাস পর্যন্ত সকল নিয়মিত ফি পরিশোধিত রয়েছে।</span>
                      </p>
                    )}

                    {/* Selectable On-Demand Fees: Exam Fee & Software Fee */}
                    {Array.isArray(studentLedger.selectableFees) &&
                      studentLedger.selectableFees.length > 0 && (
                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold text-slate-500">
                            ঐচ্ছিক খাত যুক্ত করুন:
                          </span>
                          {studentLedger.selectableFees.map((fee) => {
                            const checked = isSelectableFeeActive(fee.head);
                            return (
                              <label
                                key={fee.key}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                                  checked
                                    ? "bg-primary text-white border-primary"
                                    : "bg-slate-50 text-slate-700 border-slate-200 hover:border-accent"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    handleToggleSelectableFee(fee)
                                  }
                                  className="accent-accent"
                                />
                                <span>
                                  {fee.label} (৳{formatBanglaNumber(fee.amount)})
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                  </div>

                  {/* Right: Auto বিলম্ব ফি with Manual Override */}
                  <div className="lg:col-span-5 bg-amber-50/70 p-3.5 rounded-xl border border-amber-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-black text-amber-950">
                        {LATE_FEE_LABEL} (স্বয়ংক্রিয় / পরিবর্তনযোগ্য)
                      </label>
                      {lateFeeManualOverride && (
                        <button
                          type="button"
                          onClick={() => {
                            setLateFeeManualOverride(false);
                            setLateFeeValue(String(activeAutoLateFee));
                            syncLateFeeRowInItems(activeAutoLateFee);
                          }}
                          className="text-[10px] font-bold text-primary underline cursor-pointer"
                        >
                          অটো রিসেট (৳{formatBanglaNumber(activeAutoLateFee)})
                        </button>
                      )}
                    </div>
                    <p className="text-[10.5px] text-amber-900 font-medium leading-snug">
                      {getLateFeeRuleHint(
                        studentLedger.summary?.dueMonthsCount || 0,
                        incomeForm.date,
                      )}
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        value={lateFeeValue}
                        onChange={(e) => {
                          setLateFeeManualOverride(true);
                          setLateFeeValue(e.target.value);
                        }}
                        className="px-2.5 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-bold text-right w-28 focus:outline-none focus:border-amber-600"
                      />
                      <button
                        type="button"
                        onClick={() => syncLateFeeRowInItems(lateFeeValue)}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        রসিদে প্রয়োগ করুন
                      </button>
                    </div>
                  </div>
                </div>

                {/* Compact Recent Payment History Mini-Table */}
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] font-black text-slate-700 flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-primary" />
                      <span>সাম্প্রতিক পেমেন্ট হিস্টোরি</span>
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">
                      মোট {formatBanglaNumber(studentLedger.recentPayments?.length || 0)} টি রসিদ
                    </span>
                  </div>
                  {studentLedger.recentPayments?.length > 0 ? (
                    <div className="overflow-x-auto max-h-44 overflow-y-auto">
                      <table className="w-full text-left border-collapse text-[11px]">
                        <thead>
                          <tr className="bg-slate-50/70 text-slate-500 border-b border-slate-100">
                            <th className="py-1.5 px-3">তারিখ</th>
                            <th className="py-1.5 px-3">রসিদ নং</th>
                            <th className="py-1.5 px-3">মাস / খাত</th>
                            <th className="py-1.5 px-3 text-right">পরিশোধিত</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          {studentLedger.recentPayments.slice(0, 8).map((pay) => (
                            <tr
                              key={pay._id || pay.receiptNo}
                              className="hover:bg-slate-50/70"
                            >
                              <td className="py-1.5 px-3 whitespace-nowrap">
                                {formatBanglaNumber(pay.date)}
                              </td>
                              <td className="py-1.5 px-3 font-mono font-bold text-emerald-900 whitespace-nowrap">
                                {pay.receiptNo}
                              </td>
                              <td className="py-1.5 px-3">
                                <span className="font-semibold text-slate-800">
                                  {pay.purpose || "সাধারণ আয়"}
                                </span>
                                {pay.monthLabelBn && (
                                  <span className="text-[10px] text-slate-400 ml-1.5">
                                    ({pay.monthLabelBn})
                                  </span>
                                )}
                              </td>
                              <td className="py-1.5 px-3 text-right font-black text-emerald-800 whitespace-nowrap">
                                ৳{" "}
                                {formatBanglaNumber(
                                  (pay.totalIncome || 0).toLocaleString("bn-BD"),
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-3 text-center text-xs text-slate-400">
                      এই শিক্ষার্থীর কোনো পূর্ববর্তী পেমেন্ট রেকর্ড পাওয়া যায়নি।
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        )}

        {/* Income Sector Fields */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-t border-slate-100 pt-4 gap-2">
            <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
              আয়ের খাতসমূহ ও টাকার পরিমাণ
            </h3>
            <button
              type="button"
              onClick={handleAddRow}
              className="flex items-center gap-1 text-[11px] font-black text-emerald-800 hover:text-emerald-950 transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> খাত যোগ করুন
            </button>
          </div>

          {incomeForm.items.map((item, idx) => (
            <div
              key={idx}
              className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center"
            >
              <div className="flex-1">
                <select
                  value={sanitizeFeeHeadLabel(item.head)}
                  onChange={(e) => handleRowChange(idx, "head", e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700"
                >
                  {mergedIncomeHeads.map((head) => (
                    <option key={head} value={head}>
                      {head}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-36 md:w-48">
                <input
                  type="number"
                  step="0.01"
                  placeholder="টাকা (৳)"
                  min="0"
                  value={item.amount}
                  onChange={(e) =>
                    handleRowChange(idx, "amount", e.target.value)
                  }
                  className="px-3 py-2 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700 text-right"
                  required
                />

                {incomeForm.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveRow(idx)}
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors shrink-0 sm:hidden"
                    title="মুছে ফেলুন"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {incomeForm.items.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveRow(idx)}
                  className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors shrink-0 hidden sm:block cursor-pointer"
                  title="মুছে ফেলুন"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Calculations and Description */}
        <div className="border-t border-slate-100 pt-4 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50 p-4 rounded-xl">
          <div className="flex-1">
            <label className="text-xs font-bold text-slate-600 block mb-1">
              মন্তব্য/বিবরণ (ঐচ্ছিক)
            </label>
            <textarea
              placeholder="লেনদেন সংক্রান্ত অতিরিক্ত তথ্য"
              value={incomeForm.description}
              onChange={(e) =>
                setIncomeForm({ ...incomeForm, description: e.target.value })
              }
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700 h-16 resize-none"
            />
          </div>

          <div className="flex flex-col items-start sm:items-end gap-2 w-full sm:w-auto">
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-600 whitespace-nowrap">
                ছাড় / Discount (৳):
              </label>
              <input
                type="number"
                placeholder="যেমন: ১০০"
                value={incomeForm.discount || ""}
                onChange={(e) =>
                  setIncomeForm({ ...incomeForm, discount: e.target.value })
                }
                className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs w-36 text-right focus:outline-none focus:border-emerald-700"
                min="0"
              />
            </div>

            <div className="text-left md:text-right whitespace-nowrap min-w-[150px]">
              <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                সর্বমোট জমা (৳)
              </p>
              <p className="text-2xl sm:text-3xl font-black text-emerald-900 mt-1">
                ৳ {formatBanglaNumber(finalTotal.toLocaleString("bn-BD"))}
              </p>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className="w-full sm:w-auto px-5 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors order-2 sm:order-1 cursor-pointer"
          >
            বাতিল করুন
          </button>
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto px-6 py-2.5 bg-emerald-800 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-colors order-1 sm:order-2 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              "সংরক্ষণ করুন"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
