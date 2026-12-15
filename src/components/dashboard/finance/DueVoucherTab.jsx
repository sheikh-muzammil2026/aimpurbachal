"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Printer,
  Loader2,
  RefreshCw,
  FileWarning,
  Users,
  CheckCircle2,
  ArrowRightCircle,
  Plus,
  Trash2,
  X,
  Save,
  RotateCcw,
  Percent,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { serverRequest } from "@/lib/serverActionClient";
import { CLASS_ORDER } from "@/lib/studentUtils";
import DueVoucherHtmlLayout from "@/components/dashboard/finance/DueVoucherHtmlLayout";
import { useReliablePrint } from "@/components/dashboard/finance/VoucherSharedParts";
import {
  LATE_FEE_LABEL,
  calculateLateFee,
  getLateFeeRuleHint,
  getTodayIsoDate,
  sanitizeFeeHeadLabel,
} from "@/lib/financeLateFee";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_SERVER_API ||
  process.env.NEXT_PUBLIC_SERVER_URL ||
  "http://localhost:5000";

const DEFAULT_GUARDIAN_NOTE =
  "আপনার সন্তানের শিক্ষা কার্যক্রম নির্বিঘ্ন রাখতে নির্ধারিত তারিখের মধ্যে উল্লিখিত বকেয়া ফি মাদরাসার হিসাব শাখায় পরিশোধ করার জন্য বিনীত অনুরোধ করা যাচ্ছে। ইতিমধ্যে পরিশোধ করে থাকলে এই নোটিশটি উপেক্ষা করুন।";

const round2 = (val) =>
  Math.round(((Number(val) || 0) + Number.EPSILON) * 100) / 100;

