"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Link from "next/link";
import { useReactToPrint } from "react-to-print";
import {
  Calendar,
  CreditCard,
  Clock,
  User,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Printer,
  Briefcase,
  Layers,
  Bell,
  Edit3,
  Save,
  Wallet,
  Building,
  FileText,
  AlertTriangle,
  Settings,
  Banknote,
  TrendingDown,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { toast } from "react-toastify";
import { serverRequest } from "@/lib/serverActionClient";
import siteConfig from "@/config/siteConfig";
import StaffIdFront from "@/components/dashboard/staff/id-card/StaffIdFront";
import StaffIdBack from "@/components/dashboard/staff/id-card/StaffIdBack";
import StaffPayslipPrintLayout from "@/components/print/StaffPayslipPrintLayout";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const toBn = (val) =>
  String(val ?? "").replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)] || d);

const formatTaka = (amount) => {
  const num = Number(amount) || 0;
  return `৳ ${toBn(num.toLocaleString("en-IN"))}`;
};

const BANGLA_MONTHS = [
  { value: "01", label: "জানুয়ারি" },
  { value: "02", label: "ফেব্রুয়ারি" },
  { value: "03", label: "মার্চ" },
  { value: "04", label: "এপ্রিল" },
  { value: "05", label: "মে" },
  { value: "06", label: "জুন" },
  { value: "07", label: "জুলাই" },
  { value: "08", label: "আগস্ট" },
  { value: "09", label: "সেপ্টেম্বর" },
  { value: "10", label: "অক্টোবর" },
  { value: "11", label: "নভেম্বর" },
  { value: "12", label: "ডিসেম্বর" },
];

const DEPARTMENTS = [
  "সাধারণ প্রশাসন ও অফিস",
  "হিসাব ও অর্থ শাখা",
  "লাইব্রেরি ও বুক ব্যাংক",
  "নিরাপত্তা ও শৃঙ্খলা",
  "খাদ্য ও ডাইনিং",
  "হোস্টেল ও পরিচ্ছন্নতা",
  "চিকিৎসা ও সেবা",
  "অন্যান্য",
];

const DESIGNATIONS = [
  "অফিস সহকারী (Office Assistant)",
  "প্রধান অফিস সহকারী (Head Assistant)",
  "হিসাব কর্মকর্তা (Accountant)",
  "সহকারী হিসাবরক্ষক (Asst. Accountant)",
  "গ্রন্থাগারিক (Librarian)",
  "সহকারী গ্রন্থাগারিক (Asst. Librarian)",
  "নিরাপত্তা প্রহরী (Security Guard)",
  "প্রধান বাবুর্চি (Head Chef)",
  "বাবুর্চি ও ডাইনিং সহকারী (Chef & Dining Assistant)",
  "ড্রাইভার (Madrasah Driver)",
  "পরিচ্ছন্নতাকর্মী (Cleaner / Janitor)",
  "দারোয়ান / কেয়ারটেকার (Caretaker)",
  "অন্যান্য কর্মী (Other Staff)",
];

const BLOOD_GROUPS = [
  "A (+)",
  "A (-)",
  "B (+)",
  "B (-)",
  "O (+)",
  "O (-)",
  "AB (+)",
  "AB (-)",
];

const PAYSLIP_PRINT_STYLE = `
  @page {
    size: A4 portrait;
    margin: 0mm !important;
  }
  @media print {
    html, body {
      width: 210mm !important;
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
  }
`;

function buildFormFromProfile(p, user) {
  return {
    fullName: p?.fullName || user?.name || "",
    nameEnglish: p?.nameEnglish || "",
    staffId: p?.staffId || "",
    designation: p?.designation || DESIGNATIONS[0],
    department: p?.department || DEPARTMENTS[0],
    phone: p?.phone || "",
    email: p?.email || user?.email || "",
    dateOfBirth: p?.dateOfBirth || "",
    bloodGroup: p?.bloodGroup || "",
    nid: p?.nid || "",
    emergencyContact: p?.emergencyContact || "",
    joiningDate: p?.joiningDate || "",
    employmentType: p?.employmentType || "ফুল-টাইম (Full-time)",
    workShift: p?.workShift || "২ টার্ম (সকাল-রাত)",
    salaryDetails: {
      basicSalary: p?.salaryDetails?.basicSalary || "",
      houseRent: p?.salaryDetails?.houseRent || "",
      medicalAllowance: p?.salaryDetails?.medicalAllowance || "",
      otherAllowance: p?.salaryDetails?.otherAllowance || "",
      totalSalary: p?.salaryDetails?.totalSalary || "",
    },
    address: p?.address || "",
    addressDetails: {
      village: p?.addressDetails?.village || "",
      postOffice: p?.addressDetails?.postOffice || "",
      thana: p?.addressDetails?.thana || "",
      district: p?.addressDetails?.district || "",
    },
    bankAccount: {
      bankName: p?.bankAccount?.bankName || "",
      accountNumber: p?.bankAccount?.accountNumber || "",
      branchName: p?.bankAccount?.branchName || "",
      routingNumber: p?.bankAccount?.routingNumber || "",
      accountType: p?.bankAccount?.accountType || "সঞ্চয়ী (Savings)",
      mobileBanking: p?.bankAccount?.mobileBanking || "",
      mobileBankingNumber: p?.bankAccount?.mobileBankingNumber || "",
    },
    profileImage: p?.profileImage || "",
    bio: p?.bio || "",
  };
}

