"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { toast } from "react-toastify";
import siteConfig from "@/config/siteConfig";
import Pagination from "@/components/common/Pagination";
import useUrlPagination from "@/hooks/useUrlPagination";
import BilingualCertificateLayout from "@/components/print/certificates/BilingualCertificateLayout";
import { useReliablePrint } from "@/components/print/VoucherSharedParts";
import {
  getClassOptions,
  getStudentClassDetails as getBaseStudentClassDetails,
  SESSION_YEARS,
  toEnglishDigits,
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
  BadgeCheck,
  Save,
} from "lucide-react";

// Formal Bilingual Certificate Types Definitions (English & Arabic — all 6 IDs preserved)
const CERTIFICATE_TYPES = [
  {
    id: "completion",
    name: "Certificate of Completion — شهادة إتمام الدراسة",
    badge: "Completion",
    badgeAr: "إتمام الدراسة",
    titleEn: "Certificate of Completion",
    titleAr: "شهادة إتمام الدراسة",
    defaultGrade: "",
    defaultScore: "",
    defaultNoteAr:
      "وتحث إدارة المؤسسة، عند منح هذه الشهادة، الطالب على الثبات على التقوى، وتوظيف ما اكتسبه من علم بأمانة وإخلاص، وخدمة الدين والإنسانية بتميّز واقتدار.",
    defaultNoteEn:
      "The Administration, in conferring this certificate, exhorts the student to remain steadfast in piety, apply the knowledge acquired with integrity and serve the faith and humanity with distinction.",
  },
  {
    id: "hifz",
    name: "Certificate of Quran Memorization — شهادة إتمام حفظ القرآن الكريم",
    badge: "Quran Memorization",
    badgeAr: "حفظ القرآن الكريم",
    titleEn: "Certificate of Quran Memorization",
    titleAr: "شهادة إتمام حفظ القرآن الكريم",
    defaultGrade: "",
    defaultScore: "",
    defaultNoteAr:
      "بحمد الله وتوفيقه، أتمّ الطالب حفظ كتاب الله العزيز كاملاً مع الإتقان والتجويد في قسم تحفيظ القرآن الكريم. وتوصيه الإدارة بتعاهد القرآن الكريم والعمل بهديِه وخدمة الأمة.",
    defaultNoteEn:
      "By the grace of Almighty Allah, the student has successfully completed the memorization of the Noble Quran in its entirety with commendable Tajweed. The Administration exhorts the student to uphold the Quran and serve humanity.",
  },
  {
    id: "merit",
    name: "Certificate of Academic Merit — شهادة التفوق والامتياز الأكاديمي",
    badge: "Academic Merit",
    badgeAr: "التفوق الأكاديمي",
    titleEn: "Certificate of Academic Merit",
    titleAr: "شهادة التفوق والامتياز الأكاديمي",
    defaultGrade: "",
    defaultScore: "",
    defaultNoteAr:
      "تقديراً لتفوقه الأكاديمي المتميز واجتهاده المشهود خلال العام الدراسي، تمنحه إدارة المدرسة هذه الشهادة التقديرية، سائلين الله له دوام التوفيق والسداد.",
    defaultNoteEn:
      "In formal recognition of outstanding scholastic achievement, diligence, and academic excellence throughout the session, the Administration proudly confers this Certificate of Academic Merit and extends its best wishes for continued distinction.",
  },
  {
    id: "character",
    name: "Character Certificate — شهادة حسن السيرة والسلوك",
    badge: "Character",
    badgeAr: "حسن السيرة والسلوك",
    titleEn: "Character Certificate",
    titleAr: "شهادة حسن السيرة والسلوك",
    defaultGrade: "",
    defaultScore: "",
    defaultNoteAr:
      "تشهد إدارة المدرسة بأن الطالب حسن السيرة والسلوك، ملتزم بالآداب الإسلامية والأنظمة المدرسية طوال فترة دراسته، ولم يصدر منه ما يخلّ بالنظام أو الآداب العامة.",
    defaultNoteEn:
      "To the best of our institutional record, the student has consistently demonstrated exemplary moral character, faithful adherence to institutional discipline, and upright conduct throughout the period of enrollment.",
  },
  {
    id: "testimonial",
    name: "Certificate of Testimonial — شهادة تقدير وتوصية",
    badge: "Testimonial",
    badgeAr: "تقدير وتوصية",
    titleEn: "Certificate of Testimonial",
    titleAr: "شهادة تقدير وتوصية",
    defaultGrade: "",
    defaultScore: "",
    defaultNoteAr:
      "خلال فترة دراسته في المدرسة، أظهر الطالب تقدماً علمياً مشرفاً، وأخلاقاً رفيعة، والتزاماً وانضباطاً يستحقان التقدير والثناء. نرجو له مستقبلاً زاهراً حافلاً بالنجاح.",
    defaultNoteEn:
      "Throughout the course of study at this institution, the student exhibited admirable academic progress, exemplary etiquette, and sincere dedication. We commend the student without reservation and wish every success in future endeavors.",
  },
  {
    id: "transfer",
    name: "Transfer Certificate — شهادة انتقال",
    badge: "Transfer (TC)",
    badgeAr: "شهادة انتقال",
    titleEn: "Transfer Certificate",
    titleAr: "شهادة انتقال",
    defaultGrade: "",
    defaultScore: "",
    defaultNoteAr:
      "بناءً على طلب ولي الأمر، مُنح الطالب شهادة الانتقال هذه بعد استيفاء جميع الالتزامات والمستحقات المالية والإدارية تجاه المدرسة، وقد كانت سيرته وسلوكه مرضيين طوال مدة دراسته.",
    defaultNoteEn:
      "Issued formally upon the guardian's written application, this Transfer Certificate confirms that all institutional obligations and dues have been fully settled and that the student's conduct remained satisfactory throughout enrollment.",
  },
];