function getDefaultDeadlineDate() {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), 15);
  if (now.getDate() > 15) {
    target.setDate(now.getDate() + 5);
  }
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, "0");
  const d = String(target.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function DueVoucherTab({
  formatBanglaNumber,
  onCollectInIncome,
  getAuthHeaders,
  showToast,
}) {
  // Directory Filters
  const [selectedClass, setSelectedClass] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [issueDate, setIssueDate] = useState(() => getTodayIsoDate());
  const [onlyWithDue, setOnlyWithDue] = useState(true);

  // Due List & Selected Student Ledger
  const [duesList, setDuesList] = useState([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState("");

  const [selectedLedger, setSelectedLedger] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Voucher Customization State
  const [selectedMonths, setSelectedMonths] = useState([]);
  const [monthAmounts, setMonthAmounts] = useState({});
  const [includeSessionFee, setIncludeSessionFee] = useState(true);
  const [sessionFeeInput, setSessionFeeInput] = useState("0");
  const [selectedOptionalFees, setSelectedOptionalFees] = useState({});
  const [customItems, setCustomItems] = useState([]);
  const [lateFeeManualOverride, setLateFeeManualOverride] = useState(false);
  const [lateFeeInput, setLateFeeInput] = useState("0");
  const [discountInput, setDiscountInput] = useState("0");
  const [lastPaymentDate, setLastPaymentDate] = useState(() =>
    getDefaultDeadlineDate(),
  );
  const [guardianNote, setGuardianNote] = useState(DEFAULT_GUARDIAN_NOTE);

  // Save / Delete persistence state
  const [savingVoucher, setSavingVoucher] = useState(false);
  const [deletingVoucher, setDeletingVoucher] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState(null);

  const printRef = useRef(null);

  const notify = useCallback(
    (type, text) => {
      setSaveFeedback({ type, text });
      if (typeof showToast === "function") {
        showToast(text, type);
      }
      setTimeout(() => {
        setSaveFeedback((prev) => (prev?.text === text ? null : prev));
      }, 4500);
    },
    [showToast],
  );

  const handlePrintDueVoucher = useReliablePrint({
    contentRef: printRef,
    documentTitle: selectedLedger?.student?.studentId
      ? `Due-Voucher-${selectedLedger.student.studentId}-${issueDate}`
      : `Due-Voucher-${issueDate}`,
    size: "A5 portrait",
    margin: "0mm",
    extraCss: `
      html,
      body {
        width: 100% !important;
        height: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        background: var(--color-surface-card) !important;
      }

      .due-voucher-a5-sheet {
        width: 148mm !important;
        max-width: 148mm !important;
        height: 209mm !important;
        min-height: 209mm !important;
        margin: 0 auto !important;
        padding: 6mm !important;
        box-sizing: border-box !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        overflow: hidden !important;
      }
    `,
  });

  // Load class/search filtered student dues
  const fetchDuesList = useCallback(async () => {
    try {
      setListLoading(true);
      setListError("");
      const params = new URLSearchParams({
        date: issueDate,
        onlyWithDue: String(onlyWithDue),
      });
      if (selectedClass && selectedClass !== "all") {
        params.set("class", selectedClass);
      }
      if (searchQuery.trim()) {
        params.set("search", searchQuery.trim());
      }
      const res = await serverRequest(
        `${API_BASE_URL}/api/finance/dues?${params.toString()}`,
      );
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setDuesList(data.data);
      } else {
        setListError(data.message || "বকেয়া তালিকা লোড করা যায়নি।");
      }
    } catch (err) {
      console.error("Fetch dues error:", err);
      setListError("সার্ভার থেকে বকেয়া তালিকা লোড করতে সমস্যা হয়েছে।");
    } finally {
      setListLoading(false);
    }
  }, [selectedClass, searchQuery, issueDate, onlyWithDue]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDuesList();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchDuesList]);

  // Apply ledger (and any saved activeDueVoucher) into Due Voucher editor
  const applyLedgerToEditor = useCallback((ledger, targetDate) => {
    setSelectedLedger(ledger);
    setSaveFeedback(null);

    const unpaidList = Array.isArray(ledger?.unpaidMonths)
      ? ledger.unpaidMonths
      : [];
    const saved = ledger?.activeDueVoucher || null;

    // Default month amounts map
    const initialMonthAmounts = {};
    for (const m of unpaidList) {
      initialMonthAmounts[m.month] = String(m.dueAmount ?? 0);
    }

    if (saved) {
      const savedItems = Array.isArray(saved.items) ? saved.items : [];
      const unpaidKeySet = new Set(unpaidList.map((m) => m.month));

      // Hydrate monthly selections & edited amounts
      const savedMonths = Array.isArray(saved.selectedMonths)
        ? saved.selectedMonths.filter((ym) => unpaidKeySet.has(ym))
        : unpaidList.map((m) => m.month);
      setSelectedMonths(
        savedMonths.length > 0 ? savedMonths : unpaidList.map((m) => m.month),
      );

      for (const it of savedItems) {
        if (it.category === "monthly" && it.month && unpaidKeySet.has(it.month)) {
          initialMonthAmounts[it.month] = String(it.amount ?? 0);
        }
      }
      setMonthAmounts(initialMonthAmounts);

      // Hydrate session fee
      const savedSessionItem = savedItems.find((it) => it.category === "session");
      const hasSessionDue =
        (ledger?.summary?.sessionFeeDue || 0) > 0 ||
        (ledger?.summary?.defaultSessionFeeDue || 0) > 0;
      setIncludeSessionFee(
        Boolean(savedSessionItem) || (saved.includeSessionFee && hasSessionDue),
      );
      setSessionFeeInput(
        String(
          savedSessionItem
            ? savedSessionItem.amount
            : ledger?.summary?.sessionFeeDue ?? 0,
        ),
      );

      // Hydrate optional fees (Exam / Software)
      const nextOptional = {};
      const selectableList = Array.isArray(ledger?.selectableFees)
        ? ledger.selectableFees
        : [];
      for (const it of savedItems) {
        if (it.category === "optional") {
          const matchedFee = selectableList.find(
            (f) =>
              f.key === it.key ||
              sanitizeFeeHeadLabel(f.head) === sanitizeFeeHeadLabel(it.head) ||
              sanitizeFeeHeadLabel(f.label) === sanitizeFeeHeadLabel(it.label),
          );
          const feeKey = matchedFee?.key || it.key || it.head;
          nextOptional[feeKey] = {
            key: feeKey,
            label: matchedFee?.label || it.label || it.head,
            head: matchedFee?.head || it.head || it.label,
            defaultAmount: matchedFee?.amount ?? it.defaultAmount ?? it.amount,
            amount: String(it.amount ?? 0),
          };
        }
      }
      setSelectedOptionalFees(nextOptional);

      // Hydrate custom items
      const nextCustom = savedItems
        .filter((it) => it.category === "custom")
        .map((it) => ({
          label: sanitizeFeeHeadLabel(it.label || it.head || ""),
          amount: String(it.amount ?? 0),
        }));
      setCustomItems(nextCustom);

      // Hydrate late fee, discount, deadline, guardian note
      setLateFeeManualOverride(true);
      setLateFeeInput(String(saved.lateFee ?? 0));
      setDiscountInput(String(saved.discountAmount ?? 0));
      if (saved.lastPaymentDate) {
        setLastPaymentDate(saved.lastPaymentDate);
      }
      if (saved.guardianNote) {
        setGuardianNote(saved.guardianNote);
      }
    } else {
      const unpaidKeys = unpaidList.map((m) => m.month);
      setSelectedMonths(unpaidKeys);
      setMonthAmounts(initialMonthAmounts);
      const sessDue = ledger?.summary?.sessionFeeDue || 0;
      setIncludeSessionFee(sessDue > 0);
      setSessionFeeInput(String(sessDue));
      setSelectedOptionalFees({});
      setCustomItems([]);
      setLateFeeManualOverride(false);
      const autoFee = calculateLateFee(unpaidKeys.length, targetDate);
      setLateFeeInput(String(autoFee));
      setDiscountInput("0");
      setGuardianNote(DEFAULT_GUARDIAN_NOTE);
    }
  }, []);

  const handleSelectStudentFromList = async (ledgerItem) => {
    applyLedgerToEditor(ledgerItem, issueDate);
  };

  const handleRefreshSelectedLedger = useCallback(
    async (studentIdOverride) => {
      const sid = studentIdOverride || selectedLedger?.student?.studentId;
      if (!sid) return null;
      try {
        setDetailLoading(true);
        const res = await serverRequest(
          `${API_BASE_URL}/api/finance/students/${encodeURIComponent(sid)}/ledger?date=${encodeURIComponent(issueDate)}`,
        );
        const data = await res.json();
        if (data.success && data.data) {
          applyLedgerToEditor(data.data, issueDate);
          return data.data;
        }
      } catch (err) {
        console.error("Refresh ledger error:", err);
      } finally {
        setDetailLoading(false);
      }
      return null;
    },
    [selectedLedger?.student?.studentId, issueDate, applyLedgerToEditor],
  );

  // Auto-recompute late fee whenever selectedMonths or issueDate changes (unless manually overridden)
  const autoComputedLateFee = useMemo(
    () => calculateLateFee(selectedMonths.length, issueDate),
    [selectedMonths.length, issueDate],
  );

  const effectiveLateFee = lateFeeManualOverride
    ? round2(Math.max(0, parseFloat(lateFeeInput) || 0))
    : autoComputedLateFee;

  const toggleMonth = (ym) => {
    setSelectedMonths((prev) =>
      prev.includes(ym) ? prev.filter((m) => m !== ym) : [...prev, ym],
    );
  };

  const updateMonthAmount = (ym, val) => {
    setMonthAmounts((prev) => ({ ...prev, [ym]: val }));
  };

  const toggleOptionalFee = (feeObj) => {
    setSelectedOptionalFees((prev) => {
      const next = { ...prev };
      if (next[feeObj.key]) {
        delete next[feeObj.key];
      } else {
        next[feeObj.key] = {
          key: feeObj.key,
          label: feeObj.label,
          head: feeObj.head,
          defaultAmount: feeObj.amount || 0,
          amount: String(feeObj.amount || 0),
        };
      }
      return next;
    });
  };

  const updateOptionalFeeAmount = (key, val) => {
    setSelectedOptionalFees((prev) => ({
      ...prev,
      [key]: { ...prev[key], amount: val },
    }));
  };

  const handleAddCustomItem = () => {
    setCustomItems((prev) => [...prev, { label: "", amount: "" }]);
  };

  const handleUpdateCustomItem = (idx, field, val) => {
    setCustomItems((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              [field]: field === "label" ? sanitizeFeeHeadLabel(val) : val,
            }
          : item,
      ),
    );
  };

  const handleRemoveCustomItem = (idx) => {
    setCustomItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleResetAmountsToDefault = () => {
    if (!selectedLedger) return;
    const resetMonths = {};
    for (const m of selectedLedger.unpaidMonths || []) {
      resetMonths[m.month] = String(m.defaultDueAmount ?? m.dueAmount ?? 0);
    }
    setMonthAmounts(resetMonths);
    const defaultSess =
      selectedLedger.summary?.defaultSessionFeeDue ??
      selectedLedger.summary?.sessionFeeDue ??
      0;
    setSessionFeeInput(String(defaultSess));
    setLateFeeManualOverride(false);
    setLateFeeInput(String(autoComputedLateFee));
    setDiscountInput("0");
  };

  // Build Printable & Persistable Due Voucher Payload
  const dueVoucherData = useMemo(() => {
    if (!selectedLedger?.student) return null;

    const lineItems = [];

    // 1. Selected Unpaid Months (Monthly Tuition + Residential Fee) with Editable Amounts
    const activeMonthRows = (selectedLedger.unpaidMonths || []).filter((m) =>
      selectedMonths.includes(m.month),
    );
    for (const m of activeMonthRows) {
      const rawInput = monthAmounts[m.month];
      const editedAmount =
        rawInput !== undefined && rawInput !== ""
          ? round2(Math.max(0, parseFloat(rawInput) || 0))
          : round2(Number(m.dueAmount) || 0);
      const defaultDue = round2(Number(m.defaultDueAmount ?? m.dueAmount) || 0);

      const detailParts = [
        `টিউশন: ৳${formatBanglaNumber(m.tuitionFee || 0)}`,
      ];
      if (m.boardingFee > 0) {
        detailParts.push(`আবাসিক: ৳${formatBanglaNumber(m.boardingFee)}`);
      }
      if (m.paidAmount > 0) {
        detailParts.push(`আংশিক জমা: ৳${formatBanglaNumber(m.paidAmount)}`);
      }
      if (editedAmount !== defaultDue) {
        detailParts.push(
          `নির্ধারিত: ৳${formatBanglaNumber(defaultDue)} → সংশোধিত`,
        );
      }

      lineItems.push({
        key: `month-${m.month}`,
        category: "monthly",
        month: m.month,
        head: m.boardingFee > 0 ? "মাসিক টিউশন" : "মাসিক টিউশন",
        tuitionFee: m.tuitionFee || 0,
        boardingFee: m.boardingFee || 0,
        label: `মাসিক বেতন${m.boardingFee > 0 ? " ও আবাসিক ফি" : ""} — ${m.labelBn}`,
        detail: detailParts.join(" | "),
        defaultAmount: defaultDue,
        basePaidAmount: round2(Number(m.paidAmount) || 0),
        amount: editedAmount,
      });
    }

    // 2. Session Fee (if enabled & editable amount)
    const defaultSessionDue = round2(
      Number(
        selectedLedger.summary?.defaultSessionFeeDue ??
          selectedLedger.summary?.sessionFeeDue ??
          0,
      ),
    );
    const hasSessionAvailable =
      defaultSessionDue > 0 || (selectedLedger.summary?.sessionFeeDue || 0) > 0;
    if (includeSessionFee && hasSessionAvailable) {
      const editedSessionAmount =
        sessionFeeInput !== ""
          ? round2(Math.max(0, parseFloat(sessionFeeInput) || 0))
          : round2(Number(selectedLedger.summary?.sessionFeeDue) || 0);
      const sessDetails = [];
      if (selectedLedger.summary?.sessionFeePaid > 0) {
        sessDetails.push(
          `পূর্বের জমা: ৳${formatBanglaNumber(selectedLedger.summary.sessionFeePaid)}`,
        );
      } else {
        sessDetails.push("বাৎসরিক নির্ধারিত সেশন ফি");
      }
      if (editedSessionAmount !== defaultSessionDue) {
        sessDetails.push(
          `নির্ধারিত: ৳${formatBanglaNumber(defaultSessionDue)} → সংশোধিত`,
        );
      }

      lineItems.push({
        key: "session-fee",
        category: "session",
        head: "সেশন ভর্তি ফি",
        label: `সেশন ফি (${formatBanglaNumber(selectedLedger.activeSessionYear || "")})`,
        detail: sessDetails.join(" | "),
        defaultAmount: defaultSessionDue,
        basePaidAmount: round2(Number(selectedLedger.summary?.sessionFeePaid) || 0),
        amount: editedSessionAmount,
      });
    }

    // 3. Selectable On-Demand Fees (Exam Fee / Software Fee)
    Object.entries(selectedOptionalFees).forEach(([key, fee]) => {
      const amt = round2(Math.max(0, parseFloat(fee?.amount) || 0));
      if (amt > 0) {
        lineItems.push({
          key: fee.key || key,
          category: "optional",
          head: sanitizeFeeHeadLabel(fee.head || fee.label),
          label: sanitizeFeeHeadLabel(fee.label || fee.head),
          detail: "নির্বাচিত অতিরিক্ত ফি",
          defaultAmount: round2(Number(fee.defaultAmount ?? amt) || 0),
          basePaidAmount: 0,
          amount: amt,
        });
      }
    });

    // 4. Custom Extra Items
    customItems.forEach((item, idx) => {
      const amt = round2(Math.max(0, parseFloat(item.amount) || 0));
      if (item.label?.trim() && amt > 0) {
        lineItems.push({
          key: `custom-${idx}`,
          category: "custom",
          head: sanitizeFeeHeadLabel(item.label.trim()),
          label: sanitizeFeeHeadLabel(item.label.trim()),
          detail: "",
          defaultAmount: amt,
          basePaidAmount: 0,
          amount: amt,
        });
      }
    });

    const subtotal = round2(
      lineItems.reduce((sum, it) => sum + (Number(it.amount) || 0), 0),
    );
    const grossAmount = round2(subtotal + effectiveLateFee);
    const rawDiscount = round2(Math.max(0, parseFloat(discountInput) || 0));
    const discountAmount = round2(Math.min(grossAmount, rawDiscount));
    const netAmount = round2(Math.max(0, grossAmount - discountAmount));
    const compactDate = String(issueDate || "").replace(/-/g, "").slice(2);

    return {
      _id: selectedLedger.activeDueVoucher?._id || null,
      voucherNo:
        selectedLedger.activeDueVoucher?.voucherNo ||
        `DUE-${compactDate}-${selectedLedger.student.studentId}`,
      student: selectedLedger.student,
      activeSessionYear: selectedLedger.activeSessionYear || "",
      selectedMonths,
      includeSessionFee,
      issueDate,
      lastPaymentDate,
      items: lineItems,
      lateFee: effectiveLateFee,
      subtotal,
      grossAmount,
      discountAmount,
      netAmount,
      grandTotal: netAmount,
      guardianNote,
      isSaved: Boolean(selectedLedger.activeDueVoucher?._id),
    };
  }, [
    selectedLedger,
    selectedMonths,
    monthAmounts,
    includeSessionFee,
    sessionFeeInput,
    selectedOptionalFees,
    customItems,
    effectiveLateFee,
    discountInput,
    issueDate,
    lastPaymentDate,
    guardianNote,
    formatBanglaNumber,
  ]);

  const rawDiscountNum = parseFloat(discountInput) || 0;
  const isDiscountCapped =
    dueVoucherData && rawDiscountNum > dueVoucherData.grossAmount;

  // Save or Update Due Voucher in MongoDB
  const handleSaveDueVoucher = async () => {
    if (!dueVoucherData || !selectedLedger?.student) return;
    if (dueVoucherData.items.length === 0 && dueVoucherData.lateFee <= 0) {
      notify("error", "সংরক্ষণ করার জন্য অন্তত একটি বকেয়া খাত নির্বাচন করুন।");
      return;
    }

    try {
      setSavingVoucher(true);
      const isUpdate = Boolean(dueVoucherData._id);
      const url = isUpdate
        ? `${API_BASE_URL}/api/finance/due-vouchers/${dueVoucherData._id}`
        : `${API_BASE_URL}/api/finance/due-vouchers`;
      const method = isUpdate ? "PUT" : "POST";

      const headers =
        typeof getAuthHeaders === "function"
          ? getAuthHeaders(true)
          : { "Content-Type": "application/json" };

      const res = await serverRequest(url, {
        method,
        headers,
        body: JSON.stringify({
          voucherNo: dueVoucherData.voucherNo,
          studentId: selectedLedger.student.studentId,
          student: selectedLedger.student,
          activeSessionYear: dueVoucherData.activeSessionYear,
          selectedMonths: dueVoucherData.selectedMonths,
          includeSessionFee: dueVoucherData.includeSessionFee,
          issueDate: dueVoucherData.issueDate,
          lastPaymentDate: dueVoucherData.lastPaymentDate,
          items: dueVoucherData.items,
          lateFee: dueVoucherData.lateFee,
          grossAmount: dueVoucherData.grossAmount,
          discountAmount: dueVoucherData.discountAmount,
          netAmount: dueVoucherData.netAmount,
          guardianNote: dueVoucherData.guardianNote,
        }),
      });
      const data = await res.json();
      if (data.success) {
        notify(
          "success",
          data.message ||
            (isUpdate
              ? "বকেয়া ভাউচার সফলভাবে আপডেট করা হয়েছে!"
              : "বকেয়া ভাউচার সফলভাবে সংরক্ষণ করা হয়েছে!"),
        );
        await Promise.all([
          handleRefreshSelectedLedger(selectedLedger.student.studentId),
          fetchDuesList(),
        ]);
      } else {
        notify("error", data.message || "বকেয়া ভাউচার সংরক্ষণ করা যায়নি।");
      }
    } catch (err) {
      console.error("Save due voucher error:", err);
      notify("error", "সার্ভারে বকেয়া ভাউচার সংরক্ষণ করতে সমস্যা হয়েছে।");
    } finally {
      setSavingVoucher(false);
    }
  };

  // Delete / Cancel saved unpaid Due Voucher to restore default fee chart
  const handleDeleteSavedVoucher = async () => {
    const voucherId = selectedLedger?.activeDueVoucher?._id;
    if (!voucherId) return;
    try {
      setDeletingVoucher(true);
      const headers =
        typeof getAuthHeaders === "function"
          ? getAuthHeaders(false)
          : {};
      const res = await serverRequest(
        `${API_BASE_URL}/api/finance/due-vouchers/${voucherId}`,
        {
          method: "DELETE",
          headers,
        },
      );
      const data = await res.json();
      if (data.success) {
        notify("success", data.message || "সংরক্ষিত বকেয়া ভাউচার বাতিল হয়েছে।");
        await Promise.all([
          handleRefreshSelectedLedger(selectedLedger.student.studentId),
          fetchDuesList(),
        ]);
      } else {
        notify("error", data.message || "বকেয়া ভাউচার বাতিল করা যায়নি।");
      }
    } catch (err) {
      console.error("Delete due voucher error:", err);
      notify("error", "বকেয়া ভাউচার বাতিল করতে সমস্যা হয়েছে।");
    } finally {
      setDeletingVoucher(false);
    }
  };

  const hasSessionRow =
    (selectedLedger?.summary?.sessionFeeDue || 0) > 0 ||
    (selectedLedger?.summary?.defaultSessionFeeDue || 0) > 0;

  return (
    <div className="space-y-6 print:hidden">
      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-border-soft/60 shadow-xs p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200">
              <FileWarning className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-primary">
                বকেয়া ভাউচার (Due Voucher &amp; Notice)
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                শিক্ষার্থী নির্বাচন করে প্রতিটি খাতের টাকা পরিবর্তন, ডিসকাউন্ট/ছাড় ও {LATE_FEE_LABEL} সহ বকেয়া ভাউচার সংরক্ষণ ও প্রিন্ট করুন
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchDuesList}
            disabled={listLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-tint text-primary border border-border-soft text-xs font-bold hover:bg-primary hover:text-white transition-colors self-start sm:self-auto cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${listLoading ? "animate-spin" : ""}`} />
            <span>তালিকা রিফ্রেশ</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <label className="text-[11px] font-bold text-slate-600 block mb-1">
              শিক্ষার্থী খুঁজুন (আইডি / নাম / রোল)
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="নাম বা আইডি লিখুন..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-8 py-2 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-accent"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="p-1 text-slate-400 hover:text-rose-600 absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">
              শ্রেণি অনুযায়ী ফিল্টার
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold w-full bg-white focus:outline-none focus:border-accent"
            >
              <option value="all">সকল শ্রেণি</option>
              {CLASS_ORDER.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">
              হিসাব ও নোটিশ তারিখ
            </label>
            <input
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold w-full focus:outline-none focus:border-accent"
            />
          </div>

          <div className="flex items-end">
            <label className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs font-bold text-slate-700">
              <span>শুধুমাত্র বকেয়াপ্রাপ্ত শিক্ষার্থী</span>
              <input
                type="checkbox"
                checked={onlyWithDue}
                onChange={(e) => setOnlyWithDue(e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Main Split Workspace: Left = Student Dues Directory | Right = Due Voucher Composer & Print Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Students with Dues List (5 cols) */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-black text-primary flex items-center gap-1.5">
              <Users className="w-4 h-4 text-accent" />
              <span>শিক্ষার্থীদের বকেয়া তালিকা</span>
            </span>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-surface-tint text-primary border border-border-soft">
              মোট {formatBanglaNumber(duesList.length)} জন
            </span>
          </div>

          {listLoading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-slate-500 font-bold">
              <Loader2 className="w-7 h-7 animate-spin text-accent" />
              <span>বকেয়া হিসাব প্রস্তুত হচ্ছে...</span>
            </div>
          ) : listError ? (
            <div className="p-6 text-center text-xs font-bold text-rose-700">
              {listError}
            </div>
          ) : duesList.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="text-xs font-bold text-slate-600">
                নির্বাচিত ফিল্টারে কোনো বকেয়াপ্রাপ্ত শিক্ষার্থী পাওয়া যায়নি।
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[760px] overflow-y-auto">
              {duesList.map((item) => {
                const isSelected =
                  selectedLedger?.student?.studentId === item.student.studentId;
                return (
                  <button
                    key={item.student._id || item.student.studentId}
                    type="button"
                    onClick={() => handleSelectStudentFromList(item)}
                    className={`w-full text-left p-3.5 transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? "bg-surface-tint/90 border-l-4 border-l-primary"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black text-slate-900 truncate">
                          {item.student.name}
                        </span>
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">
                          {item.student.studentId}
                        </span>
                        {item.activeDueVoucher && (
                          <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                            সংরক্ষিত
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5">
                        <span>{item.student.className}</span>
                        {item.student.roll && (
                          <span>• রোল {formatBanglaNumber(item.student.roll)}</span>
                        )}
                        <span>• {item.student.residentialType}</span>
                      </div>
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {item.summary.dueMonthsCount > 0 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 border border-rose-200">
                            {formatBanglaNumber(item.summary.dueMonthsCount)} মাস বকেয়া
                          </span>
                        )}
                        {item.summary.sessionFeeDue > 0 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200">
                            সেশন ফি বকেয়া
                          </span>
                        )}
                        {item.summary.lateFee > 0 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-orange-50 text-orange-800 border border-orange-200">
                            {LATE_FEE_LABEL}: ৳{formatBanglaNumber(item.summary.lateFee)}
                          </span>
                        )}
                        {item.summary.discountAmount > 0 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                            ছাড়: ৳{formatBanglaNumber(item.summary.discountAmount)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-[10px] text-slate-400 font-bold">সর্বমোট প্রদেয়</p>
                      <p className="text-sm font-black text-rose-700">
                        ৳{" "}
                        {formatBanglaNumber(
                          (item.summary.netPayable || 0).toLocaleString("bn-BD"),
                        )}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Due Voucher Editor & Live Printable Preview (7 cols) */}
        <div className="xl:col-span-7 space-y-5">
          {!selectedLedger ? (
            <div className="bg-white rounded-2xl border border-dashed border-border-soft p-12 text-center space-y-2">
              <FileWarning className="w-10 h-10 text-accent mx-auto opacity-75" />
              <h3 className="text-sm font-black text-primary">
                বকেয়া ভাউচার তৈরি করতে বাম পাশ থেকে একজন শিক্ষার্থী নির্বাচন করুন
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                শিক্ষার্থী নির্বাচন করলেই অপরিশোধিত মাস, সেশন ফি এবং নির্ধারিত নিয়ম অনুযায়ী {LATE_FEE_LABEL} যুক্ত হবে — প্রতিটি খাতের টাকা সরাসরি পরিবর্তন ও ডিসকাউন্ট যুক্ত করা যাবে।
              </p>
            </div>
          ) : (
            <>
              {/* Customization Panel */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-black text-primary">
                        {selectedLedger.student.name} ({selectedLedger.student.studentId})
                      </h3>
                      {selectedLedger.activeDueVoucher && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          সংরক্ষিত: {selectedLedger.activeDueVoucher.voucherNo}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      শ্রেণি: {selectedLedger.student.className} • {selectedLedger.student.residentialType} • মাসিক হার: ৳
                      {formatBanglaNumber(
                        (selectedLedger.rates?.expectedMonthlyTotal || 0).toLocaleString(
                          "bn-BD",
                        ),
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleRefreshSelectedLedger()}
                      disabled={detailLoading}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${detailLoading ? "animate-spin" : ""}`}
                      />
                      <span>আপডেট</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetAmountsToDefault}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                      title="সকল খাতের পরিমাণ ও ডিসকাউন্ট ডিফল্ট হারে রিসেট করুন"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>ডিফল্ট</span>
                    </button>

                    {selectedLedger.activeDueVoucher?._id && (
                      <button
                        type="button"
                        onClick={handleDeleteSavedVoucher}
                        disabled={deletingVoucher}
                        className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        title="সংরক্ষিত বকেয়া ভাউচার বাতিল করুন"
                      >
                        {deletingVoucher ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        <span>বাতিল</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleSaveDueVoucher}
                      disabled={savingVoucher || !dueVoucherData}
                      className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-xs disabled:opacity-40 cursor-pointer"
                    >
                      {savingVoucher ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {selectedLedger.activeDueVoucher?._id
                          ? "আপডেট সংরক্ষণ"
                          : "সংরক্ষণ করুন"}
                      </span>
                    </button>

                    {onCollectInIncome && (
                      <button
                        type="button"
                        onClick={() =>
                          onCollectInIncome(selectedLedger.student, dueVoucherData)
                        }
                        className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowRightCircle className="w-3.5 h-3.5" />
                        <span>আয় এন্ট্রিতে সংগ্রহ করুন</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handlePrintDueVoucher()}
                      disabled={!dueVoucherData || dueVoucherData.grossAmount <= 0}
                      className="px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-xs disabled:opacity-40 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>প্রিন্ট (A5)</span>
                    </button>
                  </div>
                </div>

                {/* Inline Save / Error Feedback */}
                {saveFeedback && (
                  <div
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border ${
                      saveFeedback.type === "success"
                        ? "bg-emerald-50 text-emerald-900 border-emerald-200"
                        : "bg-rose-50 text-rose-900 border-rose-200"
                    }`}
                  >
                    {saveFeedback.type === "success" ? (
                      <CheckCircle className="w-4 h-4 shrink-0 text-emerald-700" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-700" />
                    )}
                    <span>{saveFeedback.text}</span>
                  </div>
                )}

                {/* 1. Unpaid Months Checkboxes with Editable Numeric Fee Amount */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700">
                      ১. অপরিশোধিত মাসসমূহ ও মাসিক বেতন (সরাসরি পরিবর্তনযোগ্য —{" "}
                      {formatBanglaNumber(selectedMonths.length)} মাস নির্বাচিত):
                    </label>
                  </div>

                  {selectedLedger.unpaidMonths?.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selectedLedger.unpaidMonths.map((m) => {
                        const checked = selectedMonths.includes(m.month);
                        const defaultDue = Number(
                          m.defaultDueAmount ?? m.dueAmount ?? 0,
                        );
                        const currentVal =
                          monthAmounts[m.month] !== undefined
                            ? monthAmounts[m.month]
                            : String(m.dueAmount ?? 0);
                        const numericVal = parseFloat(currentVal) || 0;
                        const isModified = checked && numericVal !== defaultDue;

                        return (
                          <div
                            key={m.month}
                            className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                              checked
                                ? "bg-rose-50/70 text-rose-950 border-rose-300"
                                : "bg-slate-50 text-slate-500 border-slate-200"
                            }`}
                          >
                            <label className="flex items-center gap-2 cursor-pointer min-w-0 flex-1">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleMonth(m.month)}
                                className="accent-rose-600 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="truncate">{m.labelBn}</div>
                                <div className="text-[10px] font-medium text-slate-500 flex items-center gap-1 flex-wrap">
                                  <span>
                                    নির্ধারিত: ৳{formatBanglaNumber(defaultDue)}
                                  </span>
                                  {m.paidAmount > 0 && (
                                    <span className="text-emerald-700">
                                      (জমা: ৳{formatBanglaNumber(m.paidAmount)})
                                    </span>
                                  )}
                                  {isModified && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        updateMonthAmount(
                                          m.month,
                                          String(defaultDue),
                                        );
                                      }}
                                      className="text-primary underline cursor-pointer ml-0.5"
                                      title="ডিফল্ট পরিমাণে ফিরিয়ে নিন"
                                    >
                                      রিসেট
                                    </button>
                                  )}
                                </div>
                              </div>
                            </label>

                            {checked ? (
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-[11px] text-slate-500">৳</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  aria-label={`${m.labelBn} বকেয়া পরিমাণ`}
                                  value={currentVal}
                                  onChange={(e) =>
                                    updateMonthAmount(m.month, e.target.value)
                                  }
                                  className={`w-24 px-2 py-1 bg-white border rounded-lg text-right text-xs font-black focus:outline-none focus:border-accent ${
                                    isModified
                                      ? "border-accent text-primary ring-1 ring-accent/30"
                                      : "border-rose-300 text-rose-950"
                                  }`}
                                />
                              </div>
                            ) : (
                              <span className="text-slate-400 shrink-0">
                                ৳{formatBanglaNumber(m.dueAmount)}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-emerald-700 font-semibold">
                      কোনো মাসিক বেতন বকেয়া নেই।
                    </p>
                  )}
                </div>

                {/* 2. Editable Session Fee + Selectable Exam/Software Fees & 3. Late Fee */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 block">
                      ২. সেশন ফি ও ঐচ্ছিক খাত (টাকা পরিবর্তনযোগ্য):
                    </label>
                    <div className="space-y-2">
                      {hasSessionRow && (
                        <div
                          className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs font-bold ${
                            includeSessionFee
                              ? "border-amber-300 bg-amber-50/70 text-amber-950"
                              : "border-slate-200 bg-slate-50/70 text-slate-500"
                          }`}
                        >
                          <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                            <input
                              type="checkbox"
                              checked={includeSessionFee}
                              onChange={(e) =>
                                setIncludeSessionFee(e.target.checked)
                              }
                              className="accent-amber-600 shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="block truncate">সেশন ফি বকেয়া</span>
                              <span className="text-[10px] font-medium text-slate-500">
                                নির্ধারিত: ৳
                                {formatBanglaNumber(
                                  selectedLedger.summary?.defaultSessionFeeDue ??
                                    selectedLedger.summary?.sessionFeeDue ??
                                    0,
                                )}
                              </span>
                            </div>
                          </label>
                          {includeSessionFee ? (
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-[11px] text-slate-500">৳</span>
                              <input
                                type="number"
                                min="0"
                                step="any"
                                aria-label="সেশন ফি বকেয়া পরিমাণ"
                                value={sessionFeeInput}
                                onChange={(e) =>
                                  setSessionFeeInput(e.target.value)
                                }
                                className="w-24 px-2 py-1 bg-white border border-amber-300 rounded-lg text-right text-xs font-black text-amber-950 focus:outline-none focus:border-accent"
                              />
                            </div>
                          ) : (
                            <span className="text-slate-500">
                              ৳
                              {formatBanglaNumber(
                                selectedLedger.summary?.sessionFeeDue || 0,
                              )}
                            </span>
                          )}
                        </div>
                      )}

                      {(selectedLedger.selectableFees || []).map((fee) => {
                        const activeObj = selectedOptionalFees[fee.key];
                        const isChecked = Boolean(activeObj);
                        return (
                          <div
                            key={fee.key}
                            className={`flex items-center justify-between gap-2 p-2 rounded-xl border text-xs font-bold ${
                              isChecked
                                ? "border-accent bg-surface-tint/60 text-primary"
                                : "border-slate-200 bg-slate-50/70 text-slate-700"
                            }`}
                          >
                            <label className="flex items-center gap-2 cursor-pointer flex-1">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleOptionalFee(fee)}
                                className="accent-primary"
                              />
                              <span>{fee.label}</span>
                            </label>
                            {isChecked ? (
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-[11px] text-slate-500">৳</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={activeObj.amount}
                                  onChange={(e) =>
                                    updateOptionalFeeAmount(fee.key, e.target.value)
                                  }
                                  className="w-24 px-2 py-1 bg-white border border-border-soft rounded-lg text-right text-xs font-bold"
                                />
                              </div>
                            ) : (
                              <span className="text-slate-500">
                                ৳{formatBanglaNumber(fee.amount)}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Auto বিলম্ব ফি + Override + Deadline */}
                  <div className="space-y-2.5 bg-amber-50/60 p-3 rounded-xl border border-amber-200">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-black text-amber-950">
                        ৩. {LATE_FEE_LABEL} (স্বয়ংক্রিয় / কাস্টম)
                      </label>
                      {lateFeeManualOverride && (
                        <button
                          type="button"
                          onClick={() => {
                            setLateFeeManualOverride(false);
                            setLateFeeInput(String(autoComputedLateFee));
                          }}
                          className="text-[10px] font-bold text-primary underline cursor-pointer"
                        >
                          অটো রিসেট (৳{formatBanglaNumber(autoComputedLateFee)})
                        </button>
                      )}
                    </div>
                    <p className="text-[10.5px] text-amber-900 font-medium">
                      {getLateFeeRuleHint(selectedMonths.length, issueDate)}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 block mb-0.5">
                          {LATE_FEE_LABEL} (৳)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={
                            lateFeeManualOverride
                              ? lateFeeInput
                              : String(autoComputedLateFee)
                          }
                          onChange={(e) => {
                            setLateFeeManualOverride(true);
                            setLateFeeInput(e.target.value);
                          }}
                          className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-bold text-right"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 block mb-0.5">
                          পরিশোধের শেষ তারিখ
                        </label>
                        <input
                          type="date"
                          value={lastPaymentDate}
                          onChange={(e) => setLastPaymentDate(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-bold"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Optional Custom Line Items */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">
                      ৪. অতিরিক্ত কাস্টম বকেয়া খাত (ঐচ্ছিক)
                    </span>
                    <button
                      type="button"
                      onClick={handleAddCustomItem}
                      className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> খাত যোগ করুন
                    </button>
                  </div>
                  {customItems.map((ci, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="খাতের বিবরণ লিখুন"
                        value={ci.label}
                        onChange={(e) =>
                          handleUpdateCustomItem(idx, "label", e.target.value)
                        }
                        className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                      />
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="টাকা"
                        value={ci.amount}
                        onChange={(e) =>
                          handleUpdateCustomItem(idx, "amount", e.target.value)
                        }
                        className="w-28 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs text-right"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomItem(idx)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* 5. Discount (ডিসকাউন্ট / ছাড়) & Live Net Payable Breakdown */}
                <div className="pt-2 border-t border-slate-100">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-surface-subtle/80 border border-border-soft rounded-xl p-3.5 items-center">
                    <div className="md:col-span-5 space-y-1">
                      <label className="text-xs font-black text-primary flex items-center gap-1.5">
                        <Percent className="w-3.5 h-3.5 text-accent" />
                        <span>৫. ডিসকাউন্ট / ছাড় (Discount)</span>
                      </label>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-500">৳</span>
                        <input
                          type="number"
                          min="0"
                          max={dueVoucherData?.grossAmount || 0}
                          step="any"
                          placeholder="0"
                          value={discountInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "") {
                              setDiscountInput("");
                              return;
                            }
                            const num = parseFloat(val);
                            if (Number.isNaN(num) || num < 0) {
                              setDiscountInput("0");
                              return;
                            }
                            const maxCap = dueVoucherData?.grossAmount || 0;
                            setDiscountInput(
                              num > maxCap ? String(maxCap) : val,
                            );
                          }}
                          onBlur={() => {
                            const num = Math.max(0, parseFloat(discountInput) || 0);
                            const maxCap = dueVoucherData?.grossAmount || 0;
                            setDiscountInput(String(round2(Math.min(maxCap, num))));
                          }}
                          className="w-full px-3 py-1.5 bg-white border border-border-soft rounded-lg text-xs font-black text-right text-emerald-900 focus:outline-none focus:border-accent"
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium">
                        {isDiscountCapped
                          ? `সর্বোচ্চ মোট বকেয়া ৳${formatBanglaNumber(dueVoucherData?.grossAmount || 0)} পর্যন্ত ছাড় প্রযোজ্য`
                          : "মোট বকেয়া থেকে প্রযোজ্য ছাড় বাদ দিয়ে সর্বমোট প্রদেয় নির্ধারিত হবে"}
                      </p>
                    </div>

                    <div className="md:col-span-7 bg-white rounded-xl border border-slate-200 p-3 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-slate-600 font-semibold">
                        <span>মোট বকেয়া (Gross Total):</span>
                        <span className="font-bold text-slate-900">
                          ৳{" "}
                          {formatBanglaNumber(
                            (dueVoucherData?.grossAmount || 0).toLocaleString(
                              "bn-BD",
                            ),
                          )}
                        </span>
                      </div>

                      {(dueVoucherData?.discountAmount || 0) > 0 && (
                        <div className="flex items-center justify-between text-emerald-700 font-bold">
                          <span>ডিসকাউন্ট / ছাড়:</span>
                          <span>
                            - ৳{" "}
                            {formatBanglaNumber(
                              (dueVoucherData?.discountAmount || 0).toLocaleString(
                                "bn-BD",
                              ),
                            )}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-1.5 border-t border-slate-200 text-primary font-black text-sm">
                        <span>সর্বমোট প্রদেয় (Net Payable Due):</span>
                        <span>
                          ৳{" "}
                          {formatBanglaNumber(
                            (dueVoucherData?.netAmount || 0).toLocaleString(
                              "bn-BD",
                            ),
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Custom Guardian Note */}
                <div className="pt-2 border-t border-slate-100">
                  <label className="text-xs font-bold text-slate-600 block mb-1">
                    অভিভাবকের জন্য নির্দেশনা / মন্তব্য
                  </label>
                  <textarea
                    rows={2}
                    value={guardianNote}
                    onChange={(e) =>
                      setGuardianNote(sanitizeFeeHeadLabel(e.target.value))
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-accent resize-none"
                  />
                </div>
              </div>

              {/* Live Print Preview Container */}
              <div className="bg-slate-100/80 rounded-2xl border border-slate-200 p-4 sm:p-6 overflow-x-auto">
                <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                  <span className="text-xs font-black text-slate-700">
                    🖨️ প্রিন্ট প্রিভিউ (A5 Portrait — Bornomala Font)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveDueVoucher}
                      disabled={savingVoucher || !dueVoucherData}
                      className="px-3.5 py-1.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-xs disabled:opacity-40 cursor-pointer"
                    >
                      {savingVoucher ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      <span>সংরক্ষণ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePrintDueVoucher()}
                      disabled={!dueVoucherData || dueVoucherData.grossAmount <= 0}
                      className="px-4 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-950 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs disabled:opacity-40 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>প্রিন্ট / PDF সংরক্ষণ</span>
                    </button>
                  </div>
                </div>

                <div
                  ref={printRef}
                  className="bg-white shadow-md rounded-lg mx-auto w-fit"
                >
                  <DueVoucherHtmlLayout voucher={dueVoucherData} />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