export default function StaffDashboardClient({
  initialData = {},
  initialUser = null,
}) {
  const initialStaffPayload = initialData?.staff?.success
    ? initialData.staff
    : null;

  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "salary" | "profile"
  const [loading, setLoading] = useState(() => !initialStaffPayload);
  const [isSaving, setIsSaving] = useState(false);

  const [profileData, setProfileData] = useState(
    initialStaffPayload?.profile || null,
  );
  const [todayAttendance, setTodayAttendance] = useState(
    initialStaffPayload?.todayAttendance || null,
  );
  const [stats, setStats] = useState(initialStaffPayload?.stats || null);
  const [salarySummary, setSalarySummary] = useState(
    initialStaffPayload?.salarySummary || null,
  );
  const [recentLogs, setRecentLogs] = useState(
    Array.isArray(initialStaffPayload?.recentAttendanceLogs)
      ? initialStaffPayload.recentAttendanceLogs
      : [],
  );
  const [recentNotices, setRecentNotices] = useState(
    Array.isArray(initialStaffPayload?.recentNotices)
      ? initialStaffPayload.recentNotices
      : [],
  );

  // Selected pay period for Salary & Payslip tab
  const nowDate = useMemo(() => new Date(), []);
  const [selectedMonth, setSelectedMonth] = useState(
    initialStaffPayload?.salarySummary?.month ||
      String(nowDate.getMonth() + 1).padStart(2, "0"),
  );
  const [selectedYear, setSelectedYear] = useState(
    initialStaffPayload?.salarySummary?.year || String(nowDate.getFullYear()),
  );
  const [salaryLoading, setSalaryLoading] = useState(false);

  const [idCardSide, setIdCardSide] = useState("front");
  const [currentTimeStr, setCurrentTimeStr] = useState("");
  const [currentDateStr, setCurrentDateStr] = useState("");
  const [formData, setFormData] = useState(() =>
    buildFormFromProfile(initialStaffPayload?.profile, initialUser),
  );

  const skipInitialFetchRef = useRef(Boolean(initialStaffPayload));
  const payslipPrintRef = useRef(null);

  const yearOptions = useMemo(() => {
    const y = nowDate.getFullYear();
    return [y - 1, y, y + 1].map(String);
  }, [nowDate]);

  const handlePrintPayslip = useReactToPrint({
    contentRef: payslipPrintRef,
    documentTitle: `Staff-Payslip-${profileData?.staffId || "Staff"}-${selectedYear}-${selectedMonth}`,
    pageStyle: PAYSLIP_PRINT_STYLE,
  });

  // Live Dhaka Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(
        new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Dhaka",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        }).format(now),
      );
      setCurrentDateStr(
        new Intl.DateTimeFormat("bn-BD", {
          timeZone: "Asia/Dhaka",
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        }).format(now),
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch complete dashboard payload
  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const email = initialUser?.email || "";
      const params = new URLSearchParams();
      if (email) params.set("email", email);
      params.set("month", selectedMonth);
      params.set("year", selectedYear);

      const res = await serverRequest(
        `${API_BASE}/api/staff/me?${params.toString()}`,
        {
          headers: email ? { "x-user-email": email } : {},
          cache: "no-store",
        },
      );
      const json = await res.json();
      if (res.ok && json?.success) {
        setProfileData(json.profile || null);
        setStats(json.stats || null);
        setTodayAttendance(json.todayAttendance || null);
        setSalarySummary(json.salarySummary || null);
        setRecentLogs(
          Array.isArray(json.recentAttendanceLogs)
            ? json.recentAttendanceLogs
            : [],
        );
        setRecentNotices(
          Array.isArray(json.recentNotices) ? json.recentNotices : [],
        );
        if (json.profile) {
          setFormData(buildFormFromProfile(json.profile, initialUser));
        }
      } else {
        toast.error(json?.message || "ড্যাশবোর্ড তথ্য লোড করা যায়নি।");
      }
    } catch (err) {
      console.error("Staff dashboard fetch error:", err);
      toast.error("সার্ভার থেকে তথ্য লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }, [initialUser, selectedMonth, selectedYear]);

  useEffect(() => {
    if (skipInitialFetchRef.current) {
      skipInitialFetchRef.current = false;
      return;
    }
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Fetch specific month salary & payslip
  const fetchSalaryForMonth = async (monthVal, yearVal) => {
    try {
      setSalaryLoading(true);
      const email = initialUser?.email || profileData?.email || "";
      const params = new URLSearchParams({
        month: monthVal,
        year: yearVal,
      });
      if (email) params.set("email", email);

      const res = await serverRequest(
        `${API_BASE}/api/staff/salary?${params.toString()}`,
        {
          headers: email ? { "x-user-email": email } : {},
          cache: "no-store",
        },
      );
      const json = await res.json();
      if (res.ok && json?.success && json.salary) {
        setSalarySummary(json.salary);
      } else {
        toast.error(json?.message || "বেতনের হিসাব লোড করা যায়নি।");
      }
    } catch (err) {
      console.error("Staff salary fetch error:", err);
      toast.error("বেতনের তথ্য লোড করতে সমস্যা হয়েছে।");
    } finally {
      setSalaryLoading(false);
    }
  };

  // Profile form helpers
  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNestedChange = (parent, field, value) => {
    setFormData((prev) => {
      const updatedNested = { ...prev[parent], [field]: value };
      let updatedAddress = prev.address;

      if (parent === "addressDetails") {
        const parts = [
          updatedNested.village,
          updatedNested.postOffice ? `ডাকঘর: ${updatedNested.postOffice}` : "",
          updatedNested.thana,
          updatedNested.district,
        ]
          .map((s) => (s || "").trim())
          .filter(Boolean);
        if (parts.length > 0) updatedAddress = parts.join(", ");
      }

      if (parent === "salaryDetails" && field !== "totalSalary") {
        const basic = Number(updatedNested.basicSalary) || 0;
        const house = Number(updatedNested.houseRent) || 0;
        const medical = Number(updatedNested.medicalAllowance) || 0;
        const other = Number(updatedNested.otherAllowance) || 0;
        const sum = basic + house + medical + other;
        updatedNested.totalSalary = sum > 0 ? String(sum) : "";
      }

      return {
        ...prev,
        [parent]: updatedNested,
        ...(parent === "addressDetails" ? { address: updatedAddress } : {}),
      };
    });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!formData.fullName.trim()) {
      toast.error("পূর্ণ নাম প্রদান করা আবশ্যক।");
      return;
    }

    try {
      setIsSaving(true);
      const email = initialUser?.email || formData.email;
      const res = await serverRequest(`${API_BASE}/api/staff/profile`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": email || "",
        },
        body: JSON.stringify({ ...formData, email }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "প্রোফাইল সংরক্ষণ ব্যর্থ হয়েছে।");
      }
      toast.success(json.message || "স্টাফ প্রোফাইল সফলভাবে আপডেট করা হয়েছে।");
      await fetchDashboardData();
      setActiveTab("overview");
    } catch (err) {
      toast.error(err.message || "প্রোফাইল সংরক্ষণে সমস্যা হয়েছে।");
    } finally {
      setIsSaving(false);
    }
  };

  const formatDhakaTime = (isoString) => {
    if (!isoString) return "—";
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Dhaka",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).format(new Date(isoString));
    } catch {
      return "—";
    }
  };

  const profile = profileData || {
    fullName: initialUser?.name || "—",
    designation: "স্টাফ",
    department: "সাধারণ প্রশাসন",
    staffId: "—",
    email: initialUser?.email || "",
    phone: "",
    bloodGroup: "",
    joiningDate: "",
    address: "",
    profileImage: initialUser?.image || "",
  };

  const hasCheckedIn = Boolean(todayAttendance?.checkInTime);
  const checkInStatus = todayAttendance?.checkInStatus || null;
  const hasCheckedOut = Boolean(todayAttendance?.checkOutTime);
  const checkOutStatus = todayAttendance?.checkOutStatus || null;

  const activeMonthLabel =
    BANGLA_MONTHS.find((m) => m.value === selectedMonth)?.label || selectedMonth;

  return (
    <div className="dashboard-container space-y-6 sm:space-y-8 font-bornomala pb-16 text-text-body">
      {/* ================= 1. HERO BANNER (WEBSITE BRAND PALETTE) ================= */}
      <div className="bg-brand-gradient text-text-on-primary rounded-3xl p-6 sm:p-8 shadow-md border border-border-soft/40 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-accent/15 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-0 w-56 h-56 bg-white/5 rounded-full blur-2xl pointer-events-none -ml-16 -mb-16" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-xs font-bold text-surface-tint">
              <Sparkles className="w-3.5 h-3.5 text-accent-soft" />
              <span>{siteConfig.name.bn} • স্টাফ পোর্টাল</span>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                আসসালামু আলাইকুম, {profile.fullName}
              </h1>
              <p className="text-surface-tint/90 text-xs sm:text-sm mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-bold text-white">{profile.designation}</span>
                <span>•</span>
                <span className="font-mono bg-white/15 px-2.5 py-0.5 rounded-lg border border-white/20 text-xs font-bold">
                  {profile.staffId || "—"}
                </span>
                {currentDateStr && (
                  <>
                    <span>•</span>
                    <span>{currentDateStr}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Clock & Primary Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
            <div className="bg-primary-dark/60 backdrop-blur-md rounded-2xl px-4 py-3 border border-white/15 text-center sm:text-right">
              <span className="text-[11px] uppercase tracking-wider text-border-soft font-bold block">
                রিয়েল-টাইম সময় (ঢাকা)
              </span>
              <span className="font-mono text-2xl sm:text-3xl font-black text-white tracking-wide">
                {currentTimeStr || "--:--:--"}
              </span>
            </div>

            <div className="flex sm:flex-col gap-2">
              <Link
                href="/dashboard/staff/attendance"
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent-hover text-white font-bold rounded-xl text-xs sm:text-sm shadow-sm transition-all"
              >
                <Clock className="w-4 h-4" />
                <span>হাজিরা দিন</span>
              </Link>
              <button
                type="button"
                onClick={fetchDashboardData}
                disabled={loading}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold border border-white/15 transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>আপডেট</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ================= 2. TAB NAVIGATION ================= */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-surface-card rounded-2xl w-fit border border-border-soft/60 shadow-xs">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === "overview"
              ? "bg-primary text-white shadow-xs"
              : "text-text-muted hover:text-primary hover:bg-surface-tint"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>ড্যাশবোর্ড ও আইডি</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("salary")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === "salary"
              ? "bg-primary text-white shadow-xs"
              : "text-text-muted hover:text-primary hover:bg-surface-tint"
          }`}
        >
          <Wallet className="w-4 h-4" />
          <span>বেতন ও পে-স্লিপ</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === "profile"
              ? "bg-primary text-white shadow-xs"
              : "text-text-muted hover:text-primary hover:bg-surface-tint"
          }`}
        >
          <Edit3 className="w-4 h-4" />
          <span>স্টাফ প্রোফাইল তথ্য</span>
        </button>
      </div>

      {/* ================= 3. TAB 1: LIVE OVERVIEW ================= */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Incomplete Profile Alert */}
          {(!profileData || !profileData.phone || !profileData.staffId) && (
            <div className="bg-surface-tint border border-border-soft rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-primary">
                    আপনার স্টাফ প্রোফাইল তথ্য সম্পূর্ণ করুন
                  </h4>
                  <p className="text-xs text-text-muted mt-0.5">
                    সঠিক বেতন স্লিপ ও ডিজিটাল আইডি কার্ডের জন্য আপনার ফোন নম্বর, স্টাফ আইডি এবং ব্যাংক তথ্য আপডেট করুন।
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className="btn-primary text-xs py-2 px-4 shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>প্রোফাইল আপডেট</span>
              </button>
            </div>
          )}

          {/* 4 LIVE KPI CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1: Today Term 1 & 2 */}
            <div className="bg-surface-card rounded-2xl p-5 border border-border-soft/60 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-muted">আজকের হাজিরা (২ টার্ম)</span>
                <div className="w-9 h-9 rounded-xl bg-surface-tint text-primary flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline justify-between gap-2 pt-1">
                <div>
                  <p className="text-[11px] text-text-muted">১ম টার্ম (সকাল)</p>
                  <p className="text-base font-black text-primary font-mono">
                    {hasCheckedIn ? formatDhakaTime(todayAttendance.checkInTime) : "বাকি"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-text-muted">২য় টার্ম (রাত)</p>
                  <p className="text-base font-black text-primary font-mono">
                    {hasCheckedOut ? formatDhakaTime(todayAttendance.checkOutTime) : "বাকি"}
                  </p>
                </div>
              </div>
              <p className="text-[11px] font-semibold text-text-muted">
                {hasCheckedIn
                  ? checkInStatus === "On Time"
                    ? "সকালের হাজিরা সময়মতো সম্পন্ন"
                    : "সকালের হাজিরা বিলম্বে সম্পন্ন"
                  : "শেষ সময় ভোর ৫:৩০ টা"}
                {hasCheckedOut && checkOutStatus ? ` • প্রস্থান: ${checkOutStatus}` : ""}
              </p>
            </div>

            {/* KPI 2: Monthly Attendance & Working Days */}
            <div className="bg-surface-card rounded-2xl p-5 border border-border-soft/60 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-muted">
                  চলতি মাসের উপস্থিতি
                </span>
                <div className="w-9 h-9 rounded-xl bg-surface-tint text-accent flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
              </div>
              <h4 className="text-2xl font-black text-primary">
                {toBn(stats?.presentDays ?? 0)} / {toBn(stats?.totalWorkingDays ?? 0)} দিন
              </h4>
              <p className="text-xs text-text-muted">
                অন-টাইম হার:{" "}
                <strong className="text-primary">{toBn(stats?.onTimeRate ?? 100)}%</strong>{" "}
                • মোট কর্মঘণ্টা: <strong className="text-primary">{toBn(stats?.totalHoursWorked ?? 0)}</strong>
              </p>
            </div>

            {/* KPI 3: Absent + 3-Late Conversion */}
            <div className="bg-surface-card rounded-2xl p-5 border border-border-soft/60 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-muted">
                  অনুপস্থিতি ও বিলম্ব কর্তন
                </span>
                <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-danger flex items-center justify-center">
                  <TrendingDown className="w-4 h-4" />
                </div>
              </div>
              <h4 className="text-2xl font-black text-danger">
                {toBn(salarySummary?.effectiveAbsentDays ?? 0)} দিন কর্তন
              </h4>
              <p className="text-xs text-text-muted">
                অনুপস্থিত: <strong>{toBn(salarySummary?.absentDays ?? 0)}</strong> • বিলম্ব:{" "}
                <strong>{toBn(salarySummary?.lateDays ?? 0)}</strong> (রূপান্তর:{" "}
                <strong>{toBn(salarySummary?.lateConvertedAbsents ?? 0)}</strong>)
              </p>
            </div>

            {/* KPI 4: Live Net Payable Salary */}
            <div className="bg-brand-gradient text-white rounded-2xl p-5 border border-border-soft/40 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-surface-tint">
                  নিট প্রদেয় বেতন ({activeMonthLabel})
                </span>
                <div className="w-9 h-9 rounded-xl bg-white/15 text-white flex items-center justify-center">
                  <Banknote className="w-4 h-4" />
                </div>
              </div>
              <h4 className="text-2xl font-black font-mono">
                {formatTaka(salarySummary?.netPayableSalary ?? 0)}
              </h4>
              <div className="flex items-center justify-between text-[11px] text-surface-tint/90">
                <span>মূল: {formatTaka(salarySummary?.baseSalary ?? 0)}</span>
                <button
                  type="button"
                  onClick={() => setActiveTab("salary")}
                  className="underline font-bold hover:text-white cursor-pointer"
                >
                  বিস্তারিত দেখুন
                </button>
              </div>
            </div>
          </div>

          {/* MAIN GRID: ID CARD + RECENT LOGS & NOTICES */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left (7 cols): Digital ID Card & Recent Attendance */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-surface-card rounded-3xl p-6 border border-border-soft/60 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-soft/40 pb-4">
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-primary flex items-center gap-2">
                      <CreditCard className="w-5 h-5 text-accent" />
                      <span>অফিসিয়াল স্টাফ আইডি কার্ড</span>
                    </h2>
                    <p className="text-xs text-text-muted mt-0.5">
                      প্রাতিষ্ঠানিক ডেটাবেজ থেকে লাইভ সিঙ্ককৃত পরিচিতিপত্র
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex p-1 bg-surface-subtle rounded-xl text-xs font-bold border border-border-soft/50">
                      <button
                        type="button"
                        onClick={() => setIdCardSide("front")}
                        className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                          idCardSide === "front"
                            ? "bg-primary text-white shadow-xs"
                            : "text-text-muted hover:text-primary"
                        }`}
                      >
                        সামনে
                      </button>
                      <button
                        type="button"
                        onClick={() => setIdCardSide("back")}
                        className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                          idCardSide === "back"
                            ? "bg-primary text-white shadow-xs"
                            : "text-text-muted hover:text-primary"
                        }`}
                      >
                        পেছনে
                      </button>
                    </div>
                    <Link
                      href="/dashboard/staff/id-card"
                      className="p-2 bg-surface-tint hover:bg-accent hover:text-white text-primary rounded-xl border border-border-soft/50 transition-colors"
                      title="পূর্ণাঙ্গ ভিউ ও প্রিন্ট"
                    >
                      <Printer className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                <div className="flex items-center justify-center p-5 bg-surface-subtle rounded-2xl border border-dashed border-border-soft overflow-x-auto">
                  <div className="drop-shadow-md">
                    {idCardSide === "front" ? (
                      <StaffIdFront staff={profile} scale={1} />
                    ) : (
                      <StaffIdBack scale={1} />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-surface-subtle p-3 rounded-xl border border-border-soft/40">
                    <span className="text-[10px] font-bold text-text-muted block">স্টাফ আইডি</span>
                    <span className="text-xs font-mono font-black text-primary block truncate">
                      {profile.staffId || "—"}
                    </span>
                  </div>
                  <div className="bg-surface-subtle p-3 rounded-xl border border-border-soft/40">
                    <span className="text-[10px] font-bold text-text-muted block">রক্তের গ্রুপ</span>
                    <span className="text-xs font-black text-danger block">
                      {profile.bloodGroup || "—"}
                    </span>
                  </div>
                  <div className="bg-surface-subtle p-3 rounded-xl border border-border-soft/40">
                    <span className="text-[10px] font-bold text-text-muted block">যোগদান</span>
                    <span className="text-xs font-bold text-text-body block">
                      {profile.joiningDate || "—"}
                    </span>
                  </div>
                  <div className="bg-surface-subtle p-3 rounded-xl border border-border-soft/40">
                    <span className="text-[10px] font-bold text-text-muted block">মোবাইল</span>
                    <span className="text-xs font-mono font-bold text-text-body block truncate">
                      {profile.phone || "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Live Recent Attendance Logs */}
              <div className="bg-surface-card rounded-3xl p-6 border border-border-soft/60 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-primary flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-accent" />
                    <span>সাম্প্রতিক হাজিরা রেকর্ড ({activeMonthLabel})</span>
                  </h3>
                  <Link
                    href="/dashboard/staff/attendance"
                    className="text-xs font-bold text-accent hover:underline flex items-center gap-1"
                  >
                    <span>সব দেখুন</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {recentLogs.length === 0 ? (
                  <p className="text-xs text-text-muted py-6 text-center bg-surface-subtle rounded-2xl border border-border-soft/40">
                    চলতি মাসে এখনো কোনো হাজিরা রেকর্ড পাওয়া যায়নি।
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-surface-tint text-primary font-bold">
                          <th className="p-2.5 text-left rounded-tl-xl">তারিখ</th>
                          <th className="p-2.5 text-center">১ম টার্ম (প্রবেশ)</th>
                          <th className="p-2.5 text-center">২য় টার্ম (প্রস্থান)</th>
                          <th className="p-2.5 text-right rounded-tr-xl">স্ট্যাটাস</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-soft/30">
                        {recentLogs.slice(0, 6).map((log, idx) => (
                          <tr key={log._id || `${log.date}-${idx}`} className="hover:bg-surface-subtle/70">
                            <td className="p-2.5 font-mono font-bold text-text-body">
                              {toBn(log.date || "—")}
                            </td>
                            <td className="p-2.5 text-center font-mono">
                              {formatDhakaTime(log.checkInTime)}
                            </td>
                            <td className="p-2.5 text-center font-mono">
                              {formatDhakaTime(log.checkOutTime)}
                            </td>
                            <td className="p-2.5 text-right">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                  log.checkInStatus === "Late"
                                    ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                                    : "bg-surface-tint text-primary"
                                }`}
                              >
                                {log.checkInStatus === "Late" ? "বিলম্ব" : "সময়মতো"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Right (5 cols): Quick Actions + Live Notices */}
            <div className="lg:col-span-5 space-y-6">
              {/* Quick Links */}
              <div className="bg-surface-card rounded-3xl p-6 border border-border-soft/60 shadow-xs space-y-3">
                <h3 className="text-base font-black text-primary flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-accent" />
                  <span>প্রয়োজনীয় সার্ভিসসমূহ</span>
                </h3>

                <Link
                  href="/dashboard/staff/attendance"
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-surface-subtle hover:bg-surface-tint border border-border-soft/40 group transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-surface-tint text-primary flex items-center justify-center border border-border-soft/50">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-primary">
                        ডিজিটাল হাজিরা (২ টার্ম)
                      </h4>
                      <p className="text-[11px] text-text-muted">
                        ভোর ৫:৩০ চেক-ইন এবং রাত ১০:০০ চেক-আউট
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-text-muted group-hover:text-primary" />
                </Link>

                <button
                  type="button"
                  onClick={() => setActiveTab("salary")}
                  className="w-full text-left flex items-center justify-between p-3.5 rounded-2xl bg-surface-subtle hover:bg-surface-tint border border-border-soft/40 group transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-surface-tint text-accent flex items-center justify-center border border-border-soft/50">
                      <Wallet className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-primary">
                        মাসিক বেতন ও পে-স্লিপ
                      </h4>
                      <p className="text-[11px] text-text-muted">
                        হাজিরা কর্তন বিশ্লেষণ ও প্রিন্টযোগ্য পে-স্লিপ
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-text-muted group-hover:text-primary" />
                </button>

                <Link
                  href="/dashboard/staff/id-card"
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-surface-subtle hover:bg-surface-tint border border-border-soft/40 group transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-surface-tint text-primary flex items-center justify-center border border-border-soft/50">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-primary">
                        স্টাফ আইডি কার্ড প্রিন্ট
                      </h4>
                      <p className="text-[11px] text-text-muted">
                        অফিসিয়াল ডিজিটাল পরিচিতিপত্র ডাউনলোড
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-text-muted group-hover:text-primary" />
                </Link>

                <Link
                  href="/dashboard/profile-settings"
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-surface-subtle hover:bg-surface-tint border border-border-soft/40 group transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-surface-tint text-primary flex items-center justify-center border border-border-soft/50">
                      <Settings className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-primary">
                        পাসওয়ার্ড ও নিরাপত্তা সেটিংস
                      </h4>
                      <p className="text-[11px] text-text-muted">
                        অ্যাকাউন্ট পাসওয়ার্ড পরিবর্তন ও সুরক্ষা
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-text-muted group-hover:text-primary" />
                </Link>
              </div>

              {/* Live Recent Notices */}
              <div className="bg-surface-card rounded-3xl p-6 border border-border-soft/60 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-primary flex items-center gap-2">
                    <Bell className="w-4 h-4 text-accent" />
                    <span>সাম্প্রতিক প্রাতিষ্ঠানিক নোটিশ</span>
                  </h3>
                  <Link
                    href="/dashboard/staff/notices"
                    className="text-xs font-bold text-accent hover:underline flex items-center gap-1"
                  >
                    <span>সব দেখুন</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>

                {recentNotices.length === 0 ? (
                  <p className="text-xs text-text-muted py-5 text-center bg-surface-subtle rounded-2xl border border-border-soft/40">
                    কোনো সাম্প্রতিক নোটিশ পাওয়া যায়নি।
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {recentNotices.map((notice) => (
                      <div
                        key={notice.id || notice.title}
                        className="p-3.5 rounded-2xl bg-surface-subtle border border-border-soft/40 space-y-1"
                      >
                        <h4 className="text-xs font-bold text-primary line-clamp-1">
                          {notice.title}
                        </h4>
                        {notice.description && (
                          <p className="text-[11px] text-text-muted line-clamp-2">
                            {notice.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 4. TAB 2: LIVE SALARY & PAYSLIP VIEW ================= */}
      {activeTab === "salary" && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="bg-surface-card rounded-2xl p-4 sm:p-5 border border-border-soft/60 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-primary flex items-center gap-2">
                <Wallet className="w-5 h-5 text-accent" />
                <span>মাসিক বেতন ও হাজিরা কর্তন বিবরণী</span>
              </h2>
              <p className="text-xs text-text-muted mt-0.5">
                নিয়ম: প্রতিটি অননুমোদিত অনুপস্থিতি = ১ দিন কর্তন এবং প্রতি ৩ দিন বিলম্ব = ১ দিন অনুপস্থিত।
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedMonth}
                onChange={(e) => {
                  const m = e.target.value;
                  setSelectedMonth(m);
                  fetchSalaryForMonth(m, selectedYear);
                }}
                className="px-3 py-2 text-xs font-bold bg-surface-subtle border border-border-soft rounded-xl text-text-body focus:outline-none focus:ring-2 focus:ring-accent"
              >
                {BANGLA_MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>

              <select
                value={selectedYear}
                onChange={(e) => {
                  const y = e.target.value;
                  setSelectedYear(y);
                  fetchSalaryForMonth(selectedMonth, y);
                }}
                className="px-3 py-2 text-xs font-bold bg-surface-subtle border border-border-soft rounded-xl text-text-body focus:outline-none focus:ring-2 focus:ring-accent"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {toBn(y)}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handlePrintPayslip}
                disabled={salaryLoading || !salarySummary}
                className="btn-navy text-xs py-2 px-4 disabled:opacity-50"
              >
                <Printer className="w-4 h-4" />
                <span>পে-স্লিপ প্রিন্ট (A4)</span>
              </button>
            </div>
          </div>

          {salaryLoading ? (
            <div className="bg-surface-card rounded-3xl p-12 border border-border-soft/60 flex items-center justify-center gap-2 text-sm font-bold text-primary">
              <Loader2 className="w-5 h-5 animate-spin text-accent" />
              <span>বেতনের হিসাব লোড হচ্ছে...</span>
            </div>
          ) : (
            <>
              {/* Full Salary Breakdown Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-surface-card rounded-2xl p-4 border border-border-soft/60 shadow-xs">
                  <span className="text-[11px] font-bold text-text-muted">মূল মাসিক বেতন (Base Salary)</span>
                  <p className="text-xl font-black font-mono text-primary mt-1">
                    {formatTaka(salarySummary?.baseSalary ?? 0)}
                  </p>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    দৈনিক হার: {formatTaka(Math.round(salarySummary?.dailyRate ?? 0))}
                  </p>
                </div>

                <div className="bg-surface-card rounded-2xl p-4 border border-border-soft/60 shadow-xs">
                  <span className="text-[11px] font-bold text-text-muted">কর্মদিবস ও উপস্থিতি</span>
                  <p className="text-xl font-black text-primary mt-1">
                    {toBn(salarySummary?.presentDays ?? 0)} / {toBn(salarySummary?.totalWorkingDays ?? 0)} দিন
                  </p>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    অনুমোদিত ছুটি: {toBn(salarySummary?.approvedLeaveDays ?? 0)} দিন
                  </p>
                </div>

                <div className="bg-surface-card rounded-2xl p-4 border border-rose-200 dark:border-rose-900/60 shadow-xs">
                  <span className="text-[11px] font-bold text-danger">মোট কর্তন (Deduction)</span>
                  <p className="text-xl font-black font-mono text-danger mt-1">
                    - {formatTaka(salarySummary?.totalDeductionAmount ?? 0)}
                  </p>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    অনুপস্থিত {toBn(salarySummary?.absentDays ?? 0)} + বিলম্ব রূপান্তর{" "}
                    {toBn(salarySummary?.lateConvertedAbsents ?? 0)} ={" "}
                    <strong>{toBn(salarySummary?.effectiveAbsentDays ?? 0)} দিন</strong>
                  </p>
                </div>

                <div className="bg-brand-gradient text-white rounded-2xl p-4 border border-border-soft/40 shadow-sm">
                  <span className="text-[11px] font-bold text-surface-tint">নিট প্রদেয় বেতন (Net Payable)</span>
                  <p className="text-xl font-black font-mono mt-1">
                    {formatTaka(salarySummary?.netPayableSalary ?? 0)}
                  </p>
                  <p className="text-[11px] text-surface-tint/90 mt-0.5">
                    মোট বিলম্ব: {toBn(salarySummary?.lateDays ?? 0)} দিন ({activeMonthLabel} {toBn(selectedYear)})
                  </p>
                </div>
              </div>

              {/* Detailed Ledger Table */}
              <div className="bg-surface-card rounded-3xl p-6 border border-border-soft/60 shadow-xs space-y-4">
                <h3 className="text-base font-black text-primary flex items-center gap-2">
                  <FileText className="w-4 h-4 text-accent" />
                  <span>বেতন ও কর্তন বিস্তারিত তালিকা</span>
                </h3>

                <div className="overflow-x-auto">
                  <table className="table-institutional text-xs">
                    <thead>
                      <tr>
                        <th>বিবরণ</th>
                        <th className="text-right">হিসাব / পরিমাণ</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="font-bold">মাসিক নির্ধারিত বেতন (Base Salary)</td>
                        <td className="text-right font-mono font-bold">
                          {formatTaka(salarySummary?.baseSalary ?? 0)}
                        </td>
                      </tr>
                      <tr>
                        <td>মোট কর্মদিবস (Total Working Days)</td>
                        <td className="text-right font-bold">
                          {toBn(salarySummary?.totalWorkingDays ?? 0)} দিন
                        </td>
                      </tr>
                      <tr>
                        <td>মোট উপস্থিত দিন (Present)</td>
                        <td className="text-right font-bold text-success">
                          {toBn(salarySummary?.presentDays ?? 0)} দিন
                        </td>
                      </tr>
                      <tr>
                        <td>অননুমোদিত অনুপস্থিতি (Absent Days)</td>
                        <td className="text-right font-bold text-danger">
                          {toBn(salarySummary?.absentDays ?? 0)} দিন
                        </td>
                      </tr>
                      <tr>
                        <td>মোট বিলম্ব উপস্থিতি (Late Count)</td>
                        <td className="text-right font-bold text-warning">
                          {toBn(salarySummary?.lateDays ?? 0)} দিন
                        </td>
                      </tr>
                      <tr>
                        <td>বিলম্ব থেকে রূপান্তরিত অনুপস্থিতি (৩ বিলম্ব = ১ অনুপস্থিত)</td>
                        <td className="text-right font-bold text-warning">
                          {toBn(salarySummary?.lateConvertedAbsents ?? 0)} দিন
                        </td>
                      </tr>
                      <tr>
                        <td className="font-bold">সর্বমোট কার্যকর অনুপস্থিত দিন (Effective Absent Days)</td>
                        <td className="text-right font-black text-danger">
                          {toBn(salarySummary?.effectiveAbsentDays ?? 0)} দিন
                        </td>
                      </tr>
                      <tr>
                        <td className="font-bold">মোট বেতন কর্তন (Total Deduction)</td>
                        <td className="text-right font-mono font-black text-danger">
                          - {formatTaka(salarySummary?.totalDeductionAmount ?? 0)}
                        </td>
                      </tr>
                      <tr className="bg-surface-tint font-black text-primary">
                        <td className="text-sm">নিট প্রদেয় বেতন (Net Payable Salary)</td>
                        <td className="text-right font-mono text-sm">
                          {formatTaka(salarySummary?.netPayableSalary ?? 0)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Hidden Printable A4 Payslip */}
              <div className="hidden">
                <div ref={payslipPrintRef}>
                  <StaffPayslipPrintLayout staff={profile} salary={salarySummary || {}} />
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ================= 5. TAB 3: PROFILE EDITOR ================= */}
      {activeTab === "profile" && (
        <form onSubmit={handleSaveProfile} className="space-y-6">
          {/* Personal & Identity */}
          <div className="bg-surface-card rounded-3xl p-6 border border-border-soft/60 shadow-xs space-y-5">
            <div className="border-b border-border-soft/40 pb-3 flex items-center justify-between">
              <h3 className="text-base font-black text-primary flex items-center gap-2">
                <User className="w-5 h-5 text-accent" />
                <span>১. ব্যক্তিগত ও পরিচিতি তথ্য</span>
              </h3>
              <span className="badge-accent text-[11px]">ধাপ ১ / ৩</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">
                  পূর্ণ নাম (বাংলায়) <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => handleInputChange("fullName", e.target.value)}
                  className="input-institutional"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-text-body block mb-1">
                  পূর্ণ নাম (ইংরেজিতে)
                </label>
                <input
                  type="text"
                  value={formData.nameEnglish}
                  onChange={(e) => handleInputChange("nameEnglish", e.target.value)}
                  className="input-institutional"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-text-body block mb-1">
                  স্টাফ আইডি নম্বর
                </label>
                <input
                  type="text"
                  value={formData.staffId}
                  onChange={(e) => handleInputChange("staffId", e.target.value)}
                  className="input-institutional font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-text-body block mb-1">পদবি</label>
                <select
                  value={formData.designation}
                  onChange={(e) => handleInputChange("designation", e.target.value)}
                  className="input-institutional"
                >
                  {DESIGNATIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-text-body block mb-1">বিভাগ / শাখা</label>
                <select
                  value={formData.department}
                  onChange={(e) => handleInputChange("department", e.target.value)}
                  className="input-institutional"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-text-body block mb-1">মোবাইল নম্বর</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  className="input-institutional font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-text-body block mb-1">ইমেইল</label>
                <input
                  type="email"
                  disabled={Boolean(initialUser?.email)}
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  className="input-institutional opacity-70 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-text-body block mb-1">রক্তের গ্রুপ</label>
                <select
                  value={formData.bloodGroup}
                  onChange={(e) => handleInputChange("bloodGroup", e.target.value)}
                  className="input-institutional"
                >
                  <option value="">নির্বাচন করুন</option>
                  {BLOOD_GROUPS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-text-body block mb-1">যোগদানের তারিখ (YYYY-MM-DD)</label>
                <input
                  type="text"
                  placeholder="2025-01-01"
                  value={formData.joiningDate}
                  onChange={(e) => handleInputChange("joiningDate", e.target.value)}
                  className="input-institutional font-mono"
                />
              </div>
            </div>
          </div>

          {/* Salary & Employment */}
          <div className="bg-surface-card rounded-3xl p-6 border border-border-soft/60 shadow-xs space-y-5">
            <div className="border-b border-border-soft/40 pb-3 flex items-center justify-between">
              <h3 className="text-base font-black text-primary flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-accent" />
                <span>২. বেতন কাঠামো ও ঠিকানা</span>
              </h3>
              <span className="badge-accent text-[11px]">ধাপ ২ / ৩</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">মূল বেতন (৳)</label>
                <input
                  type="number"
                  value={formData.salaryDetails.basicSalary}
                  onChange={(e) => handleNestedChange("salaryDetails", "basicSalary", e.target.value)}
                  className="input-institutional font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">বাড়িভাড়া ভাতা (৳)</label>
                <input
                  type="number"
                  value={formData.salaryDetails.houseRent}
                  onChange={(e) => handleNestedChange("salaryDetails", "houseRent", e.target.value)}
                  className="input-institutional font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">চিকিৎসা ভাতা (৳)</label>
                <input
                  type="number"
                  value={formData.salaryDetails.medicalAllowance}
                  onChange={(e) => handleNestedChange("salaryDetails", "medicalAllowance", e.target.value)}
                  className="input-institutional font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">মোট মাসিক বেতন (৳)</label>
                <input
                  type="number"
                  value={formData.salaryDetails.totalSalary}
                  onChange={(e) => handleNestedChange("salaryDetails", "totalSalary", e.target.value)}
                  className="input-institutional font-mono font-bold text-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">গ্রাম / মহল্লা</label>
                <input
                  type="text"
                  value={formData.addressDetails.village}
                  onChange={(e) => handleNestedChange("addressDetails", "village", e.target.value)}
                  className="input-institutional"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">ডাকঘর</label>
                <input
                  type="text"
                  value={formData.addressDetails.postOffice}
                  onChange={(e) => handleNestedChange("addressDetails", "postOffice", e.target.value)}
                  className="input-institutional"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">থানা / উপজেলা</label>
                <input
                  type="text"
                  value={formData.addressDetails.thana}
                  onChange={(e) => handleNestedChange("addressDetails", "thana", e.target.value)}
                  className="input-institutional"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">জেলা</label>
                <input
                  type="text"
                  value={formData.addressDetails.district}
                  onChange={(e) => handleNestedChange("addressDetails", "district", e.target.value)}
                  className="input-institutional"
                />
              </div>
            </div>
          </div>

          {/* Bank Details */}
          <div className="bg-surface-card rounded-3xl p-6 border border-border-soft/60 shadow-xs space-y-5">
            <div className="border-b border-border-soft/40 pb-3 flex items-center justify-between">
              <h3 className="text-base font-black text-primary flex items-center gap-2">
                <Building className="w-5 h-5 text-accent" />
                <span>৩. ব্যাংক ও মোবাইল ব্যাংকিং তথ্য</span>
              </h3>
              <span className="badge-accent text-[11px]">ধাপ ৩ / ৩</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">ব্যাংকের নাম</label>
                <input
                  type="text"
                  value={formData.bankAccount.bankName}
                  onChange={(e) => handleNestedChange("bankAccount", "bankName", e.target.value)}
                  className="input-institutional"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">অ্যাকাউন্ট নম্বর</label>
                <input
                  type="text"
                  value={formData.bankAccount.accountNumber}
                  onChange={(e) => handleNestedChange("bankAccount", "accountNumber", e.target.value)}
                  className="input-institutional font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">শাখার নাম</label>
                <input
                  type="text"
                  value={formData.bankAccount.branchName}
                  onChange={(e) => handleNestedChange("bankAccount", "branchName", e.target.value)}
                  className="input-institutional"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">মোবাইল ব্যাংকিং (bKash/Nagad)</label>
                <input
                  type="text"
                  value={formData.bankAccount.mobileBanking}
                  onChange={(e) => handleNestedChange("bankAccount", "mobileBanking", e.target.value)}
                  className="input-institutional"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">মোবাইল ব্যাংকিং নম্বর</label>
                <input
                  type="text"
                  value={formData.bankAccount.mobileBankingNumber}
                  onChange={(e) => handleNestedChange("bankAccount", "mobileBankingNumber", e.target.value)}
                  className="input-institutional font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-text-body block mb-1">প্রোফাইল ছবি URL</label>
                <input
                  type="url"
                  value={formData.profileImage}
                  onChange={(e) => handleInputChange("profileImage", e.target.value)}
                  className="input-institutional"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-border-soft/40">
              <button
                type="button"
                onClick={() => setActiveTab("overview")}
                className="btn-secondary text-xs py-2.5 px-5"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="btn-navy text-xs py-2.5 px-6 disabled:opacity-50"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{isSaving ? "সংরক্ষণ হচ্ছে..." : "তথ্য সংরক্ষণ করুন"}</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