const DIVISION_MAP = {
  preHifz: {
    en: "Pre-Hifz",
    sectionEn: "Pre-Hifz Section",
    ar: "التمهيدي للتحفيظ",
    sectionAr: "التمهيدي للتحفيظ",
  },
  hifz: {
    en: "Hifzul Quran",
    sectionEn: "Hifzul Quran Section",
    ar: "تحفيظ القرآن الكريم",
    sectionAr: "تحفيظ القرآن الكريم",
  },
  academy: {
    en: "Academic",
    sectionEn: "Academic Section",
    ar: "الأكاديمي",
    sectionAr: "الأكاديمي",
  },
  none: {
    en: "",
    sectionEn: "",
    ar: "",
    sectionAr: "",
  },
};

const CLASS_TRANSLATION_RULES = [
  { match: ["প্লে", "play"], en: "Play Group", ar: "الروضة الأولى" },
  { match: ["নার্সারি", "নার্সারী", "nursery"], en: "Nursery", ar: "التمهيدي" },
  { match: ["কেজি", "কে.জি", "kg"], en: "Kindergarten", ar: "رياض الأطفال" },
  { match: ["প্রথম", "১ম", "one"], en: "Grade One", ar: "الأول" },
  { match: ["দ্বিতীয়", "দ্বীতিয়", "২য়", "two"], en: "Grade Two", ar: "الثاني" },
  { match: ["তৃতীয়", "৩য়", "three"], en: "Grade Three", ar: "الثالث" },
  { match: ["চতুর্থ", "৪র্থ", "four"], en: "Grade Four", ar: "الرابع" },
  { match: ["পঞ্চম", "৫ম", "five"], en: "Grade Five", ar: "الخامس" },
  { match: ["ষষ্ঠ", "৬ষ্ঠ", "six"], en: "Grade Six", ar: "السادس" },
  { match: ["সপ্তম", "৭ম", "seven"], en: "Grade Seven", ar: "السابع" },
  { match: ["অষ্টম", "৮ম", "eight"], en: "Grade Eight", ar: "الثامن" },
  { match: ["নবম", "৯ম", "nine"], en: "Grade Nine", ar: "التاسع" },
  { match: ["দশম", "১০ম", "ten"], en: "Grade Ten", ar: "العاشر" },
  { match: ["১১", "একাদশ", "eleven"], en: "Grade Eleven", ar: "الحادي عشر" },
  { match: ["১২", "দ্বাদশ", "twelve"], en: "Grade Twelve", ar: "الثاني عشر" },
  { match: ["কায়দা", "কায়দা", "আমপারা", "qaida", "ampara"], en: "Qaida & Ampara", ar: "القاعدة النورانية وجزء عمّ" },
  { match: ["নাজেরা", "নাযেরা", "nazera"], en: "Nazera Quran", ar: "الناظرة" },
  { match: ["সবক", "sabaq"], en: "Hifz Sabaq", ar: "السبق" },
  { match: ["শুনানি", "shunani"], en: "Hifz Revision", ar: "المراجعة والإتقان" },
];

