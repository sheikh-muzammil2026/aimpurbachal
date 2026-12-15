"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect, useCallback, useMemo, useRef, Suspense } from "react";
import siteConfig from "@/config/siteConfig";
import Pagination from "@/components/dashboard/Pagination";
import useUrlPagination from "@/hooks/useUrlPagination";
import BilingualCertificateLayout from "@/components/dashboard/certificates/BilingualCertificateLayout";
import { useReliablePrint } from "@/components/dashboard/finance/VoucherSharedParts";
import {
  getClassOptions,
  getStudentClassDetails as getBaseStudentClassDetails,
  SESSION_YEARS,
} from "@/lib/studentUtils";
import {
  Award,
  Search,
  Printer,
  User,
  GraduationCap,
  Sparkles,
  RefreshCw,
  Sliders,
  ChevronRight,
  BookOpen,
  RotateCcw,
  Check,
  AlertCircle,
} from "lucide-react";

// Bilingual Certificate Types Definitions (Preserving all 5 existing IDs + Completion)
const CERTIFICATE_TYPES = [
  {
    id: "completion",
    name: "সমাপনী সনদপত্র (Certificate of Completion)",
    badge: "সমাপনী সনদ",
    titleEn: "Certificate of Completion",
    titleBn: "সনদপত্র / কৃতিত্বের সনদ",
    defaultGrade: "A+",
    defaultScore: "GPA 5.00",
    defaultNoteBn:
      "প্রশাসন তাহাকে এই সনদপত্র প্রদানের পাশাপাশি আল্লাহভীতি অর্জন, অর্জিত জ্ঞানের ওপর আমল এবং দ্বীন ও সমাজের কল্যাণে নিবেদিত থাকার উপদেশ প্রদান করিতেছে।",
    defaultNoteEn:
      "The Administration, in addition to awarding this certificate, advises the student to remain steadfast in faith, apply acquired knowledge with integrity, and serve humanity.",
  },
  {
    id: "hifz",
    name: "হিফজুল কুরআন সনদ (Hifz Completion)",
    badge: "হিফজ সমাপন",
    titleEn: "Certificate of Memorization",
    titleBn: "হিফজুল কুরআন সমাপনী সনদ",
    defaultGrade: "Mumtaz",
    defaultScore: "98%",
    defaultNoteBn:
      "আল্লাহ তাআলার অশেষ মেহেরবানিতে অত্র মাদরাসার হিফজুল কুরআন বিভাগ হইতে পবিত্র কালামুল্লাহিল কারীম সম্পূর্ণ হিফজ সম্পন্ন করিয়াছে। প্রশাসন তাহাকে কুরআনের ওপর আমল ও দ্বীনের খেদমতে নিবেদিত থাকার উপদেশ প্রদান করিতেছে।",
    defaultNoteEn:
      "By the grace of Almighty Allah, the student has completed the memorization of the Noble Quran with commendable Tajweed. The Administration advises the student to uphold the Quran and serve humanity.",
  },
  {
    id: "merit",
    name: "মেধা ও কৃতিত্ব সনদ (Academic Merit)",
    badge: "কৃতিত্ব সনদ",
    titleEn: "Certificate of Academic Merit",
    titleBn: "মেধা ও কৃতিত্বের সনদপত্র",
    defaultGrade: "A+",
    defaultScore: "GPA 5.00",
    defaultNoteBn:
      "বার্ষিক মেধা মূল্যায়ন ও একাডেমিক কার্যক্রমে অনন্য মেধার স্বাক্ষর রাখায় শিক্ষার্থীকে এই সম্মানসূচক কৃতিত্ব সনদ প্রদান করা হইল এবং উত্তরোত্তর সাফল্য কামনা করা হইল।",
    defaultNoteEn:
      "In recognition of outstanding academic excellence and dedication throughout the academic session, the Administration awards this Certificate of Merit and wishes continued success.",
  },
  {
    id: "character",
    name: "চারিত্রিক সনদপত্র (Character Certificate)",
    badge: "চারিত্রিক সনদ",
    titleEn: "Character Certificate",
    titleBn: "চারিত্রিক সনদপত্র",
    defaultGrade: "",
    defaultScore: "",
    defaultNoteBn:
      "আমাদের জানামতে শিক্ষার্থী সৎ, বিনয়ী, চরিত্রবান ও নিয়মিত। অত্র প্রতিষ্ঠানে অধ্যয়নকালে সে মাদরাসার সকল নিয়মকানুন নিষ্ঠার সাথে পালন করিয়াছে এবং কোনো শৃঙ্খলাবিরোধী কাজে জড়িত ছিল না।",
    defaultNoteEn:
      "To the best of our knowledge, the student bears a commendable moral character, observed institutional discipline faithfully, and was never involved in any act against the rules of the institution.",
  },
  {
    id: "testimonial",
    name: "প্রশংসাপত্র (Testimonial / Appreciation)",
    badge: "প্রশংসাপত্র",
    titleEn: "Certificate of Testimonial",
    titleBn: "প্রশংসাপত্র",
    defaultGrade: "",
    defaultScore: "",
    defaultNoteBn:
      "অত্র প্রতিষ্ঠানে অধ্যয়নকালে তাহার পাঠোন্নতি, স্বভাব-চরিত্র, শৃঙ্খলাবোধ এবং শিষ্টাচার অত্যন্ত প্রশংসনীয় ও সন্তোষজনক ছিল। আমরা তাহার উজ্জ্বল ভবিষ্যৎ কামনা করি।",
    defaultNoteEn:
      "During the period of study, the student demonstrated admirable academic progress, exemplary conduct, and sincere respect for teachers and peers. We wish the student every success in life.",
  },
  {
    id: "transfer",
    name: "ছাড়পত্র / টিসি (Transfer Certificate)",
    badge: "ছাড়পত্র (TC)",
    titleEn: "Transfer Certificate",
    titleBn: "ছাড়পত্র / টিসি",
    defaultGrade: "",
    defaultScore: "",
    defaultNoteBn:
      "অভিভাবকের আবেদনের প্রেক্ষিতে শিক্ষার্থীকে অত্র মাদরাসা হইতে ছাড়পত্র প্রদান করা হইল। প্রতিষ্ঠান বরাবর তাহার সকল পাওনাদি পরিশোধিত রহিয়াছে এবং তাহার আচরণ সন্তোষজনক ছিল।",
    defaultNoteEn:
      "Upon the guardian's request, this Transfer Certificate is hereby issued. All institutional dues have been duly cleared and the student's conduct during tenure remained satisfactory.",
  },
];