function translateClassToEnAr(rawClassName, divisionKey) {
  const normalized = String(rawClassName || "").trim().toLowerCase();
  if (normalized && normalized !== "n/a") {
    for (const rule of CLASS_TRANSLATION_RULES) {
      if (rule.match.some((token) => normalized.includes(token))) {
        return { en: rule.en, ar: rule.ar };
      }
    }
    // If already clean Latin/Arabic without Bangla characters, preserve it
    if (!/[\u0980-\u09FF]/.test(rawClassName)) {
      return { en: rawClassName, ar: rawClassName };
    }
  }

  if (divisionKey === "hifz") {
    return { en: "Hifzul Quran Programme", ar: "تحفيظ القرآن الكريم" };
  }
  if (divisionKey === "preHifz") {
    return { en: "Pre-Hifz Foundation", ar: "التمهيدي للتحفيظ" };
  }
  return { en: "", ar: "" };
}

function getLocalizedStudentClassDetails(student) {
  const base = getBaseStudentClassDetails(student, {
    hifzLabel: "Hifzul Quran",
    fallbackLabel: "",
  });
  const divisionEntry = DIVISION_MAP[base.divisionKey] || DIVISION_MAP.none;
  const classEntry = translateClassToEnAr(base.className, base.divisionKey);

  return {
    ...base,
    divisionEn: divisionEntry.en,
    sectionEn: divisionEntry.sectionEn,
    divisionAr: divisionEntry.ar,
    sectionAr: divisionEntry.sectionAr,
    classEn: classEntry.en,
    classAr: classEntry.ar,
    classOrdinalAr: classEntry.ar,
  };
}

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
  const [certificateCode, setCertificateCode] = useState("");
  const [isAlreadyIssued, setIsAlreadyIssued] = useState(false);
  const [issuingCertificate, setIssuingCertificate] = useState(false);
  const [checkingIssued, setCheckingIssued] = useState(false);
  const [grade, setGrade] = useState("");
  const [score, setScore] = useState("");
  const [courseEn, setCourseEn] = useState("");
  const [courseAr, setCourseAr] = useState("");
  const [customRemarksAr, setCustomRemarksAr] = useState("");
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
        setError(result.message || "Failed to load student records.");
      }
    } catch (err) {
      console.error("Error fetching students for certificates:", err);
      setError("Unable to connect to the server. Please try again.");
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

  // Update defaults & look up any already-issued certificate code when student or certType changes
  useEffect(() => {
    if (!selectedStudent) return;

    let cancelled = false;
    const rawYear = selectedStudent.sessionYear?.split(/[-–/]/)[0] || "";
    const year = toEnglishDigits(rawYear);
    const stId = toEnglishDigits(
      selectedStudent.studentId || selectedStudent.roll || "",
    );
    const certCode = certType.toUpperCase().slice(0, 3);
    const clsDetails = getLocalizedStudentClassDetails(selectedStudent);
    const foundType = CERTIFICATE_TYPES.find((c) => c.id === certType);

    const timer = setTimeout(async () => {
      if (cancelled) return;

      setCertificateCode("");
      setIsAlreadyIssued(false);
      setRefNumber(
        stId && year
          ? `${siteConfig.name.initials}/${year}/${certCode}-${stId}`
          : "",
      );
      if (foundType) {
        setGrade(foundType.defaultGrade ?? "");
        setScore(foundType.defaultScore ?? "");
        setCustomRemarksAr(foundType.defaultNoteAr || "");
        setCustomRemarksEn(foundType.defaultNoteEn || "");
      }
      setCourseAr(clsDetails.classOrdinalAr);
      setCourseEn(clsDetails.classEn);

      // Check backend for an already-issued certificate code for this student + session + type
      try {
        setCheckingIssued(true);
        const lookupParams = new URLSearchParams({
          studentId: stId,
          sessionYear: year,
          certType,
        });
        const res = await serverRequest(
          `/api/certificates/lookup?${lookupParams.toString()}`,
          { method: "GET" },
        );
        const json = await res.json();
        if (cancelled) return;

        if (res.ok && json?.success && json?.data?.certificateCode) {
          const saved = json.data;
          setCertificateCode(saved.certificateCode);
          setIsAlreadyIssued(true);
          if (saved.refNumber) setRefNumber(saved.refNumber);
          if (saved.issueDate) setIssueDate(saved.issueDate);
          if (saved.grade !== undefined) setGrade(saved.grade);
          if (saved.score !== undefined) setScore(saved.score);
          if (saved.courseEn) setCourseEn(saved.courseEn);
          if (saved.courseAr) setCourseAr(saved.courseAr);
          if (saved.customRemarksEn) setCustomRemarksEn(saved.customRemarksEn);
          if (saved.customRemarksAr) setCustomRemarksAr(saved.customRemarksAr);
        }
      } catch (err) {
        console.warn("Certificate lookup warning:", err?.message || err);
      } finally {
        if (!cancelled) setCheckingIssued(false);
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [selectedStudent, certType]);

  // Save & Issue Certificate -> atomically generates/reuses {CODE}-{YY}{MM}01{SERIAL} on backend
  const handleSaveAndIssueCertificate = async () => {
    if (!selectedStudent || issuingCertificate) return;

    const rawYear = selectedStudent.sessionYear?.split(/[-–/]/)[0] || "";
    const year = toEnglishDigits(rawYear);
    const stId = toEnglishDigits(
      selectedStudent.studentId || selectedStudent.roll || "",
    );
    const clsDetails = getLocalizedStudentClassDetails(selectedStudent);
    const foundType =
      CERTIFICATE_TYPES.find((c) => c.id === certType) || CERTIFICATE_TYPES[0];

    try {
      setIssuingCertificate(true);
      const response = await serverRequest("/api/certificates/issue", {
        method: "POST",
        body: {
          studentId: stId,
          studentMongoId: selectedStudent._id,
          studentName:
            selectedStudent.studentNameEnglish ||
            selectedStudent.studentNameBangla ||
            "",
          certType,
          certificateType: foundType.titleEn,
          certificateTypeAr: foundType.titleAr,
          refNumber,
          issueDate,
          sessionYear: year,
          className: clsDetails.classEn,
          divisionName: clsDetails.sectionEn,
          courseEn,
          courseAr,
          grade,
          score,
          customRemarksEn,
          customRemarksAr,
        },
      });
      const result = await response.json();

      if (response.ok && result?.success && result?.data?.certificateCode) {
        const issuedCode = result.data.certificateCode;
        setCertificateCode(issuedCode);
        setIsAlreadyIssued(true);
        if (result.alreadyIssued) {
          toast.info(`Already Issued: ${issuedCode} (details updated)`);
        } else {
          toast.success(`Issued: ${issuedCode}`);
        }
      } else {
        toast.error(
          result?.message || "Failed to save & issue certificate. Please try again.",
        );
      }
    } catch (err) {
      console.error("Save & issue certificate error:", err);
      toast.error("Unable to connect to the server while issuing certificate.");
    } finally {
      setIssuingCertificate(false);
    }
  };

  // Reliable react-to-print setup strictly for single-page A4 Landscape (297mm × 210mm)
  const reactToPrintFn = useReliablePrint({
    contentRef: certificateRef,
    documentTitle: [
      "Certificate",
      selectedStudent?.studentNameEnglish || selectedStudent?.studentId || "",
      certType,
    ]
      .filter(Boolean)
      .join("-"),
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

  const currentClassDetails = selectedStudent
    ? getLocalizedStudentClassDetails(selectedStudent)
    : null;
  const currentCertConfig =
    CERTIFICATE_TYPES.find((c) => c.id === certType) || CERTIFICATE_TYPES[0];

  return (
    <div className="p-3 sm:p-5 lg:p-8 bg-slate-50 dark:bg-slate-950 min-h-screen space-y-6">
      {/* 1. Header Banner */}
      <div className="no-print bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-emerald-900/10 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded-full flex items-center gap-1.5 border border-emerald-200 dark:border-emerald-800">
              <Award className="w-3.5 h-3.5 text-emerald-600" />
              Official Certificate Management
            </span>
            <span className="text-xs text-slate-400 font-medium">
              {siteConfig.name.initials} Administration
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Student Certificates &amp; Official Credentials
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Generate, customize, and print bilingual English &amp; Arabic certificates of completion, Quran memorization, merit, character, testimonial, and transfer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {selectedStudent && certificateCode && (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-mono font-bold">
              <BadgeCheck className="w-4 h-4 text-emerald-600" />
              <span>Issued: {certificateCode}</span>
            </span>
          )}

          {selectedStudent && (
            <button
              type="button"
              onClick={handleSaveAndIssueCertificate}
              disabled={issuingCertificate || checkingIssued}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl font-bold text-xs sm:text-sm shadow-md active:scale-95 transition-all cursor-pointer disabled:opacity-60 ${
                isAlreadyIssued
                  ? "bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20"
                  : "bg-primary hover:bg-primary-hover text-white shadow-primary/20"
              }`}
            >
              {issuingCertificate ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : isAlreadyIssued ? (
                <BadgeCheck className="w-4 h-4" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>
                {issuingCertificate
                  ? "Issuing..."
                  : isAlreadyIssued
                    ? "Re-issue / Already Issued"
                    : "Save & Issue Certificate"}
              </span>
            </button>
          )}

          {selectedStudent && (
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Certificate</span>
            </button>
          )}

          <button
            type="button"
            onClick={fetchStudents}
            disabled={loading}
            className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all disabled:opacity-50 cursor-pointer"
            title="Refresh Student List"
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
            Search &amp; Filter Students:
          </h2>
          {(searchTerm ||
            selectedSession !== "all" ||
            selectedDivision !== "all" ||
            selectedClass !== "all" ||
            selectedType !== "all") && (
            <button
              onClick={handleResetFilters}
              className="text-xs text-rose-600 dark:text-rose-400 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {/* Search Input */}
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by student name, ID, father's name, or roll..."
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
              <option value="all">
                All Academic Sessions ({siteConfig.establishedYear.en}–{siteConfig.academicSession.currentEn})
              </option>
              {sessionYears.map((year, idx) => (
                <option key={idx} value={year}>
                  {toEnglishDigits(year)}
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
              <option value="all">All Divisions</option>
              <option value="preHifz">Pre-Hifz Division</option>
              <option value="hifz">Hifzul Quran Division</option>
              <option value="academy">Academic Division</option>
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
                {selectedDivision === "all" ? "Select Division First" : "All Grades / Classes"}
              </option>
              {getClassOptions(selectedDivision, selectedAcademyType).map((cls, idx) => (
                <option key={idx} value={cls}>
                  {translateClassToEnAr(cls, selectedDivision).en}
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
                <option value="all">All Academic Levels</option>
                <option value="প্রাক-প্রাথমিক">Pre-Primary</option>
                <option value="প্রাথমিক">Primary</option>
                <option value="মাধ্যমিক">Secondary</option>
                <option value="উচ্চমাধ্যমিক">Higher Secondary</option>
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
              <option value="all">All Residency Types</option>
              <option value="আবাসিক">Residential</option>
              <option value="অনাবাসিক">Non-Residential</option>
              <option value="ডে-কেয়ার">Day-Care</option>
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
          <span>Students ({totalStudents})</span>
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
          <span>
            Certificate Preview
            {selectedStudent &&
            (selectedStudent.studentNameEnglish || selectedStudent.studentId)
              ? ` (${selectedStudent.studentNameEnglish || selectedStudent.studentId})`
              : ""}
          </span>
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
                  Select Student
                </h3>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                Total: {totalStudents}
              </span>
            </div>

            {/* Loading State */}
            {loading ? (
              <div className="py-20 text-center space-y-3">
                <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Loading student records...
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
                <p>No matching students found.</p>
                <button
                  onClick={handleResetFilters}
                  className="px-3 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              /* Students List */
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[640px] overflow-y-auto">
                {students.map((student) => {
                  const isSelected = selectedStudent?._id === student._id;
                  const details = getLocalizedStudentClassDetails(student);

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
                              alt={student.studentNameEnglish || student.studentId || ""}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            (student.studentNameEnglish || "").charAt(0) || "\u00A0"
                          )}
                        </div>

                        {/* Student Details */}
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 dark:text-white text-xs sm:text-sm truncate">
                            {student.studentNameEnglish || student.studentNameArabic || "\u00A0"}
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono truncate">
                            ID: {toEnglishDigits(student.studentId || "")} • Roll:{" "}
                            {toEnglishDigits(student.roll || "")}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {details.classEn}
                            </span>
                            <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                              {details.divisionEn}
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
                  itemName="Students"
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
                      Bilingual Certificate Customization (English &amp; Arabic)
                    </h3>
                  </div>

                  <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-300 text-[11px] font-bold">
                    A4 Landscape (297mm × 210mm)
                  </span>
                </div>

                {/* Certificate Type Selection Tabs */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Certificate Type:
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
                          <p
                            dir="rtl"
                            lang="ar"
                            className="text-[11px] opacity-80 leading-snug mt-0.5 text-right"
                            style={{
                              fontFamily:
                                '"Amiri", "Noto Naskh Arabic", "Cairo", "Noto Sans Arabic", serif',
                            }}
                          >
                            {type.badgeAr}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Ref No, Issue Date, Grade & GPA/Score */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Registration / Ref. No:
                    </label>
                    <input
                      type="text"
                      value={refNumber}
                      onChange={(e) => setRefNumber(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white"
                      placeholder=""
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Date of Issue:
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
                      Grade (Optional):
                    </label>
                    <input
                      type="text"
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white font-semibold"
                      placeholder=""
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      GPA / Score %:
                    </label>
                    <input
                      type="text"
                      value={score}
                      onChange={(e) => setScore(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white font-semibold"
                      placeholder=""
                    />
                  </div>
                </div>

                {/* Course / Class Level (English & Arabic) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Class / Grade Level (English):
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={courseEn}
                      onChange={(e) => setCourseEn(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white"
                      placeholder=""
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Class / Grade Level (Arabic — العربية):
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      lang="ar"
                      value={courseAr}
                      onChange={(e) => setCourseAr(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white text-right"
                      style={{
                        fontFamily:
                          '"Noto Naskh Arabic", "Amiri", "Cairo", "Noto Sans Arabic", serif',
                      }}
                      placeholder=""
                    />
                  </div>
                </div>

                {/* Custom Bilingual Closing Note (English & Arabic) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Official Closing Statement / Remarks (English):
                    </label>
                    <textarea
                      rows={2}
                      dir="ltr"
                      value={customRemarksEn}
                      onChange={(e) => setCustomRemarksEn(e.target.value)}
                      className="w-full p-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white leading-relaxed resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Official Closing Statement / Remarks (Arabic — العربية):
                    </label>
                    <textarea
                      rows={2}
                      dir="rtl"
                      lang="ar"
                      value={customRemarksAr}
                      onChange={(e) => setCustomRemarksAr(e.target.value)}
                      className="w-full p-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-emerald-600 dark:text-white leading-relaxed resize-none text-right"
                      style={{
                        fontFamily:
                          '"Noto Naskh Arabic", "Amiri", "Cairo", "Noto Sans Arabic", serif',
                      }}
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
                    certificateCode={certificateCode}
                    refNumber={refNumber}
                    issueDate={issueDate}
                    grade={grade}
                    score={score}
                    courseEn={courseEn}
                    courseAr={courseAr}
                    customRemarksAr={customRemarksAr}
                    customRemarksEn={customRemarksEn}
                    programModeAr="شهادة رسمية"
                    programModeEn="Official Certificate"
                  />
                </div>
              </div>
            </>
          ) : (
            /* Empty Selection State */
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-900/10 dark:border-slate-800 p-12 text-center space-y-4">
              <Award className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto animate-pulse" />
              <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300">
                No Student Selected
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                Select a student from the list on the left to automatically generate and preview an official bilingual English &amp; Arabic certificate ready for A4 landscape printing.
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
          <p className="text-sm font-semibold text-slate-600">
            Loading Certificate Management Portal...
          </p>
        </div>
      }
    >
      <CertificatesContent />
    </Suspense>
  );
}