function CertificatesContent() {
  const { currentPage, currentLimit, updatePaginationParams, resetPageToFirst } =
    useUrlPagination();

  // Student fetching states
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination states
  const [totalPages, setTotalPages] = useState(1);
  const [totalStudents, setTotalStudents] = useState(0);

  // Filters (Category filter EXCLUDED as per instructions)
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSession, setSelectedSession] = useState("all");
  const [selectedDivision, setSelectedDivision] = useState("all"); // preHifz, hifz, academy
  const [selectedAcademyType, setSelectedAcademyType] = useState("all");
  const [selectedClass, setSelectedClass] = useState("all");
  const [selectedType, setSelectedType] = useState("all");

  // Certificate Customization State
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [certType, setCertType] = useState("completion");
  const [issueDate, setIssueDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [refNumber, setRefNumber] = useState("");
  const [grade, setGrade] = useState("A+");
  const [score, setScore] = useState("GPA 5.00");
  const [courseEn, setCourseEn] = useState("");
  const [courseBn, setCourseBn] = useState("");
  const [customRemarksBn, setCustomRemarksBn] = useState("");
  const [customRemarksEn, setCustomRemarksEn] = useState("");
  const [mobileActiveTab, setMobileActiveTab] = useState("list"); // 'list' | 'preview'

  const certificateRef = useRef(null);

  // Fetch Students API
  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        status: "Approved",
        activity: "active",
        page: String(currentPage),
        limit: String(currentLimit),
      });

      if (searchTerm) params.append("search", searchTerm);
      if (selectedSession !== "all") params.append("sessionYear", selectedSession);
      if (selectedDivision !== "all") params.append("division", selectedDivision);
      if (selectedAcademyType !== "all") params.append("academyType", selectedAcademyType);
      if (selectedClass !== "all") params.append("class", selectedClass);
      if (selectedType !== "all") params.append("type", selectedType);

      const response = await serverRequest(
        `${process.env.NEXT_PUBLIC_SERVER_API}/api/students?${params.toString()}`
      );
      const result = await response.json();

      if (result.success || result.data) {
        const studentList = result.data || [];
        setStudents(studentList);
        setTotalPages(result.totalPages || 1);
        setTotalStudents(result.total !== undefined ? result.total : result.totalCount || 0);

        // Auto select first student if none selected or keep selected if exists in list
        if (studentList.length > 0) {
          setSelectedStudent((prev) => {
            if (!prev) return studentList[0];
            const found = studentList.find((s) => s._id === prev._id);
            return found || studentList[0];
          });
        } else {
          setSelectedStudent(null);
        }
      } else {
        setError(result.message || "শিক্ষার্থীদের তথ্য লোড করা যায়নি।");
      }
    } catch (err) {
      console.error("Error fetching students for certificates:", err);
      setError("সার্ভারের সাথে সংযোগ স্থাপন করা সম্ভব হয়নি।");
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    currentLimit,
    searchTerm,
    selectedSession,
    selectedDivision,
    selectedAcademyType,
    selectedClass,
    selectedType,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStudents();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  // Update default reference number, course, grade & bilingual notes when student or certType changes
  useEffect(() => {
    if (selectedStudent) {
      const year =
        selectedStudent.sessionYear?.split(/[-–/]/)[0] ||
        new Date().getFullYear();
      const stId = selectedStudent.studentId || selectedStudent.roll || "001";
      const certCode = certType.toUpperCase().slice(0, 3);
      const clsDetails = getBaseStudentClassDetails(selectedStudent, {
        hifzLabel: "হিফজুল কুরআন",
        fallbackLabel: "সাধারণ",
      });
      const timer = setTimeout(() => {
        setRefNumber(`${siteConfig.name.short}/${year}/${certCode}-${stId}`);
        const foundType = CERTIFICATE_TYPES.find((c) => c.id === certType);
        if (foundType) {
          setGrade(foundType.defaultGrade ?? "");
          setScore(foundType.defaultScore ?? "");
          setCustomRemarksBn(foundType.defaultNoteBn || "");
          setCustomRemarksEn(foundType.defaultNoteEn || "");
        }
        setCourseBn(
          `${clsDetails.divisionName} বিভাগের ${clsDetails.className} শ্রেণি`,
        );
        setCourseEn(
          `${clsDetails.className} (${clsDetails.divisionName} Division)`,
        );
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [selectedStudent, certType]);

  // Helper to extract student's active class & division
  const getStudentClassDetails = (student) =>
    getBaseStudentClassDetails(student, {
      hifzLabel: "হিফজুল কুরআন",
      fallbackLabel: "সাধারণ",
    });

  // Reliable react-to-print setup strictly for single-page A4 Landscape (297mm × 210mm) with Bornomala font
  const reactToPrintFn = useReliablePrint({
    contentRef: certificateRef,
    documentTitle: `Certificate-${selectedStudent?.studentNameEnglish || selectedStudent?.studentNameBangla || "Student"}-${certType}`,
    size: "A4 landscape",
    margin: "0mm",
    extraCss: `
      html, body {
        width: 297mm !important;
        height: 210mm !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #FDF9F0 !important;
        overflow: hidden !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .bilingual-certificate-a4-landscape {
        width: 297mm !important;
        max-width: 297mm !important;
        height: 210mm !important;
        max-height: 210mm !important;
        margin: 0 !important;
        box-shadow: none !important;
        overflow: hidden !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
    `,
  });

  // Trigger print via react-to-print
  const handlePrint = () => {
    if (!certificateRef.current) return;
    reactToPrintFn();
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSearchTerm("");
    setSelectedSession("all");
    setSelectedDivision("all");
    setSelectedAcademyType("all");
    setSelectedClass("all");
    setSelectedType("all");
    resetPageToFirst();
  };

  const sessionYears = SESSION_YEARS;

  const currentClassDetails = selectedStudent ? getStudentClassDetails(selectedStudent) : null;
  const currentCertConfig = CERTIFICATE_TYPES.find((c) => c.id === certType) || CERTIFICATE_TYPES[0];

  return (
    <div className="p-3 sm:p-5 lg:p-8 bg-slate-50 dark:bg-slate-950 min-h-screen space-y-6">

      {/* 1. Header Banner */}
      <div className="no-print bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-emerald-900/10 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded-full flex items-center gap-1.5 border border-emerald-200 dark:border-emerald-800">
              <Award className="w-3.5 h-3.5 text-emerald-600" />
              সনদপত্র ও প্রত্যয়ন ব্যবস্থাপনা
            </span>
            <span className="text-xs text-slate-400 font-medium">AIM Management</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            শিক্ষার্থী সনদপত্র ও প্রশংসাপত্র জেনারেটর
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            চারিত্রিক সনদপত্র, প্রশংসাপত্র, প্রত্যয়নপত্র ও ছাড়পত্র (TC) নির্বাচন, কাস্টমাইজ ও প্রিন্ট করুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {selectedStudent && (
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/20 active:scale-95 transition-all"
            >
              <Printer className="w-4 h-4" />
              <span>সনদপত্র প্রিন্ট করুন</span>
            </button>
          )}

          <button
            onClick={fetchStudents}
            disabled={loading}
            className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all disabled:opacity-50"
            title="রিফ্রেশ করুন"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* 2. Advanced Search & Filtering (Category filter EXCLUDED) */}
      <div className="no-print bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border border-emerald-900/10 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <Sliders className="w-3.5 h-3.5 text-emerald-600" />
            শিক্ষার্থী খুঁজুন এবং ফিল্টার করুন:
          </h2>
          {(searchTerm ||
            selectedSession !== "all" ||
            selectedDivision !== "all" ||
            selectedClass !== "all" ||
            selectedType !== "all") && (
            <button
              onClick={handleResetFilters}
              className="text-xs text-rose-600 dark:text-rose-400 font-semibold hover:underline flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              ফিল্টার রিসেট
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {/* Search Input */}
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="শিক্ষার্থীর নাম, আইডি, পিতার নাম বা রোল..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                resetPageToFirst();
              }}
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white"
            />
          </div>

          {/* Academic Session */}
          <div>
            <select
              value={selectedSession}
              onChange={(e) => {
                setSelectedSession(e.target.value);
                resetPageToFirst();
              }}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="all">সকল শিক্ষাবর্ষ (২০১৮ - ২০২৬)</option>
              {sessionYears.map((year, idx) => (
                <option key={idx} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          {/* Division Filter */}
          <div>
            <select
              value={selectedDivision}
              onChange={(e) => {
                setSelectedDivision(e.target.value);
                setSelectedClass("all");
                setSelectedAcademyType("all");
                resetPageToFirst();
              }}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="all">সকল বিভাগ</option>
              <option value="preHifz">প্রি-হিফজ</option>
              <option value="hifz">হিফজুল কুরআন</option>
              <option value="academy">একাডেমিক বিভাগ</option>
            </select>
          </div>

          {/* Class Filter */}
          <div>
            <select
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                resetPageToFirst();
              }}
              disabled={selectedDivision === "all"}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 font-medium text-slate-700 dark:text-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="all">
                {selectedDivision === "all" ? "প্রথমে বিভাগ নির্বাচন করুন" : "সকল শ্রেণি"}
              </option>
              {getClassOptions(selectedDivision, selectedAcademyType).map((cls, idx) => (
                <option key={idx} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Secondary Row for Type & Academy Level if active */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          {selectedDivision === "academy" && (
            <div>
              <select
                value={selectedAcademyType}
                onChange={(e) => {
                  setSelectedAcademyType(e.target.value);
                  setSelectedClass("all");
                  resetPageToFirst();
                }}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 font-medium text-slate-700 dark:text-slate-200"
              >
                <option value="all">সকল একাডেমি লেভেল</option>
                <option value="প্রাক-প্রাথমিক">প্রাক-প্রাথমিক</option>
                <option value="প্রাথমিক">প্রাথমিক</option>
                <option value="মাধ্যমিক">মাধ্যমিক</option>
                <option value="উচ্চমাধ্যমিক">উচ্চমাধ্যমিক</option>
              </select>
            </div>
          )}

          <div>
            <select
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value);
                resetPageToFirst();
              }}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="all">সকল আবাসন ধরন (আবাসিক/অনাবাসিক)</option>
              <option value="আবাসিক">আবাসিক</option>
              <option value="অনাবাসিক">অনাবাসিক</option>
              <option value="ডে-কেয়ার">ডে-কেয়ার</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. Mobile View Switcher (List vs Preview) */}
      <div className="no-print lg:hidden flex items-center bg-slate-200 dark:bg-slate-800 p-1 rounded-2xl">
        <button
          onClick={() => setMobileActiveTab("list")}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
            mobileActiveTab === "list"
              ? "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>শিক্ষার্থী তালিকা ({totalStudents})</span>
        </button>

        <button
          onClick={() => setMobileActiveTab("preview")}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
            mobileActiveTab === "preview"
              ? "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>সনদ প্রিভিউ {selectedStudent ? `(${selectedStudent.studentNameBangla || selectedStudent.studentNameEnglish || "১"})` : ""}</span>
        </button>
      </div>

      {/* 4. Dual Workspace Layout: Student Selector + Live Certificate Customizer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Student Selection Table & Cards (lg:col-span-5) */}
        <div
          className={`no-print lg:col-span-5 space-y-4 ${
            mobileActiveTab !== "list" ? "hidden lg:block" : ""
          }`}
        >
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-900/10 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-800 dark:text-white text-sm sm:text-base">
                  শিক্ষার্থী নির্বাচন করুন
                </h3>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                মোট {totalStudents} জন
              </span>
            </div>

            {/* Loading State */}
            {loading ? (
              <div className="py-20 text-center space-y-3">
                <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  শিক্ষার্থীদের তালিকা লোড হচ্ছে...
                </p>
              </div>
            ) : error ? (
              <div className="py-16 text-center text-rose-500 text-xs sm:text-sm px-4">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 text-rose-400" />
                {error}
              </div>
            ) : students.length === 0 ? (
              /* Empty State */
              <div className="py-16 text-center text-slate-400 text-xs sm:text-sm px-4 space-y-3">
                <BookOpen className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600" />
                <p>কোনো শিক্ষার্থীর তথ্য পাওয়া যায়নি।</p>
                <button
                  onClick={handleResetFilters}
                  className="px-3 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl"
                >
                  ফিল্টার রিসেট করুন
                </button>
              </div>
            ) : (
              /* Students List */
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[640px] overflow-y-auto">
                {students.map((student) => {
                  const isSelected = selectedStudent?._id === student._id;
                  const details = getStudentClassDetails(student);

                  return (
                    <div
                      key={student._id}
                      onClick={() => {
                        setSelectedStudent(student);
                        setMobileActiveTab("preview");
                      }}
                      className={`p-3.5 sm:p-4 transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-l-4 border-emerald-600"
                          : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Student Avatar / Photo */}
                        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-bold flex items-center justify-center text-sm shrink-0 border border-emerald-200 dark:border-emerald-800 overflow-hidden">
                          {student.studentImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={student.studentImage}
                              alt={student.studentNameBangla || student.studentNameEnglish}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            (student.studentNameBangla || student.studentNameEnglish || "AIM").charAt(0)
                          )}
                        </div>

                        {/* Student Details */}
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 dark:text-white text-xs sm:text-sm truncate">
                            {student.studentNameBangla || student.studentNameEnglish || "নাম পাওয়া যায়নি"}
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono truncate">
                            আইডি: {student.studentId || "N/A"} • রোল: {student.roll || "N/A"}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {details.className}
                            </span>
                            <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                              {details.divisionName}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isSelected ? (
                          <span className="p-1.5 rounded-full bg-emerald-600 text-white shadow-xs">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination Controls */}
            {!loading && students.length > 0 && (
              <div className="p-2 border-t border-slate-100 dark:border-slate-800">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={totalStudents}
                  limit={currentLimit}
                  limitOptions={[10, 20, 50]}
                  onPageChange={(newPage) => updatePaginationParams(newPage, currentLimit)}
                  onLimitChange={(newLimit) => updatePaginationParams(1, newLimit)}
                  itemName="শিক্ষার্থী"
                />
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Certificate Customizer & Elegant Certificate Preview (lg:col-span-7) */}
        <div
          className={`lg:col-span-7 space-y-5 ${
            mobileActiveTab !== "preview" ? "hidden lg:block" : ""
          }`}
        >
          {selectedStudent ? (
            <>
              {/* Certificate Control Toolbar */}
              <div className="no-print bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border border-emerald-900/10 dark:border-slate-800 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <h3 className="font-bold text-slate-800 dark:text-white text-xs sm:text-sm">
                      দ্বিভাষিক সনদ কাস্টমাইজেশন (ইংরেজি ও বাংলা)
                    </h3>
                  </div>

                  <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-300 text-[11px] font-bold">
                    A4 Landscape (297mm × 210mm)
                  </span>
                </div>

                {/* Certificate Type Selection Tabs */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    সনদপত্রের ধরন নির্বাচন করুন:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {CERTIFICATE_TYPES.map((type) => {
                      const isActive = certType === type.id;
                      return (
                        <button
                          key={type.id}
                          onClick={() => setCertType(type.id)}
                          className={`p-2.5 rounded-2xl text-left transition-all border cursor-pointer ${
                            isActive
                              ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 text-emerald-800 dark:text-emerald-300 font-bold shadow-xs"
                              : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-medium hover:border-slate-300"
                          }`}
                        >
                          <p className="text-xs leading-snug">{type.badge}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Ref No, Issue Date, Grade & GPA/Score */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      নিবন্ধন নং (Reg. No):
                    </label>
                    <input
                      type="text"
                      value={refNumber}
                      onChange={(e) => setRefNumber(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white"
                      placeholder="AIM/2026/COM-001"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      ইস্যুর তারিখ (Date):
                    </label>
                    <input
                      type="date"
                      value={issueDate}
                      onChange={(e) => setIssueDate(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      গ্রেড (Grade — ঐচ্ছিক):
                    </label>
                    <input
                      type="text"
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white font-semibold"
                      placeholder="A+ / Mumtaz"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      জিপিএ / নম্বর % (GPA / %):
                    </label>
                    <input
                      type="text"
                      value={score}
                      onChange={(e) => setScore(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white font-semibold"
                      placeholder="GPA 5.00 / 95%"
                    />
                  </div>
                </div>

                {/* Course / Class Level (Bilingual) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      কোর্স / শ্রেণি ও বিষয় (English):
                    </label>
                    <input
                      type="text"
                      value={courseEn}
                      onChange={(e) => setCourseEn(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white"
                      placeholder="Class Five (Academic Division)"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      কোর্স / শ্রেণি ও বিষয় (বাংলা):
                    </label>
                    <input
                      type="text"
                      value={courseBn}
                      onChange={(e) => setCourseBn(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white"
                      placeholder="একাডেমিক বিভাগের পঞ্চম শ্রেণি"
                    />
                  </div>
                </div>

                {/* Custom Bilingual Closing Note */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      বিশেষ উপদেশ / মন্তব্য (English):
                    </label>
                    <textarea
                      rows={2}
                      value={customRemarksEn}
                      onChange={(e) => setCustomRemarksEn(e.target.value)}
                      className="w-full p-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white leading-relaxed resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      বিশেষ উপদেশ / মন্তব্য (বাংলা):
                    </label>
                    <textarea
                      rows={2}
                      value={customRemarksBn}
                      onChange={(e) => setCustomRemarksBn(e.target.value)}
                      className="w-full p-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white leading-relaxed resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* ---------------- ORNATE BILINGUAL A4 LANDSCAPE CERTIFICATE (PREVIEW & PRINT) ---------------- */}
              <div className="overflow-x-auto pb-4 rounded-2xl bg-slate-200/70 dark:bg-slate-900/60 p-3 border border-slate-300/60 dark:border-slate-800">
                <div ref={certificateRef} className="inline-block shadow-2xl">
                  <BilingualCertificateLayout
                    student={selectedStudent}
                    classDetails={currentClassDetails || {}}
                    certConfig={currentCertConfig}
                    refNumber={refNumber}
                    issueDate={issueDate}
                    grade={grade}
                    score={score}
                    courseEn={courseEn}
                    courseBn={courseBn}
                    customRemarksBn={customRemarksBn}
                    customRemarksEn={customRemarksEn}
                  />
                </div>
              </div>
            </>
          ) : (
            /* Empty Selection State */
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-900/10 dark:border-slate-800 p-12 text-center space-y-4">
              <Award className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto animate-pulse" />
              <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300">
                কোনো শিক্ষার্থী নির্বাচন করা হয়নি
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                বাম পাশের তালিকা থেকে যেকোনো একজন শিক্ষার্থীকে ক্লিক করে নির্বাচন করুন। তৎক্ষণাৎ তার জন্য
                স্বয়ংক্রিয়ভাবে চারিত্রিক সনদপত্র, প্রশংসাপত্র বা ছাড়পত্র তৈরি হবে।
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function StudentCertificatesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center space-y-3">
          <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-600">সনদপত্র পোর্টাল লোড হচ্ছে...</p>
        </div>
      }
    >
      <CertificatesContent />
    </Suspense>
  );
}
