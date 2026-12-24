"use client";

import { serverRequest } from "@/lib/serverActionClient";
import { Check, Copy, Search, Share2 } from "lucide-react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "react-toastify";
import { useReactToPrint } from "react-to-print";
import { authClient } from "@/lib/auth-client";
import { formatSubjectName } from "@/lib/subjectFormatter";
import {
  isExcludedSubjectForClass,
  sortSubjectsByClassOrder,
} from "@/lib/subjectConfig";
import {
  MODEL_TEST_FULL_MARKS,
  calculateModelTestEarnedMark,
  calculateSubjectGrade,
  calculateSummary,
  deduplicateSubjects,
  formatCleanDecimal,
  formatExamDisplayLabel,
  formatOrdinalRank,
  getCTMarkState,
  getFinalSubjectGradeForAnnual,
  getGradeFromPoint,
  getGradeRemark,
  getMarkForExamType,
  getModelTestMarkState,
  getNormalizedMarkForGrade,
  getOverallGradeFromGPA,
  getSemesterMarkState,
  getSubjectTotalFullMarks,
  getTermDataForKey,
  getTermFullMark,
  isAbsentToken,
  isAnnualExamType,
  isModelTestOnlyRecord,
  isSpokenEnglishSubject,
  isSubjectAbsent,
  localizeClassName,
  localizeExamName,
  localizeGradeRemark,
  localizeStatusCode,
  parseExamData,
  shouldExcludeSpokenEnglishForTerm,
} from "@/lib/resultCalculations";
import {
  toBengaliDigits,
  toEnglishDigits,
  toLocalizedDigits,
} from "@/lib/studentUtils";
import { useLanguage } from "@/context/LanguageContext";
import PrintInstitutionalHeader from "@/components/print/PrintInstitutionalHeader";
import PrintSignatures from "@/components/print/PrintSignatures";
import PrintSocialFooter from "@/components/print/PrintSocialFooter";
import siteConfig from "@/config/siteConfig";
import { getAcademicYearOptions } from "@/lib/academicYear";

const RESULT_SHEET_PAGE_STYLE = `
  @page {
    size: A4 portrait;
    margin: 0mm !important;
  }

  @media print {
    html,
    body {
      width: 210mm !important;
      height: auto !important;
      margin: 0 !important;
      padding: 0 !important;
      background: var(--color-surface-card) !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    .print-area-container {
      display: block !important;
      width: 210mm !important;
      margin: 0 !important;
      padding: 0 !important;
      gap: 0 !important;
    }

    .page-break {
      width: 210mm !important;
      max-width: 210mm !important;
      min-height: 297mm !important;
      height: 297mm !important;
      max-height: 297mm !important;
      margin: 0 auto !important;
      padding: 6mm 7mm !important;
      box-sizing: border-box !important;
      page-break-after: always !important;
      break-after: page !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
      overflow: hidden !important;
      box-shadow: none !important;
    }

    .page-break:last-child {
      page-break-after: auto !important;
      break-after: auto !important;
    }
  }
`;

export {
  getGradeRemark,
  calculateSubjectGrade,
  getGradeFromPoint,
  getOverallGradeFromGPA,
  parseExamData,
  isAnnualExamType,
  formatExamDisplayLabel,
  getTermFullMark,
  getSubjectTotalFullMarks,
  getMarkForExamType,
  getFinalSubjectGradeForAnnual,
  getNormalizedMarkForGrade,
  isSubjectAbsent,
  deduplicateSubjects,
  calculateSummary,
};

// --- ক্লাস টেস্ট (সিটি / CT) মার্কস বিশ্লেষণ হেলপার ---
// সিটি শিটে সেমিস্টার পরীক্ষায় অনুপস্থিত থাকলেও শিক্ষার্থীর সিটি নম্বর স্বাভাবিকভাবে দেখানো হবে
export const getCTSubjectData = (item, currentExamType) => {
  const termData = getTermDataForKey(item, currentExamType);
  const ctState = getCTMarkState(termData);

  const fullMark =
    typeof item.ctFullMark === "number" && item.ctFullMark > 0
      ? item.ctFullMark
      : 20;

  if (ctState.status === "absent") {
    return {
      obtained: "অনুঃ",
      numericMark: 0,
      fullMark,
      isAbsent: true,
      grade: "অনুঃ",
      remark: "অনুপস্থিত",
      hasMark: true,
    };
  }

  if (ctState.status === "empty") {
    return {
      obtained: "-",
      numericMark: 0,
      fullMark,
      isAbsent: false,
      grade: "-",
      remark: "-",
      hasMark: false,
    };
  }

  const num = ctState.mark;

  const ratio = fullMark > 0 ? num / fullMark : 0;
  let grade = "C";
  let remark = "উত্তীর্ণ (C)";

  if (ratio >= 0.8) {
    grade = "A+";
    remark = "মুমতাজ (A+)";
  } else if (ratio >= 0.7) {
    grade = "A";
    remark = "জায়্যিদ জিদ্দান (A)";
  } else if (ratio >= 0.6) {
    grade = "A-";
    remark = "জায়্যিদ (A-)";
  } else if (ratio >= 0.5) {
    grade = "B";
    remark = "মাকবুল (B)";
  } else if (ratio >= 0.4) {
    grade = "C";
    remark = "উত্তীর্ণ (C)";
  } else {
    grade = "F";
    remark = "রাসেব (F)";
  }

  return {
    obtained: num,
    numericMark: num,
    fullMark,
    isAbsent: false,
    grade,
    remark,
    hasMark: true,
  };
};

// ক্লাস টেস্ট (সিটি / CT) সামারি পরিসংখ্যান
export const calculateCTSummary = (
  resultsList = [],
  currentExamType,
  className = "",
) => {
  const uniqueResults = deduplicateSubjects(resultsList).filter(
    (item) =>
      !isModelTestOnlyRecord(item) &&
      !shouldExcludeSpokenEnglishForTerm(item, currentExamType) &&
      !isExcludedSubjectForClass(item, className || item?.class),
  );
  if (!uniqueResults || uniqueResults.length === 0) {
    return {
      totalFullMarks: "০",
      totalObtained: "অনুঃ",
      percentage: "-",
      average: "-",
      grade: "অনুঃ",
      status: "অনুপস্থিত",
      remark: "অনুপস্থিত",
      hasFailed: false,
      isAbsentAll: true,
      isPartialAbsent: false,
      numericTotalObtained: 0,
    };
  }

  const totalSubs = uniqueResults.length;
  let absentCount = 0;
  let totalObtained = 0;
  let totalFull = 0;
  let validCount = 0;
  let hasFailed = false;

  uniqueResults.forEach((item) => {
    const ctData = getCTSubjectData(item, currentExamType);
    totalFull += ctData.fullMark;

    if (ctData.isAbsent) {
      absentCount++;
    } else if (ctData.hasMark) {
      totalObtained += ctData.numericMark;
      validCount++;
      if (ctData.grade === "F") {
        hasFailed = true;
      }
    }
  });

  const isAbsentAll = absentCount === totalSubs;
  const isPartialAbsent = absentCount > 0 && absentCount < totalSubs;

  if (isAbsentAll) {
    return {
      totalFullMarks: toBengaliDigits(totalFull),
      totalObtained: "অনুঃ",
      percentage: "-",
      average: "-",
      grade: "অনুঃ",
      status: "অনুপস্থিত",
      remark: "অনুপস্থিত",
      hasFailed: false,
      isAbsentAll: true,
      isPartialAbsent: false,
      numericTotalObtained: 0,
    };
  }

  const avgMarks =
    validCount > 0 ? (totalObtained / validCount).toFixed(2) : "0.00";
  const pct =
    totalFull > 0 ? ((totalObtained / totalFull) * 100).toFixed(2) : "0.00";

  let status = "উত্তীর্ণ";
  let grade = "C";
  let remark = "উত্তীর্ণ";

  const overallRatio = totalFull > 0 ? totalObtained / totalFull : 0;
  if (overallRatio >= 0.8) {
    grade = "A+";
    remark = "মুমতাজ (উৎকৃষ্ট)";
  } else if (overallRatio >= 0.7) {
    grade = "A";
    remark = "জায়্যিদ জিদ্দান (খুব ভালো)";
  } else if (overallRatio >= 0.6) {
    grade = "A-";
    remark = "জায়্যিদ (ভালো)";
  } else if (overallRatio >= 0.5) {
    grade = "B";
    remark = "মাকবুল (সন্তোষজনক)";
  } else if (overallRatio >= 0.4) {
    grade = "C";
    remark = "উত্তীর্ণ (চলতি মান)";
  } else {
    grade = "F";
    remark = "রাসেব (অনুত্তীর্ণ)";
  }

  if (hasFailed) {
    status = "অকৃতকার্য";
    grade = "F";
    remark = "রাসেব (অনুত্তীর্ণ)";
  } else if (isPartialAbsent) {
    status = "অসম্পূর্ণ";
    remark = "অসম্পূর্ণ";
    grade = "অসম্পূর্ণ";
  }

  return {
    totalFullMarks: toBengaliDigits(totalFull),
    totalObtained: toBengaliDigits(totalObtained),
    percentage: toBengaliDigits(pct) + "%",
    average: toBengaliDigits(avgMarks),
    grade,
    status,
    remark,
    hasFailed,
    isAbsentAll: false,
    isPartialAbsent,
    numericTotalObtained: totalObtained,
  };
};

// --- স্বতন্ত্র মডেল টেস্ট (Model Test) মার্কস বিশ্লেষণ হেলপার ---
// মডেল টেস্ট সম্পূর্ণ স্বতন্ত্র — এটি সাময়িক, সিটি বা বার্ষিক ফলাফলে কখনো যুক্ত হয় না
export const getModelTestSubjectData = (item) => {
  const mtState = getModelTestMarkState(item?.modelTest);
  const fullMark = MODEL_TEST_FULL_MARKS;

  if (mtState.status === "absent") {
    return {
      obtained: "অনুঃ",
      numericMark: 0,
      earnedMark: null,
      fullMark,
      isAbsent: true,
      grade: "অনুঃ",
      remark: "অনুপস্থিত",
      hasMark: true,
    };
  }

  if (mtState.status === "empty") {
    return {
      obtained: "-",
      numericMark: 0,
      earnedMark: null,
      fullMark,
      isAbsent: false,
      grade: "-",
      remark: "-",
      hasMark: false,
    };
  }

  const num = mtState.mark;
  const earnedMark = calculateModelTestEarnedMark(num);
  const ratio = fullMark > 0 ? num / fullMark : 0;
  let grade = "C";
  let remark = "উত্তীর্ণ (C)";

  if (ratio >= 0.8) {
    grade = "A+";
    remark = "মুমতাজ (A+)";
  } else if (ratio >= 0.7) {
    grade = "A";
    remark = "জায়্যিদ জিদ্দান (A)";
  } else if (ratio >= 0.6) {
    grade = "A-";
    remark = "জায়্যিদ (A-)";
  } else if (ratio >= 0.5) {
    grade = "B";
    remark = "মাকবুল (B)";
  } else if (ratio >= 0.4) {
    grade = "C";
    remark = "উত্তীর্ণ (C)";
  } else {
    grade = "F";
    remark = "রাসেব (F)";
  }

  return {
    obtained: num,
    numericMark: num,
    earnedMark,
    fullMark,
    isAbsent: false,
    grade,
    remark,
    hasMark: true,
  };
};

// স্বতন্ত্র মডেল টেস্ট সামারি পরিসংখ্যান
export const calculateModelTestSummary = (resultsList = [], className = "") => {
  const uniqueResults = deduplicateSubjects(resultsList).filter((item) => {
    if (isExcludedSubjectForClass(item, className || item?.class)) return false;
    const st = getModelTestMarkState(item?.modelTest);
    return st.status === "present" || st.status === "absent";
  });

  if (!uniqueResults || uniqueResults.length === 0) {
    return {
      totalFullMarks: "০",
      totalObtained: "অনুঃ",
      totalEarnedMarks: "-",
      percentage: "-",
      average: "-",
      grade: "অনুঃ",
      status: "অনুপস্থিত",
      remark: "অনুপস্থিত",
      hasFailed: false,
      isAbsentAll: true,
      isPartialAbsent: false,
      numericTotalObtained: 0,
      numericTotalEarned: 0,
    };
  }

  const totalSubs = uniqueResults.length;
  let absentCount = 0;
  let totalObtained = 0;
  let totalFull = 0;
  let validCount = 0;
  let hasFailed = false;

  uniqueResults.forEach((item) => {
    const mtData = getModelTestSubjectData(item);
    totalFull += mtData.fullMark;

    if (mtData.isAbsent) {
      absentCount++;
    } else if (mtData.hasMark) {
      totalObtained += mtData.numericMark;
      validCount++;
      if (mtData.grade === "F") {
        hasFailed = true;
      }
    }
  });

  const isAbsentAll = absentCount === totalSubs;
  const isPartialAbsent = absentCount > 0 && absentCount < totalSubs;

  if (isAbsentAll) {
    return {
      totalFullMarks: toBengaliDigits(totalFull),
      totalObtained: "অনুঃ",
      totalEarnedMarks: "-",
      percentage: "-",
      average: "-",
      grade: "অনুঃ",
      status: "অনুপস্থিত",
      remark: "অনুপস্থিত",
      hasFailed: false,
      isAbsentAll: true,
      isPartialAbsent: false,
      numericTotalObtained: 0,
      numericTotalEarned: 0,
    };
  }

  const totalEarned = calculateModelTestEarnedMark(totalObtained) ?? 0;
  const avgMarks =
    validCount > 0 ? (totalObtained / validCount).toFixed(2) : "0.00";
  const pct =
    totalFull > 0 ? ((totalObtained / totalFull) * 100).toFixed(2) : "0.00";

  let status = "উত্তীর্ণ";
  let grade = "C";
  let remark = "উত্তীর্ণ";

  const overallRatio = totalFull > 0 ? totalObtained / totalFull : 0;
  if (overallRatio >= 0.8) {
    grade = "A+";
    remark = "মুমতাজ (উৎকৃষ্ট)";
  } else if (overallRatio >= 0.7) {
    grade = "A";
    remark = "জায়্যিদ জিদ্দান (খুব ভালো)";
  } else if (overallRatio >= 0.6) {
    grade = "A-";
    remark = "জায়্যিদ (ভালো)";
  } else if (overallRatio >= 0.5) {
    grade = "B";
    remark = "মাকবুল (সন্তোষজনক)";
  } else if (overallRatio >= 0.4) {
    grade = "C";
    remark = "উত্তীর্ণ (চলতি মান)";
  } else {
    grade = "F";
    remark = "রাসেব (অনুত্তীর্ণ)";
  }

  if (hasFailed) {
    status = "অকৃতকার্য";
    grade = "F";
    remark = "রাসেব (অনুত্তীর্ণ)";
  } else if (isPartialAbsent) {
    status = "অসম্পূর্ণ";
    remark = "অসম্পূর্ণ";
    grade = "অসম্পূর্ণ";
  }

  return {
    totalFullMarks: toBengaliDigits(totalFull),
    totalObtained: toBengaliDigits(formatCleanDecimal(totalObtained)),
    totalEarnedMarks: toBengaliDigits(formatCleanDecimal(totalEarned)),
    percentage: toBengaliDigits(pct) + "%",
    average: toBengaliDigits(avgMarks),
    grade,
    status,
    remark,
    hasFailed,
    isAbsentAll: false,
    isPartialAbsent,
    numericTotalObtained: totalObtained,
    numericTotalEarned: totalEarned,
  };
};

function ResultSheetGeneratorContent({ initialSyllabus = null }) {
  const { t, language, dir } = useLanguage();
  const ld = (v) => toLocalizedDigits(v, language);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { data: session } = authClient.useSession();
  const user = session?.user;

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [students, setStudents] = useState([]);

  // রেজাল্ট শিটের জন্য ডাটা ও স্টেট
  const [resultSheets, setResultSheets] = useState([]);
  const [loadingResults, setLoadingResults] = useState(false);
  const [resultsError, setResultsError] = useState(null);

  const resolveTabFromSearchParams = useCallback((params) => {
    const rawTab = (
      params.get("tab") ||
      params.get("type") ||
      params.get("mode") ||
      ""
    )
      .trim()
      .toLowerCase();
    if (
      rawTab === "modeltest" ||
      rawTab === "model_test" ||
      rawTab === "model-test"
    ) {
      return "modelTest";
    }
    return rawTab === "ct" ? "ct" : "term";
  }, []);

  // ফিল্টারিং স্টেট (শুধুমাত্র লোকাল ইনপুট স্টেট; সার্চ বাটনে ক্লিক না করা পর্যন্ত ফেচ বা ফিল্টার হবে না)
  const [selectedClass, setSelectedClass] = useState(
    () => (searchParams.get("class") || "").trim() || "all",
  );
  const [targetYear, setTargetYear] = useState(
    () =>
      (searchParams.get("year") || searchParams.get("session") || "").trim() ||
      siteConfig.academicSession.currentBn,
  );
  const [examType, setExamType] = useState(
    () =>
      (searchParams.get("exam") || searchParams.get("examType") || "").trim() ||
      "বার্ষিক পরীক্ষা",
  );
  const [resultMode, setResultMode] = useState(() =>
    resolveTabFromSearchParams(searchParams),
  );
  const [searchInput, setSearchInput] = useState(() =>
    (
      searchParams.get("roll") ||
      searchParams.get("studentId") ||
      searchParams.get("id") ||
      searchParams.get("search") ||
      ""
    ).trim(),
  );
  const [searchTerm, setSearchTerm] = useState(() =>
    (
      searchParams.get("roll") ||
      searchParams.get("studentId") ||
      searchParams.get("id") ||
      searchParams.get("search") ||
      ""
    ).trim(),
  );

  // প্রদর্শিত রেজাল্ট শিটের জন্য কমিটেড স্টেট (যাতে ড্রপডাউন পরিবর্তনের সাথে সাথে লাইভ রি-ক্যালকুলেশন না হয়)
  const [activeExamType, setActiveExamType] = useState(
    () =>
      (searchParams.get("exam") || searchParams.get("examType") || "").trim() ||
      siteConfig.academics.defaultExamLabelBn,
  );
  const [activeYear, setActiveYear] = useState(
    () =>
      (searchParams.get("year") || searchParams.get("session") || "").trim() ||
      siteConfig.academicSession.currentBn,
  );
  const [activeClass, setActiveClass] = useState(
    () => (searchParams.get("class") || "").trim() || "all",
  );
  const [activeResultMode, setActiveResultMode] = useState(() =>
    resolveTabFromSearchParams(searchParams),
  );
  const [copiedLink, setCopiedLink] = useState(false);

  // ডুপ্লিকেট রিকোয়েস্ট ও Strict Mode ডাবল-ইনভোকেশন রোধ করার রেফারেন্স
  const requestIdRef = useRef(0);
  const lastExecutedQueryRef = useRef("");
  const syllabusFetchedRef = useRef(false);

  const [syllabusCategories, setSyllabusCategories] = useState(
    () =>
      initialSyllabus?.categories || {
        preHifz: [],
        hifz: [],
        prePrimary: [],
        primary: [],
        secondary: [],
      },
  );
  const [syllabusMap, setSyllabusMap] = useState(
    () => initialSyllabus?.classSubjects || {},
  );

  const sessionYears = getAcademicYearOptions();

  // ০. ডায়নামিক সিলেবাস ফেচ (শুধুমাত্র SSR থেকে না এলে)
  const hasInitialSyllabus = Boolean(
    initialSyllabus?.success &&
      (initialSyllabus?.categories ||
        (initialSyllabus?.classSubjects &&
          Object.keys(initialSyllabus.classSubjects).length > 0)),
  );

  useEffect(() => {
    if (hasInitialSyllabus || syllabusFetchedRef.current) return;
    syllabusFetchedRef.current = true;
    const fetchSyllabus = async () => {
      try {
        const res = await serverRequest(
          `${process.env.NEXT_PUBLIC_SERVER_API}/api/syllabus`,
        );
        const json = await res.json();
        if (json.success) {
          if (json.categories) setSyllabusCategories(json.categories);
          if (json.classSubjects) setSyllabusMap(json.classSubjects);
        }
      } catch (err) {
        console.error("Failed to fetch syllabus:", err);
      }
    };
    fetchSyllabus();
  }, [hasInitialSyllabus]);

  // ১ ও ২. সমন্বিত সার্চ ও রেজাল্ট ফেচিং (শুধুমাত্র সার্চ সাবমিট অথবা সরাসরি শেয়ারেবল URL লোডে কল হবে)
  const executeSearch = useCallback(
    async ({
      term = "",
      cls = "all",
      yr = siteConfig.academicSession.currentBn,
      exam = siteConfig.academics.defaultExamLabelBn,
      mode = "term",
      syncUrl = true,
    }) => {
      const trimmedTerm = (term || "").trim();
      const hasClass = Boolean(cls && cls !== "all");

      if (!trimmedTerm && !hasClass) {
        setSelectedIds([]);
        setStudents([]);
        setResultSheets([]);
        setResultsError(null);
        return;
      }

      const currentReqId = ++requestIdRef.current;

      try {
        setLoading(true);
        setLoadingResults(true);
        setError(null);
        setResultsError(null);
        setResultSheets([]);

        const params = new URLSearchParams({
          status: "Approved",
          activity: "active",
          limit: "1000",
        });

        if (trimmedTerm) {
          params.append("search", trimmedTerm);
        }
        if (hasClass) {
          params.append("class", cls);
        }
        if (yr) {
          params.append("sessionYear", yr);
        }

        const response = await serverRequest(
          `${process.env.NEXT_PUBLIC_SERVER_API}/api/students?${params.toString()}`,
        );
        const result = await response.json();

        if (currentReqId !== requestIdRef.current) return;

        let idsToFetch = [];

        if (result.success) {
          const rawStudents = (result.data || []).sort(
            (a, b) =>
              (parseInt(a.roll, 10) || Infinity) -
              (parseInt(b.roll, 10) || Infinity),
          );

          // ১. Student ID দিয়ে সার্চ করা হলে অবশ্যই EXACT MATCH ফিল্টারিং হবে
          let fetchedStudents = rawStudents;
          if (trimmedTerm) {
            const normalizedTerm = toEnglishDigits(trimmedTerm);
            fetchedStudents = rawStudents.filter((item) => {
              const rawId = item?.studentId ?? item?.id;
              if (rawId === undefined || rawId === null) return false;
              const strId = rawId.toString().trim();
              return (
                strId === trimmedTerm ||
                strId === normalizedTerm ||
                toBengaliDigits(strId) === trimmedTerm
              );
            });
          }

          // ডুপ্লিকেট স্টুডেন্ট রেকর্ড রোধ করতে ইউনিক আইডি ফিল্টারিং
          const uniqueStudents = [];
          const seenInputIds = new Set();
          fetchedStudents.forEach((s) => {
            const sid = s.studentId ?? s.id;
            if (sid === undefined || sid === null) return;
            const cleanSid = sid.toString().trim();
            const normalizedKey = toEnglishDigits(cleanSid);
            if (!normalizedKey || seenInputIds.has(normalizedKey)) return;
            seenInputIds.add(normalizedKey);
            uniqueStudents.push(s);
          });

          if (uniqueStudents.length > 0) {
            setStudents(uniqueStudents);
            idsToFetch = uniqueStudents.map((s) => {
              const sid = s.studentId ?? s.id;
              return sid.toString().trim();
            });
            setSelectedIds(idsToFetch);
          } else {
            if (trimmedTerm) {
              setStudents([]);
              const normalizedId = toEnglishDigits(trimmedTerm);
              idsToFetch = [normalizedId || trimmedTerm];
              setSelectedIds(idsToFetch);
            } else {
              setStudents([]);
              setSelectedIds([]);
              setResultSheets([]);
              setError(t("examResults.results.noStudentInClass"));
              setResultsError(t("examResults.results.noResultFound"));
              return;
            }
          }
        } else {
          setStudents([]);
          setSelectedIds([]);
          setResultSheets([]);
          setError(result.message || t("examResults.results.studentsLoadError"));
          setResultsError(
            result.message || t("examResults.results.noResultFound"),
          );
          return;
        }

        if (idsToFetch.length === 0) {
          setResultSheets([]);
          return;
        }

        let unpublishedMsg = null;

        const fetchPromises = idsToFetch.map(async (studentId) => {
          const res = await serverRequest(
            `${process.env.NEXT_PUBLIC_SERVER_API}/api/results/student/${studentId}?year=${encodeURIComponent(
              yr,
            )}&examType=${encodeURIComponent(exam)}&tab=${encodeURIComponent(mode)}`,
            {
              headers: {
                "x-user-email": userRef.current?.email || "",
                "x-user-role": userRef.current?.role || "",
              },
            },
          );
          const data = await res.json();

          if (res.status === 403 || !data.success) {
            if (!data.success) {
              unpublishedMsg =
                data.message ||
                (mode === "modelTest"
                  ? t("examResults.results.unpublishedModelTest")
                  : mode === "ct"
                    ? t("examResults.results.unpublishedCT")
                    : t("examResults.results.unpublishedSemester"));
            }
          }

          return data.success ? data : null;
        });

        const fetchedResults = await Promise.all(fetchPromises);
        if (currentReqId !== requestIdRef.current) return;

        const validResults = fetchedResults.filter((item) => item !== null);

        // রেজাল্ট ডাটাতেও যদি সার্চ কুয়েরি থাকে, তবে নিখুঁত EXACT MATCH নিশ্চিত করা
        let finalResults = validResults;
        if (trimmedTerm) {
          const normalizedQuery = toEnglishDigits(trimmedTerm);
          finalResults = validResults.filter((item) => {
            const resId =
              item?.studentId ??
              item?.student?.studentId ??
              item?.student?.id ??
              item?.id;
            if (resId === undefined || resId === null) return false;
            const strId = resId.toString().trim();
            return (
              strId === trimmedTerm ||
              strId === normalizedQuery ||
              toBengaliDigits(strId) === trimmedTerm
            );
          });
        }

        // প্রতিটি কুয়েরির জন্য ইউনিক স্টুডেন্ট শিট নিশ্চিত করা (ডুপ্লিকেট কার্ড রেন্ডারিং রোধ)
        const seenSheetIds = new Set();
        const uniqueFinalResults = finalResults.filter((item) => {
          const resId =
            item?.studentId ??
            item?.student?.studentId ??
            item?.student?.id ??
            item?.id;
          const key =
            resId !== undefined && resId !== null
              ? toEnglishDigits(resId.toString().trim())
              : "";
          if (!key) return true;
          if (seenSheetIds.has(key)) return false;
          seenSheetIds.add(key);
          return true;
        });

        setActiveExamType(exam);
        setActiveYear(yr);
        setActiveClass(cls || "all");
        setActiveResultMode(mode);
        setResultSheets(uniqueFinalResults);

        if (uniqueFinalResults.length === 0) {
          setResultsError(
            unpublishedMsg || t("examResults.results.noResultFound"),
          );
        }

        if (syncUrl) {
          // ব্রাউজার অ্যাড্রেস বার URL-এ tab, roll, class, year, exam সিঙ্ক্রোনাইজ করা (পেজ রিলোড ছাড়া)
          const nextParams = new URLSearchParams(searchParams.toString());
          nextParams.delete("studentId");
          nextParams.delete("id");
          nextParams.delete("search");
          nextParams.delete("examType");
          nextParams.delete("session");
          nextParams.delete("type");
          nextParams.delete("mode");

          nextParams.set(
            "tab",
            mode === "modelTest" ? "modelTest" : mode === "ct" ? "ct" : "term",
          );

          if (trimmedTerm) {
            nextParams.set("roll", trimmedTerm);
          } else {
            nextParams.delete("roll");
          }

          if (hasClass) {
            nextParams.set("class", cls);
          } else {
            nextParams.delete("class");
          }

          if (yr) {
            nextParams.set("year", yr);
          }

          if (exam) {
            nextParams.set("exam", exam);
          }

          const nextQueryStr = nextParams.toString();
          if (nextQueryStr !== searchParams.toString()) {
            router.replace(`${pathname}?${nextQueryStr}`, { scroll: false });
          }
        }
      } catch (err) {
        if (currentReqId !== requestIdRef.current) return;
        console.error("Error fetching student results:", err);
        setStudents([]);
        setSelectedIds([]);
        setResultSheets([]);
        setError(t("examResults.common.serverConnectionError"));
        setResultsError(t("examResults.results.resultLoadError"));
      } finally {
        if (currentReqId === requestIdRef.current) {
          setLoading(false);
          setLoadingResults(false);
        }
      }
    },
    [pathname, router, searchParams, t],
  );

  // সরাসরি শেয়ারেবল URL (/results?tab=ct বা /results?tab=ct&roll=...&exam=...&year=...) থেকে ভিজিট করলে ট্যাব সিঙ্ক ও স্বয়ংক্রিয়ভাবে ফলাফল লোড করা
  useEffect(() => {
    const urlRoll = (
      searchParams.get("roll") ||
      searchParams.get("studentId") ||
      searchParams.get("id") ||
      searchParams.get("search") ||
      ""
    ).trim();
    const urlClass = (searchParams.get("class") || "").trim();
    const urlYear = (
      searchParams.get("year") ||
      searchParams.get("session") ||
      ""
    ).trim();
    const urlExam = (
      searchParams.get("exam") ||
      searchParams.get("examType") ||
      ""
    ).trim();
    const effectiveMode = resolveTabFromSearchParams(searchParams);

    setResultMode(effectiveMode);
    setActiveResultMode(effectiveMode);
    if (urlYear) {
      setTargetYear(urlYear);
    }
    if (urlExam) {
      setExamType(urlExam);
    }

    if (!urlRoll && (!urlClass || urlClass === "all")) {
      return;
    }

    const effectiveYear = urlYear || siteConfig.academicSession.currentBn;
    const effectiveExam = urlExam || siteConfig.academics.defaultExamLabelBn;
    const effectiveClass = urlClass || "all";
    const queryKey = `${toEnglishDigits(urlRoll)}|${effectiveYear}|${effectiveExam}|${effectiveClass}|${effectiveMode}`;

    if (lastExecutedQueryRef.current === queryKey) {
      return;
    }

    lastExecutedQueryRef.current = queryKey;
    setSearchInput(urlRoll);
    setSearchTerm(urlRoll);
    setTargetYear(effectiveYear);
    setExamType(effectiveExam);
    setSelectedClass(effectiveClass);

    executeSearch({
      term: urlRoll,
      cls: effectiveClass,
      yr: effectiveYear,
      exam: effectiveExam,
      mode: effectiveMode,
      syncUrl: true,
    });
  }, [searchParams, executeSearch, resolveTabFromSearchParams]);

  // সার্চ হ্যান্ডলার (শুধুমাত্র ফর্ম সাবমিট / খুঁজুন বাটন ক্লিকে কল হবে)
  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed && (!selectedClass || selectedClass === "all")) {
      setError(t("examResults.results.enterIdOrClassError"));
      setResultSheets([]);
      setSelectedIds([]);
      setResultsError(null);
      return;
    }

    const queryKey = `${toEnglishDigits(trimmed)}|${targetYear}|${examType}|${selectedClass}|${resultMode}`;
    lastExecutedQueryRef.current = queryKey;

    setError(null);
    setResultsError(null);
    setSearchTerm(trimmed);
    setActiveResultMode(resultMode);

    executeSearch({
      term: trimmed,
      cls: selectedClass,
      yr: targetYear,
      exam: examType,
      mode: resultMode,
      syncUrl: true,
    });
  };

  // টার্ম, সিটি ও মডেল টেস্ট ফলাফলের মাঝে ট্যাব পরিবর্তন, URL সিঙ্ক এবং আলাদা পাবলিশ স্ট্যাটাস যাচাই
  const handleSwitchMode = (newMode) => {
    const normalizedMode =
      newMode === "modelTest" ? "modelTest" : newMode === "ct" ? "ct" : "term";
    setResultMode(normalizedMode);
    setActiveResultMode(normalizedMode);

    const hasActiveQuery = Boolean(
      searchTerm || (activeClass && activeClass !== "all"),
    );

    if (hasActiveQuery) {
      const nextQueryKey = `${toEnglishDigits(searchTerm)}|${activeYear}|${activeExamType}|${activeClass}|${normalizedMode}`;
      lastExecutedQueryRef.current = nextQueryKey;
      executeSearch({
        term: searchTerm,
        cls: activeClass,
        yr: activeYear,
        exam: activeExamType,
        mode: normalizedMode,
        syncUrl: true,
      });
      return;
    }

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("type");
    nextParams.delete("mode");
    nextParams.set("tab", normalizedMode);

    router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });
  };

  // শেয়ারেবল ফলাফল লিংক তৈরি ও ক্লিপবোর্ডে কপি করা
  const handleCopyShareLink = async () => {
    if (typeof window === "undefined") return;
    try {
      const shareParams = new URLSearchParams();
      const currentMode =
        resultSheets.length > 0 ? activeResultMode : resultMode;
      shareParams.set(
        "tab",
        currentMode === "modelTest"
          ? "modelTest"
          : currentMode === "ct"
            ? "ct"
            : "term",
      );

      const primarySheet = resultSheets[0];
      const displayedId = String(
        searchTerm ||
        primarySheet?.studentId ||
        primarySheet?.student?.studentId ||
        searchInput.trim() ||
        searchParams.get("roll") ||
        "",
      ).trim();

      const effectiveClass =
        resultSheets.length > 0
          ? activeClass
          : selectedClass !== "all"
            ? selectedClass
            : (searchParams.get("class") || "").trim();
      const effectiveYear =
        resultSheets.length > 0
          ? activeYear
          : displayedId || (effectiveClass && effectiveClass !== "all")
            ? targetYear
            : (searchParams.get("year") || "").trim();
      const effectiveExam =
        resultSheets.length > 0
          ? activeExamType
          : displayedId || (effectiveClass && effectiveClass !== "all")
            ? examType
            : (searchParams.get("exam") || "").trim();

      if (displayedId) {
        shareParams.set("roll", displayedId);
      }
      if (effectiveClass && effectiveClass !== "all") {
        shareParams.set("class", effectiveClass);
      }
      if (effectiveYear) {
        shareParams.set("year", effectiveYear);
      }
      if (effectiveExam) {
        shareParams.set("exam", effectiveExam);
      }

      const qs = shareParams.toString();
      const shareUrl = `${window.location.origin}${pathname}${qs ? `?${qs}` : ""}`;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = shareUrl;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }

      setCopiedLink(true);
      toast.success(t("examResults.common.linkCopiedToast"));
      setTimeout(() => {
        setCopiedLink(false);
      }, 2500);
    } catch (err) {
      console.error("Failed to copy result link:", err);
      toast.error(t("examResults.common.linkCopyFailedToast"));
    }
  };

  // একাধিক শিক্ষার্থীর রেজাল্ট একসাথে লোড হলে মোট নম্বরের (Total Marks) ভিত্তিতে মেধাস্থান হিসাব
  const clientMeritMap = useMemo(() => {
    const map = new Map();
    if (!resultSheets || resultSheets.length === 0) return map;

    const passed = [];
    resultSheets.forEach((sheet) => {
      const sheetClass = sheet.student?.class || "";
      const resultsList = deduplicateSubjects(sheet.results || []).filter(
        (item) =>
          !isModelTestOnlyRecord(item) &&
          !shouldExcludeSpokenEnglishForTerm(item, activeExamType) &&
          !isExcludedSubjectForClass(item, sheetClass || item?.class),
      );
      const summary = calculateSummary(resultsList, activeExamType, sheetClass);
      const isPassed =
        summary.status === "উত্তীর্ণ" &&
        summary.grade !== "F" &&
        summary.grade !== "অনুঃ" &&
        summary.grade !== "অসম্পূর্ণ";

      const totalMarks =
        resultsList.reduce((sum, item) => {
          const m = getMarkForExamType(item, activeExamType);
          return typeof m === "number" ? sum + m : sum;
        }, 0) || 0;

      const sid = String(sheet.studentId || sheet.student?.studentId || "");
      const rollNum =
        parseInt(
          sheet.student?.roll || sheet.student?.officeUse?.rollNumber,
          10,
        ) || 999999;
      const gpaNum = parseFloat(toEnglishDigits(summary.gpa)) || 0;

      if (isPassed && sid) {
        passed.push({
          studentId: sid,
          totalMarks,
          gpa: gpaNum,
          roll: rollNum,
        });
      }
    });

    // ১. মোট নম্বর (Total Marks) এর ভিত্তিতে অবতরণ ক্রমে সর্টিং
    passed.sort((a, b) => {
      const markDiff = b.totalMarks - a.totalMarks;
      if (markDiff !== 0) return markDiff;
      const gpaDiff = b.gpa - a.gpa;
      if (Math.abs(gpaDiff) > 0.001) return gpaDiff;
      return a.roll - b.roll;
    });

    // ২. সমসংখ্যক মোট নম্বরে একই মেধাস্থান নির্ধারণ
    passed.forEach((st, idx) => {
      if (idx > 0) {
        const prev = passed[idx - 1];
        if (st.totalMarks === prev.totalMarks) {
          map.set(st.studentId, map.get(prev.studentId));
        } else {
          map.set(st.studentId, idx + 1);
        }
      } else {
        map.set(st.studentId, 1);
      }
    });

    return map;
  }, [resultSheets, activeExamType]);

  // ক্লাস টেস্ট (সিটি / CT) একাধিক শিক্ষার্থী থাকলে মেধাস্থান হিসাব
  const clientCTMeritMap = useMemo(() => {
    const map = new Map();
    if (!resultSheets || resultSheets.length === 0) return map;

    const passed = [];
    resultSheets.forEach((sheet) => {
      const sheetClass = sheet.student?.class || "";
      const resultsList = deduplicateSubjects(sheet.results || []);
      const summary = calculateCTSummary(resultsList, activeExamType, sheetClass);
      const isPassed =
        summary.status === "উত্তীর্ণ" &&
        summary.grade !== "F" &&
        summary.grade !== "অনুঃ" &&
        summary.grade !== "অসম্পূর্ণ";

      const sid = String(sheet.studentId || sheet.student?.studentId || "");
      const rollNum =
        parseInt(
          sheet.student?.roll || sheet.student?.officeUse?.rollNumber,
          10,
        ) || 999999;

      if (isPassed && sid) {
        passed.push({
          studentId: sid,
          totalMarks: summary.numericTotalObtained || 0,
          roll: rollNum,
        });
      }
    });

    passed.sort((a, b) => {
      const markDiff = b.totalMarks - a.totalMarks;
      if (markDiff !== 0) return markDiff;
      return a.roll - b.roll;
    });

    passed.forEach((st, idx) => {
      if (idx > 0) {
        const prev = passed[idx - 1];
        if (st.totalMarks === prev.totalMarks) {
          map.set(st.studentId, map.get(prev.studentId));
        } else {
          map.set(st.studentId, idx + 1);
        }
      } else {
        map.set(st.studentId, 1);
      }
    });

    return map;
  }, [resultSheets, activeExamType]);

  // স্বতন্ত্র মডেল টেস্ট একাধিক শিক্ষার্থী থাকলে মেধাস্থান হিসাব
  const clientModelTestMeritMap = useMemo(() => {
    const map = new Map();
    if (!resultSheets || resultSheets.length === 0) return map;

    const ranked = [];
    resultSheets.forEach((sheet) => {
      const sheetClass = sheet.student?.class || "";
      const resultsList = deduplicateSubjects(sheet.results || []);
      const summary = calculateModelTestSummary(resultsList, sheetClass);
      const sid = String(sheet.studentId || sheet.student?.studentId || "");
      const rollNum =
        parseInt(
          sheet.student?.roll || sheet.student?.officeUse?.rollNumber,
          10,
        ) || 999999;

      if (
        !summary.isAbsentAll &&
        !summary.isPartialAbsent &&
        summary.numericTotalObtained > 0 &&
        sid
      ) {
        ranked.push({
          studentId: sid,
          totalMarks: summary.numericTotalObtained,
          roll: rollNum,
        });
      }
    });

    ranked.sort((a, b) => {
      const markDiff = b.totalMarks - a.totalMarks;
      if (markDiff !== 0) return markDiff;
      return a.roll - b.roll;
    });

    ranked.forEach((st, idx) => {
      if (idx > 0 && st.totalMarks === ranked[idx - 1].totalMarks) {
        map.set(st.studentId, map.get(ranked[idx - 1].studentId));
      } else {
        map.set(st.studentId, idx + 1);
      }
    });

    return map;
  }, [resultSheets]);

  const printRef = useRef(null);

  const reactToPrintFn = useReactToPrint({
    contentRef: printRef,
    documentTitle:
      activeResultMode === "modelTest"
        ? `Model-Test-Result-${activeYear || ""}`
        : `Result-Sheet-${formatExamDisplayLabel(activeExamType)}-${activeYear || ""}`,
    pageStyle: RESULT_SHEET_PAGE_STYLE,
  });

  const handlePrint = () => {
    if (!printRef.current) return;
    reactToPrintFn();
  };

  return (
    <div dir={dir} className="w-full max-w-[1280px] mx-auto px-2.5 sm:px-4 pt-0 pb-2 sm:pb-3 print:p-0 print:max-w-none text-text-body">
      {/* ----------------- ১. স্মার্ট কন্ট্রোল প্যানেল (প্রিন্টে হাইড থাকবে) ----------------- */}
      <div className="print:hidden mb-4 sm:mb-5 font-sans">
        <div className="exam-result-card bg-white dark:bg-surface-card rounded-3xl border border-border-soft/80 dark:border-border-soft shadow-lg shadow-primary/5 text-text-body relative overflow-hidden transition-colors">
          {/* টপ অ্যাকসেন্ট বার ও ব্যাকগ্রাউন্ড গ্লো */}
          <div className="h-1.5 w-full bg-gradient-to-r from-primary via-accent to-border-soft" />
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-accent/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

          <div className="p-3 sm:p-4 relative z-10">
            {/* হেডার ও রেজাল্ট মোড সুইচার এক লাইনে */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 mb-4 border-b border-surface-tint dark:border-border-soft/60">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-primary dark:text-accent-soft bg-surface-tint dark:bg-surface-subtle border border-border-soft px-3 py-1 rounded-full mb-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                  <span>{t("examResults.results.panelBadge")}</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-primary dark:text-accent-soft">
                  {t("examResults.results.generatorTitle")}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-text-muted mt-0.5">
                  {t("examResults.results.generatorSubtitle")}
                </p>
              </div>

              {/* ১. ফলাফলের ধরন (Segmented Pill Switcher + Copy Link) */}
              <div className="flex flex-col sm:items-end gap-1.5">
                <span className="text-[11px] font-bold text-primary/80 dark:text-accent-soft uppercase tracking-wider">
                  {t("examResults.results.resultType")}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex p-1 bg-surface-tint/80 dark:bg-surface-subtle rounded-2xl border border-border-soft shadow-inner">
                    <button
                      type="button"
                      onClick={() => handleSwitchMode("term")}
                      className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${resultMode === "term"
                        ? "bg-primary text-white shadow-md shadow-primary/20"
                        : "text-primary dark:text-text-body hover:bg-white/70 dark:hover:bg-surface-card"
                        }`}
                    >
                      <span>📑</span>
                      <span>{t("examResults.common.semesterExam")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchMode("ct")}
                      className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${resultMode === "ct"
                        ? "bg-accent text-white shadow-md shadow-accent/25"
                        : "text-primary dark:text-text-body hover:bg-white/70 dark:hover:bg-surface-card"
                        }`}
                    >
                      <span>📝</span>
                      <span>{t("examResults.common.classTestFull")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchMode("modelTest")}
                      className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${resultMode === "modelTest"
                        ? "bg-mt-primary text-mt-badge-text shadow-md"
                        : "text-primary dark:text-text-body hover:bg-white/70 dark:hover:bg-surface-card"
                        }`}
                    >
                      <span>📋</span>
                      <span>{t("examResults.common.modelTest")}</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    aria-label={t("examResults.common.copyLinkTitle")}
                    title={t("examResults.common.copyLinkTitle")}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${copiedLink
                      ? "bg-emerald-600 text-white border-emerald-500 shadow-sm"
                      : "bg-surface-tint/60 dark:bg-surface-subtle hover:bg-surface-tint dark:hover:bg-surface-card text-primary dark:text-accent-soft border-border-soft"
                      }`}
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>{t("examResults.common.copied")}</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5 stroke-[2.2]" />
                        <span>{t("examResults.common.copyLink")}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* এরর নোটিফিকেশন */}
            {error && (
              <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 rounded-2xl text-sm font-medium flex items-center gap-3">
                <span className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-900/60 flex items-center justify-center text-base shrink-0">
                  ⚠️
                </span>
                <span>{error}</span>
              </div>
            )}

            {/* ২. ফিল্টার ও সার্চ গ্রিড */}
            <form onSubmit={handleSearch}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
                {/* শিক্ষার্থী আইডি (৪ কলাম) */}
                <div className="lg:col-span-4">
                  <label className="flex items-center justify-between text-xs font-extrabold text-primary dark:text-accent-soft mb-1.5 px-1">
                    <span>{t("examResults.common.studentId")}</span>
                    <span className="text-[10px] font-semibold text-slate-400 dark:text-text-muted bg-slate-100 dark:bg-surface-subtle px-2 py-0.5 rounded-md">
                      {t("examResults.common.required")}
                    </span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      placeholder={t("examResults.results.idPlaceholder")}
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      className="exam-result-input w-full bg-surface-tint/25 dark:bg-surface-subtle hover:bg-surface-tint/40 focus:bg-white dark:focus:bg-surface-dark text-text-body placeholder-slate-400 dark:placeholder-text-muted border border-border-soft rounded-2xl py-3 ps-4 pe-9 text-sm font-medium focus:outline-none focus:border-accent focus:ring-4 focus:ring-accent/15 transition-all"
                    />
                    {searchInput && (
                      <button
                        type="button"
                        onClick={() => setSearchInput("")}
                        title={t("examResults.common.clear")}
                        className="absolute end-3 text-slate-400 hover:text-rose-500 text-xs font-bold p-1 cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                {/* শিক্ষাবর্ষ (৩ কলাম) */}
                <div className="lg:col-span-3">
                  <label className="block text-xs font-extrabold text-primary dark:text-accent-soft mb-1.5 px-1">
                    {t("examResults.common.sessionYear")}
                  </label>
                  <select
                    value={targetYear}
                    onChange={(e) => setTargetYear(e.target.value)}
                    className="exam-result-input w-full bg-surface-tint/25 dark:bg-surface-subtle hover:bg-surface-tint/40 focus:bg-white dark:focus:bg-surface-dark text-text-body border border-border-soft rounded-2xl py-3 px-3.5 text-sm font-semibold focus:outline-none focus:border-accent focus:ring-4 focus:ring-accent/15 transition-all cursor-pointer"
                  >
                    {sessionYears.map((year) => (
                      <option
                        key={year}
                        value={year}
                        className="bg-white dark:bg-surface-card text-text-body"
                      >
                        {ld(year)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* পরীক্ষার নাম (৩ কলাম) */}
                <div className="lg:col-span-3">
                  <label className="block text-xs font-extrabold text-primary dark:text-accent-soft mb-1.5 px-1">
                    {t("examResults.common.examName")}
                  </label>
                  {resultMode === "modelTest" ? (
                    <div className="w-full bg-mt-surface text-mt-primary dark:text-amber-200 border border-mt-border-soft rounded-2xl py-3 px-3.5 text-sm font-bold">
                      {t("examResults.common.modelTestStandalone")}
                    </div>
                  ) : (
                    <select
                      value={examType}
                      onChange={(e) => setExamType(e.target.value)}
                      className="exam-result-input w-full bg-surface-tint/25 dark:bg-surface-subtle hover:bg-surface-tint/40 focus:bg-white dark:focus:bg-surface-dark text-text-body border border-border-soft rounded-2xl py-3 px-3.5 text-sm font-semibold focus:outline-none focus:border-accent focus:ring-4 focus:ring-accent/15 transition-all cursor-pointer"
                    >
                      <option
                        value="১ম সাময়িক পরীক্ষা"
                        className="bg-white dark:bg-surface-card text-text-body"
                      >
                        {t("examResults.common.firstTerm")}
                      </option>
                      <option
                        value="২য় সাময়িক পরীক্ষা"
                        className="bg-white dark:bg-surface-card text-text-body"
                      >
                        {t("examResults.common.secondTerm")}
                      </option>
                      <option
                        value="বার্ষিক পরীক্ষা"
                        className="bg-white dark:bg-surface-card text-text-body"
                      >
                        চূড়ান্ত সমন্বিত নম্বরপত্র
                      </option>
                    </select>
                  )}
                </div>

                {/* খুঁজুন বাটন (২ কলাম) */}
                <div className="lg:col-span-2">
                  <button
                    type="submit"
                    className="btn-primary w-full py-3 px-6 rounded-2xl text-sm font-extrabold bg-gradient-to-r from-primary to-accent hover:from-primary hover:to-primary text-white shadow-md shadow-accent/25 flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Search className="w-4 h-4 stroke-[2.5]" />
                    <span>{t("examResults.common.search")}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* ----------------- ২. লোডিং, এরর ও রেজাল্ট শিট প্রিভিউ ----------------- */}
      {loadingResults || loading ? (
        <div className="print:hidden exam-result-card w-full max-w-[210mm] mx-auto bg-white dark:bg-surface-card rounded-3xl p-3 sm:p-4 border border-border-soft/70 shadow-sm space-y-4 animate-pulse">
          <div className="flex items-center justify-between border-b border-surface-tint dark:border-border-soft pb-4">
            <div className="w-16 h-16 rounded-2xl bg-surface-tint dark:bg-surface-subtle" />
            <div className="space-y-2 flex-1 max-w-xs mx-auto text-center">
              <div className="h-5 bg-surface-tint dark:bg-surface-subtle rounded-full w-32 mx-auto" />
              <div className="h-3.5 bg-slate-100 dark:bg-surface-subtle rounded-full w-48 mx-auto" />
            </div>
            <div className="w-24 h-16 rounded-xl bg-surface-tint dark:bg-surface-subtle" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="h-4 bg-slate-100 dark:bg-surface-subtle rounded-lg" />
            <div className="h-4 bg-slate-100 dark:bg-surface-subtle rounded-lg" />
            <div className="h-4 bg-slate-100 dark:bg-surface-subtle rounded-lg" />
            <div className="h-4 bg-slate-100 dark:bg-surface-subtle rounded-lg" />
          </div>
          <div className="space-y-2 pt-2">
            <div className="h-9 bg-surface-tint/70 dark:bg-surface-subtle rounded-xl w-full" />
            <div className="h-8 bg-slate-50 dark:bg-surface-subtle/70 rounded-lg w-full" />
            <div className="h-8 bg-slate-50 dark:bg-surface-subtle/70 rounded-lg w-full" />
            <div className="h-8 bg-slate-50 dark:bg-surface-subtle/70 rounded-lg w-full" />
          </div>
          <p className="text-center text-xs font-bold text-primary dark:text-accent-soft pt-2">
            {t("examResults.results.preparingSheet")}
          </p>
        </div>
      ) : resultsError ? (
        <div className="print:hidden exam-result-card text-center py-6 bg-white dark:bg-surface-card rounded-3xl p-3 sm:p-4 max-w-xl mx-auto shadow-sm border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-bold text-sm sm:text-base flex flex-col items-center gap-3">
          <span className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-2xl">
            ⚠️
          </span>
          <span>{resultsError}</span>
        </div>
      ) : resultSheets.length > 0 ? (
        <>
          {/* স্মার্ট অ্যাকশন বার (শেয়ার / লিংক কপি ও প্রিন্ট) */}
          <div className="print:hidden w-full max-w-[210mm] mx-auto mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-primary-dark via-surface-dark-elevated to-surface-dark px-3.5 sm:px-4 py-3 rounded-2xl border border-border-soft/40 shadow-lg text-slate-50">
            <div className="flex items-center justify-between sm:justify-start gap-2.5 flex-wrap">
              {/* শিট মোড টগল (টার্ম বনাম সিটি ও মডেল টেস্ট) */}
              <div className="inline-flex p-1 bg-surface-dark-elevated rounded-xl border border-border-soft/40 gap-1">
                <button
                  type="button"
                  onClick={() => handleSwitchMode("term")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${activeResultMode === "term"
                    ? "bg-brand-gradient text-white shadow border border-accent-soft/50"
                    : "text-slate-300 hover:text-white hover:bg-white/10"
                    }`}
                >
                  <span>📑</span>
                  <span>{t("examResults.results.termSheet")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode("ct")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${activeResultMode === "ct"
                    ? "bg-accent text-white font-extrabold shadow border border-accent-soft"
                    : "text-slate-300 hover:text-white hover:bg-white/10"
                    }`}
                >
                  <span>📝</span>
                  <span>{t("examResults.results.ctSheet")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode("modelTest")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${activeResultMode === "modelTest"
                    ? "bg-mt-primary text-mt-badge-text font-extrabold shadow border border-gold-accent/60"
                    : "text-slate-300 hover:text-white hover:bg-white/10"
                    }`}
                >
                  <span>📋</span>
                  <span>{t("examResults.results.modelTestSheet")}</span>
                </button>
              </div>

              {/* মোট শিট কাউন্টার ব্যাজ */}
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-white/10 text-slate-100 border border-border-soft/40 px-3 py-1.5 rounded-xl">
                <span>{t("examResults.results.totalSheets")}</span>
                <span className="text-amber-300 font-extrabold">
                  {ld(resultSheets.length)}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleCopyShareLink}
                aria-label={t("examResults.common.copyLinkTitle")}
                className={`px-3.5 sm:px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-2 border cursor-pointer ${copiedLink
                  ? "bg-emerald-600 text-white border-emerald-400/60 shadow-md"
                  : "bg-primary-dark hover:bg-primary text-amber-300 border-amber-400/40 active:scale-95"
                  }`}
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 stroke-[2.5]" />
                    <span>{t("examResults.common.copied")}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 stroke-[2.2]" />
                    <span>{t("examResults.common.copyLink")}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 sm:px-4 py-2 rounded-xl font-extrabold text-xs sm:text-sm bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 transition-all duration-200 flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20 active:scale-95 cursor-pointer"
              >
                <span>🖨️</span>
                <span>{t("examResults.common.print")}</span>
              </button>
            </div>
          </div>

          {/* ----------------- প্রিন্ট এরিয়া কন্টেইনার ----------------- */}
          <div
            ref={printRef}
            className="print-area-container flex flex-col items-center gap-4 sm:gap-5 print:block print:gap-0"
          >
            {resultSheets.map((resData, index) => {
              const currentStudentId =
                resData.studentId ||
                resData.student?.studentId ||
                resData.student?.id ||
                resData.student;

              const matchedStudent =
                students.find(
                  (s) =>
                    (s.studentId ?? s.id)?.toString().trim() ===
                    String(currentStudentId).trim(),
                ) || {};

              const student = {
                ...resData.student,
                ...matchedStudent,
              };

              const studentClass =
                student.class ||
                matchedStudent.divisionAcademy?.class ||
                matchedStudent.divisionHifz?.class ||
                matchedStudent.divisionPreHifz?.class ||
                resData.student?.class ||
                t("examResults.common.na");

              const studentName =
                student.studentNameBangla ||
                student.studentNameEnglish ||
                student.name ||
                resData.student?.name ||
                t("examResults.common.na");

              const studentRoll =
                student.roll && student.roll !== "N/A"
                  ? student.roll
                  : student.officeUse?.rollNumber ||
                    resData.student?.roll ||
                    "";

              const studentFatherName =
                student.fatherNameBangla ||
                student.guardianName ||
                resData.student?.fatherNameBangla ||
                t("examResults.common.na");

              const studentThana =
                student.currentAddress?.thana ||
                resData.student?.currentAddress?.thana ||
                "চুনারুঘাট";

              const studentDistrict =
                student.currentAddress?.district ||
                resData.student?.currentAddress?.district ||
                (language === "en"
                  ? siteConfig.address.districtEn
                  : siteConfig.address.district);

              const studentPhoto =
                student.studentImage ||
                student.profilePhoto ||
                resData.student?.studentImage ||
                null;

              const rawDeduped = deduplicateSubjects(resData.results || []).filter(
                (item) => !isExcludedSubjectForClass(item, studentClass || item?.class),
              );
              const filteredForMode =
                activeResultMode === "modelTest"
                  ? rawDeduped.filter((item) => {
                    const st = getModelTestMarkState(item?.modelTest);
                    return st.status === "present" || st.status === "absent";
                  })
                  : rawDeduped.filter(
                    (item) =>
                      !isModelTestOnlyRecord(item) &&
                      !shouldExcludeSpokenEnglishForTerm(
                        item,
                        activeExamType,
                      ),
                  );
              const results = sortSubjectsByClassOrder(
                filteredForMode,
                studentClass,
                syllabusMap,
                (item) => item?.subject || item?.subjectName,
              );

              /* ================= CT / STANDALONE MODEL TEST RESULT SHEET ================= */
              if (activeResultMode === "ct" || activeResultMode === "modelTest") {
                const isMTMode = activeResultMode === "modelTest";
                const ctSummary = isMTMode
                  ? calculateModelTestSummary(results, studentClass)
                  : calculateCTSummary(results, activeExamType, studentClass);
                const isCTDisqualified =
                  ctSummary.isAbsentAll ||
                  ctSummary.isPartialAbsent ||
                  ctSummary.status === "অনুপস্থিত" ||
                  ctSummary.status === "অসম্পূর্ণ" ||
                  (!isMTMode && ctSummary.status !== "উত্তীর্ণ");
                const rawCtStudentMerit = isCTDisqualified
                  ? ""
                  : isMTMode
                    ? resData.modelTestMeritPosition &&
                      resData.modelTestMeritPosition !== "-"
                      ? resData.modelTestMeritPosition
                      : clientModelTestMeritMap.get(String(currentStudentId)) ||
                        ""
                    : clientCTMeritMap.get(String(currentStudentId)) || "";
                const ctStudentMerit = formatOrdinalRank(
                  rawCtStudentMerit,
                  language,
                );

                return (
                  <div
                    key={`${activeResultMode}-${student.studentId || currentStudentId || index}`}
                    dir={dir}
                    className={`page-break print-paper-sheet ${
                      isMTMode
                        ? "marksheet-theme-model-test"
                        : "marksheet-theme-ct"
                    } relative bg-white box-border flex flex-col justify-between text-black w-full max-w-[210mm] min-h-0 p-3 sm:p-4 print:p-0 print:w-[210mm] print:max-w-[210mm] print:min-h-[297mm] print:h-[297mm] shadow-xl ring-1 ring-slate-200 print:shadow-none print:ring-0 rounded-sm my-1 overflow-hidden font-bornomala`}
                  >
                    {/* কার্ডের থিমভিত্তিক ডাবল আউটার বর্ডার */}
                    <div className="w-full h-full flex-1 ms-outer-frame p-1 box-border relative flex flex-col">
                      <div className="w-full h-full flex-1 ms-inner-frame p-2 sm:p-2.5 print:p-2 flex flex-col justify-between box-border relative overflow-hidden">
                        {/* ব্যাকগ্রাউন্ড ওয়াটারমার্ক */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0 opacity-[0.05]">
                          <div className="w-[220px] h-[220px] sm:w-[380px] sm:h-[380px] print:w-[380px] print:h-[380px] rounded-full overflow-hidden flex items-center justify-center">
                            <Image
                              src={siteConfig.assets.logo}
                              alt="Watermark Logo"
                              width={420}
                              height={420}
                              priority
                              className="w-full h-full object-cover scale-[1.05] transform-gpu"
                            />
                          </div>
                        </div>

                        {/* মূল কন্টেন্ট */}
                        <div className="relative z-10 flex-1 flex flex-col justify-between">
                          <div className="flex-1 flex flex-col">
                            <div>
                              <PrintInstitutionalHeader
                                bannerSrc={siteConfig.assets.bannerRoutine}
                                logoWrapperClassName="w-14 h-14 sm:w-20 sm:h-20 md:w-28 md:h-28 print:!w-28 print:!h-28 rounded-full overflow-hidden flex-shrink-0 bg-transparent relative flex items-center justify-center -mr-1 sm:-mr-2 print:-mr-2"
                                logoWidth={200}
                                logoHeight={200}
                                logoClassName="w-full h-full object-cover scale-[1.08] transform-gpu"
                                bannerWidth={1000}
                                bannerHeight={400}
                                bannerClassName="w-full h-auto max-h-18 sm:max-h-24 md:max-h-32 object-contain sm:object-fill mx-auto print:max-h-32 print:object-fill"
                              />

                              {/* ডাবল থিম লাইন সেপারেটর */}
                              <div className="ms-divider my-1.5 py-0.5"></div>

                              {/* রেজাল্ট ব্যাজ ও হেডলাইন */}
                              <div className="flex flex-col sm:flex-row print:flex-row justify-between items-center gap-2 my-1.5 px-0.5">
                                {/* বাম পাশে শিক্ষার্থীর ছবি */}
                                <div className="w-20 h-24 sm:w-16 sm:h-18 print:w-16 print:h-18 ms-photo-box rounded-lg flex items-center justify-center overflow-hidden text-[10px] sm:text-[9px] print:text-[9px] text-gray-500 font-bold shadow-xs shrink-0">
                                  {studentPhoto ? (
                                    <Image
                                      src={studentPhoto}
                                      alt="Student"
                                      width={56}
                                      height={64}
                                      priority
                                      unoptimized
                                      className="object-cover w-full h-full"
                                    />
                                  ) : (
                                    t("examResults.common.noPhoto")
                                  )}
                                </div>

                                {/* মাঝখানে ক্যাপসুল টাইটেল */}
                                <div className="text-center flex-1 px-1">
                                  <div className="ms-title-badge text-xs sm:text-[13px] print:text-[13px] tracking-wide shadow-sm">
                                    {isMTMode
                                      ? `${t("examResults.results.modelTestResultStatement")} - ${ld(
                                          (resData.year || activeYear || "")
                                            .split(/[-–/]/)[0]
                                            .trim(),
                                        )}`
                                      : t("examResults.results.ctResultStatement")}
                                  </div>

                                  {!isMTMode && (
                                    <p className="text-xs sm:text-[11px] print:text-[11px] font-bold ms-accent-text mt-1">
                                      {localizeExamName(activeExamType, language)} -{" "}
                                      {ld(
                                        (resData.year || activeYear || "")
                                          .split(/[-–/]/)[0]
                                          .trim(),
                                      )}
                                    </p>
                                  )}
                                </div>

                                {/* ডান পাশে গ্রেডিং স্কেল বিবরণী */}
                                <div className="w-full sm:w-auto print:w-auto flex justify-center sm:justify-end print:justify-end overflow-x-auto print:overflow-visible">
                                  <table className="border-collapse border border-slate-600 text-[9.5px] sm:text-[7px] print:text-[7px] leading-tight text-center bg-white shadow-xs">
                                    <thead>
                                      <tr className="ms-grading-head font-bold">
                                        <th className="border border-slate-500 px-1 py-0.5 whitespace-nowrap">
                                          {t("examResults.results.marks20")}
                                        </th>
                                        <th className="border border-slate-500 px-0.5 py-0.5 whitespace-nowrap">
                                          {t("examResults.common.grade")}
                                        </th>
                                        <th className="border border-slate-500 px-1 py-0.5 whitespace-nowrap">
                                          {t("examResults.common.standard")}
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      <tr>
                                        <td className="border border-slate-400 px-1 py-0">
                                          {ld("16-20 (80-100%)")}
                                        </td>
                                        <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                          A+
                                        </td>
                                        <td className="border border-slate-400 px-1 py-0">
                                          {localizeGradeRemark("A+", language)}
                                        </td>
                                      </tr>
                                      <tr>
                                        <td className="border border-slate-400 px-1 py-0">
                                          {ld("14-15.9 (70-79%)")}
                                        </td>
                                        <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                          A
                                        </td>
                                        <td className="border border-slate-400 px-1 py-0">
                                          {localizeGradeRemark("A", language)}
                                        </td>
                                      </tr>
                                      <tr>
                                        <td className="border border-slate-400 px-1 py-0">
                                          {ld("12-13.9 (60-69%)")}
                                        </td>
                                        <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                          A-
                                        </td>
                                        <td className="border border-slate-400 px-1 py-0">
                                          {localizeGradeRemark("A-", language)}
                                        </td>
                                      </tr>
                                      <tr>
                                        <td className="border border-slate-400 px-1 py-0">
                                          {ld("10-11.9 (50-59%)")}
                                        </td>
                                        <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                          B
                                        </td>
                                        <td className="border border-slate-400 px-1 py-0">
                                          {localizeGradeRemark("B", language)}
                                        </td>
                                      </tr>
                                      <tr>
                                        <td className="border border-slate-400 px-1 py-0">
                                          {ld("8-9.9 (40-49%)")}
                                        </td>
                                        <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                          C
                                        </td>
                                        <td className="border border-slate-400 px-1 py-0">
                                          {localizeGradeRemark("C", language)}
                                        </td>
                                      </tr>
                                      <tr>
                                        <td className="border border-slate-400 px-1 py-0">
                                          {ld("0-7.9 (<40%)")}
                                        </td>
                                        <td className="border border-slate-400 px-0.5 py-0 font-bold text-red-600">
                                          F
                                        </td>
                                        <td className="border border-slate-400 px-1 py-0 text-red-600">
                                          {localizeGradeRemark("F", language)}
                                        </td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              </div>

                              {/* পরীক্ষার্থীর ডট ডট তথ্যাবলী */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-x-4 gap-y-1.5 sm:gap-y-1 print:gap-y-1 text-xs sm:text-[11px] print:text-[11px] my-2 px-0.5">
                                <div className="flex items-end">
                                  <span className="font-bold w-24 sm:w-20 print:w-20 shrink-0 text-gray-700">
                                    {t("examResults.common.examineeName")}:
                                  </span>
                                  <span className="font-bold border-b border-dashed border-gray-400 flex-1 truncate">
                                    {studentName}
                                  </span>
                                </div>
                                <div className="flex items-end">
                                  <span className="font-bold w-24 sm:w-18 print:w-18 shrink-0 text-gray-700">
                                    {t("examResults.common.id")}:
                                  </span>
                                  <span className="font-bold border-b border-dashed border-gray-400 flex-1">
                                    {ld(student.studentId)}
                                  </span>
                                </div>
                                <div className="flex items-end">
                                  <span className="font-bold w-24 sm:w-20 print:w-20 shrink-0 text-gray-700">
                                    {t("examResults.common.fatherName")}:
                                  </span>
                                  <span className="border-b border-dashed border-gray-400 flex-1 truncate">
                                    {studentFatherName}
                                  </span>
                                </div>
                                <div className="flex items-end">
                                  <span className="font-bold w-24 sm:w-18 print:w-18 shrink-0 text-gray-700">
                                    {t("examResults.common.rollNo")}:
                                  </span>
                                  <span className="border-b border-dashed border-gray-400 flex-1">
                                    {studentRoll
                                      ? ld(studentRoll)
                                      : t("examResults.common.na")}
                                  </span>
                                </div>
                                <div className="flex items-end">
                                  <span className="font-bold w-24 sm:w-20 print:w-20 shrink-0 text-gray-700">
                                    {t("examResults.common.upazila")}:
                                  </span>
                                  <span className="border-b border-dashed border-gray-400 flex-1">
                                    {studentThana}
                                  </span>
                                </div>
                                <div className="flex items-end">
                                  <span className="font-bold w-24 sm:w-18 print:w-18 shrink-0 text-gray-700">
                                    {t("examResults.common.district")}:
                                  </span>
                                  <span className="border-b border-dashed border-gray-400 flex-1">
                                    {studentDistrict}
                                  </span>
                                </div>
                                <div className="flex items-end">
                                  <span className="font-bold w-24 sm:w-20 print:w-20 shrink-0 text-gray-700">
                                    {t("examResults.common.class")}:
                                  </span>
                                  <span className="border-b border-dashed border-gray-400 flex-1 truncate">
                                    {localizeClassName(studentClass, language)}
                                  </span>
                                </div>
                                <div className="flex items-end">
                                  <span className="font-bold w-24 sm:w-22 print:w-22 shrink-0 text-gray-700">
                                    {isMTMode
                                      ? `${t("examResults.common.merit")}:`
                                      : `${t("examResults.results.ctMerit")}:`}
                                  </span>
                                  <span className="border-b border-dashed border-gray-400 flex-1 font-bold ms-accent-text min-h-[1.1rem]">
                                    {ctStudentMerit}
                                  </span>
                                </div>
                              </div>

                              {/* টেবিল হেডার টাইটেল */}
                              <div className="text-center font-bold text-xs my-1.5 ms-accent-text tracking-wide">
                                {isMTMode
                                  ? t("examResults.results.modelTestMarksStatement")
                                  : t("examResults.results.ctMarksStatement")}
                              </div>
                            </div>

                            {/* সিটি / মডেল টেস্ট নম্বর টেবিল */}
                            <div className="my-1 flex-shrink-0 w-full overflow-x-auto print:overflow-visible">
                              <table className="w-full min-w-[440px] sm:min-w-0 print:min-w-0 border-collapse ms-table text-center text-xs">
                                <thead>
                                  <tr className="font-bold text-xs">
                                    <th className="p-1.5 w-12">
                                      {t("examResults.common.serial")}
                                    </th>
                                    <th className="p-1.5 text-start px-3">
                                      {t("examResults.common.subject")}
                                    </th>
                                    <th className="p-1.5 w-24">
                                      {isMTMode
                                        ? t("examResults.results.fullMarks")
                                        : t("examResults.results.ctFullMarks")}
                                    </th>
                                    <th className="p-1.5 w-24 font-bold">
                                      {t("examResults.results.obtainedMarks")}
                                    </th>
                                    {isMTMode && (
                                      <th className="p-1.5 w-24 font-bold">
                                        {t("examResults.results.earnedMarks")}
                                      </th>
                                    )}
                                    <th className="p-1.5 w-32">
                                      {t("examResults.results.gradeAndRemark")}
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {results.length === 0 ? (
                                    <tr>
                                      <td
                                        colSpan={isMTMode ? 6 : 5}
                                        className="p-3 text-center"
                                      >
                                        {isMTMode
                                          ? t("examResults.results.noModelTestMarksFound")
                                          : t("examResults.results.noCTMarksFound")}
                                      </td>
                                    </tr>
                                  ) : (
                                    results.map((item, idx) => {
                                      const ctData = isMTMode
                                        ? getModelTestSubjectData(item)
                                        : getCTSubjectData(
                                          item,
                                          activeExamType,
                                        );
                                      const localizedRowRemark = ctData.isAbsent
                                        ? t("examResults.common.absent")
                                        : ctData.hasMark && ctData.grade !== "-"
                                          ? `${localizeGradeRemark(ctData.grade, language)} (${ctData.grade})`
                                          : "-";
                                      return (
                                        <tr
                                          key={String(
                                            item.subjectCode ||
                                            item.subjectId ||
                                            item.subjectName ||
                                            formatSubjectName(item.subject) ||
                                            item.subject ||
                                            idx,
                                          ).trim()}
                                        >
                                          <td className="p-1.5">
                                            {ld(idx + 1)}
                                          </td>
                                          <td className="p-1.5 text-start px-3 font-semibold">
                                            {formatSubjectName(item.subject)}
                                          </td>
                                          <td className="p-1.5">
                                            {ld(ctData.fullMark)}
                                          </td>
                                          <td className="p-1.5 font-bold">
                                            {ctData.isAbsent ? (
                                              <span className="inline-block px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                                                {t("examResults.common.absentShort")}
                                              </span>
                                            ) : typeof ctData.obtained ===
                                              "number" ? (
                                              ld(
                                                formatCleanDecimal(
                                                  ctData.obtained,
                                                ),
                                              )
                                            ) : (
                                              ctData.obtained
                                            )}
                                          </td>
                                          {isMTMode && (
                                            <td className="p-1.5 font-bold ms-accent-text">
                                              {ctData.isAbsent ||
                                              !ctData.hasMark ||
                                              ctData.earnedMark === null
                                                ? "-"
                                                : ld(
                                                    formatCleanDecimal(
                                                      ctData.earnedMark,
                                                    ),
                                                  )}
                                            </td>
                                          )}
                                          <td
                                            className={`p-1.5 font-bold ${
                                              ctData.isAbsent
                                                ? "text-amber-700"
                                                : ctData.grade === "F"
                                                  ? "text-red-600"
                                                  : "ms-accent-text"
                                            }`}
                                          >
                                            {localizedRowRemark}
                                          </td>
                                        </tr>
                                      );
                                    })
                                  )}
                                </tbody>
                              </table>
                            </div>

                            {/* সিটি / মডেল টেস্ট সামারি সেকশন */}
                            <div className="mt-1.5 ms-summary-box p-1.5 sm:p-2 print:p-1.5 rounded-sm flex-shrink-0">
                              <div
                                className={`grid grid-cols-2 sm:grid-cols-3 ${
                                  isMTMode
                                    ? "md:grid-cols-7 print:grid-cols-7"
                                    : "md:grid-cols-6 print:grid-cols-6"
                                } gap-2 md:gap-1 print:gap-1 text-center text-xs md:text-[11px] print:text-[11px] font-bold text-gray-800 items-center`}
                              >
                                <div className="bg-white/70 sm:bg-transparent print:bg-transparent rounded p-1 sm:p-0 print:p-0">
                                  <span className="block text-[10px] text-gray-600 font-normal">
                                    {t("examResults.results.totalFullMarks")}
                                  </span>
                                  {ld(ctSummary.totalFullMarks)}
                                </div>
                                <div className="bg-white/70 sm:bg-transparent print:bg-transparent rounded p-1 sm:p-0 print:p-0">
                                  <span className="block text-[10px] text-gray-600 font-normal">
                                    {t("examResults.results.totalObtainedMarks")}
                                  </span>
                                  <span
                                    className={
                                      ctSummary.isAbsentAll
                                        ? "text-amber-700"
                                        : ""
                                    }
                                  >
                                    {ctSummary.isAbsentAll
                                      ? t("examResults.common.absentShort")
                                      : ld(ctSummary.totalObtained)}
                                  </span>
                                </div>
                                {isMTMode && (
                                  <div className="bg-white/70 sm:bg-transparent print:bg-transparent rounded p-1 sm:p-0 print:p-0">
                                    <span className="block text-[10px] text-gray-600 font-normal">
                                      {t("examResults.results.earnedMarks")}
                                    </span>
                                    <span className="ms-accent-text font-extrabold">
                                      {ctSummary.totalEarnedMarks
                                        ? ld(ctSummary.totalEarnedMarks)
                                        : "-"}
                                    </span>
                                  </div>
                                )}
                                <div className="bg-white/70 sm:bg-transparent print:bg-transparent rounded p-1 sm:p-0 print:p-0">
                                  <span className="block text-[10px] text-gray-600 font-normal">
                                    {t("examResults.results.percentage")}
                                  </span>
                                  {ld(ctSummary.percentage)}
                                </div>
                                <div className="bg-white/70 sm:bg-transparent print:bg-transparent rounded p-1 sm:p-0 print:p-0">
                                  <span className="block text-[10px] text-gray-600 font-normal">
                                    {t("examResults.results.averageMarks")}
                                  </span>
                                  {ld(ctSummary.average)}
                                </div>
                                <div className="ms-merit-highlight rounded-sm py-1 sm:py-0.5 print:py-0.5">
                                  <span className="block text-[10px] ms-accent-text font-bold">
                                    {isMTMode
                                      ? t("examResults.results.modelTestMerit")
                                      : t("examResults.results.ctMerit")}
                                  </span>
                                  <span className="ms-accent-text font-black min-h-[1rem] inline-block">
                                    {ctStudentMerit}
                                  </span>
                                </div>
                                <div className="bg-white/70 sm:bg-transparent print:bg-transparent rounded p-1 sm:p-0 print:p-0">
                                  <span className="block text-[10px] text-gray-600 font-normal">
                                    {t("examResults.common.remark")}
                                  </span>
                                  <span
                                    className={`whitespace-nowrap ${
                                      ctSummary.grade === "অনুঃ" ||
                                      ctSummary.status === "অনুপস্থিত" ||
                                      ctSummary.status === "অসম্পূর্ণ"
                                        ? "text-amber-700"
                                        : ctSummary.grade === "F"
                                          ? "text-red-600"
                                          : "ms-accent-text"
                                    }`}
                                  >
                                    {ctSummary.status === "অনুপস্থিত" ||
                                    ctSummary.status === "অসম্পূর্ণ"
                                      ? localizeStatusCode(ctSummary.status, language)
                                      : localizeGradeRemark(ctSummary.grade, language) ||
                                        localizeStatusCode(ctSummary.status, language) ||
                                        "-"}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* ফুটার লেআউট */}
                          <div className="mt-3 md:mt-4 print:mt-auto flex-shrink-0 pt-1.5 relative z-10">
                            <PrintSignatures
                              principalTopClass="-top-2"
                              controllerLabel={t("examResults.common.controllerSign")}
                              principalLabel={t("examResults.common.principalSign")}
                              className="flex justify-between items-end my-1 px-1 sm:px-3 print:px-3 flex-shrink-0 gap-2"
                            />
                            <PrintSocialFooter language={language} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }

              /* ================= TERM / ANNUAL MARKSHEET ================= */
              const summary = calculateSummary(
                results,
                activeExamType,
                studentClass,
              );
              const isMeritDisqualified =
                summary.status !== "উত্তীর্ণ" ||
                summary.grade === "F" ||
                summary.grade === "অনুঃ" ||
                summary.grade === "অসম্পূর্ণ";
              const rawStudentMerit = isMeritDisqualified
                ? ""
                : resData.meritPosition && resData.meritPosition !== "-"
                  ? resData.meritPosition
                  : clientMeritMap.get(String(currentStudentId)) || "";
              const studentMerit = formatOrdinalRank(rawStudentMerit, language);

              return (
                <div
                  key={student.studentId || currentStudentId || index}
                  dir={dir}
                  className="page-break print-paper-sheet relative bg-white box-border flex flex-col justify-between text-black w-full max-w-[210mm] min-h-0 p-3 sm:p-4 print:p-0 print:w-[210mm] print:max-w-[210mm] print:min-h-[297mm] print:h-[297mm] shadow-xl ring-1 ring-slate-200 print:shadow-none print:ring-0 rounded-sm my-1 overflow-hidden"
                >
                  {/* কার্ডের গোল্ডেন ট্রিপল আউটার বর্ডার */}
                  <div className="w-full h-full flex-1 border-[3px] border-gold-accent p-1 box-border relative flex flex-col">
                    <div className="w-full h-full flex-1 border border-gold-accent p-2 sm:p-2.5 print:p-2 flex flex-col justify-between box-border relative overflow-hidden">
                      {/* ব্যাকগ্রাউন্ড ওয়াটারমার্ক */}
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0 opacity-[0.05]">
                        <div className="w-[220px] h-[220px] sm:w-[380px] sm:h-[380px] print:w-[380px] print:h-[380px] rounded-full overflow-hidden flex items-center justify-center">
                          <Image
                            src={siteConfig.assets.logo}
                            alt="Watermark Logo"
                            width={420}
                            height={420}
                            priority
                            className="w-full h-full object-cover scale-[1.05] transform-gpu"
                          />
                        </div>
                      </div>

                      {/* মূল কন্টেন্ট */}
                      <div className="relative z-10 flex-1 flex flex-col justify-between">
                        <div className="flex-1 flex flex-col">
                          <div>
                            <PrintInstitutionalHeader
                              bannerSrc={siteConfig.assets.bannerRoutine}
                              logoWrapperClassName="w-14 h-14 sm:w-20 sm:h-20 md:w-28 md:h-28 print:!w-28 print:!h-28 rounded-full overflow-hidden flex-shrink-0 bg-transparent relative flex items-center justify-center -mr-1 sm:-mr-2 print:-mr-2"
                              logoWidth={200}
                              logoHeight={200}
                              logoClassName="w-full h-full object-cover scale-[1.08] transform-gpu"
                              bannerWidth={1000}
                              bannerHeight={400}
                              bannerClassName="w-full h-auto max-h-18 sm:max-h-24 md:max-h-32 object-contain sm:object-fill mx-auto print:max-h-32 print:object-fill"
                            />

                            {/* ডাবল গোল্ডেন লাইন সেপারেটর */}
                            <div className="border-t-2 border-b border-gold-accent my-1.5 py-0.5"></div>

                            {/* রেজাল্ট ব্যাজ ও হেডলাইন */}
                            <div className="flex flex-col sm:flex-row print:flex-row justify-between items-center gap-2 my-1.5 px-0.5">
                              {/* বাম পাশে শিক্ষার্থীর ছবি */}
                              <div className="w-20 h-24 sm:w-16 sm:h-18 print:w-16 print:h-18 border-2 border-gold-accent/70 rounded-lg flex items-center justify-center bg-voucher-bg overflow-hidden text-[10px] sm:text-[9px] print:text-[9px] text-gray-500 font-bold shadow-xs shrink-0">
                                {studentPhoto ? (
                                  <Image
                                    src={studentPhoto}
                                    alt="Student"
                                    width={56}
                                    height={64}
                                    priority
                                    className="object-cover w-full h-full"
                                  />
                                ) : (
                                  t("examResults.common.noPhoto")
                                )}
                              </div>

                              {/* মাঝখানে ক্যাপসুল টাইটেল (চূড়ান্ত সমন্বিত নম্বরপত্র) */}
                              <div className="text-center flex-1 px-1">
                                <div className="marksheet-semester-badge text-[13px] sm:text-sm print:text-sm">
                                  {t("examResults.results.semesterBadgeTitle")}
                                </div>
                                {isAnnualExamType(activeExamType) ? (
                                  <>
                                    <p className="text-xs sm:text-[12px] print:text-[12px] font-extrabold text-primary-dark mt-1.5 leading-snug">
                                      {t("examResults.common.sessionYear")} –{" "}
                                      {ld(
                                        (resData.year || activeYear || "")
                                          .split(/[-–/]/)[0]
                                          .trim(),
                                      )}
                                    </p>
                                    <p className="text-[10.5px] sm:text-[10px] print:text-[10px] font-semibold text-gray-700 mt-0.5 leading-tight">
                                      {t("examResults.results.annualCombinedSubtitle")}
                                    </p>
                                  </>
                                ) : (
                                  <p className="text-xs sm:text-[11px] print:text-[11px] font-bold text-gray-800 mt-1.5">
                                    {localizeExamName(activeExamType, language)} –{" "}
                                    {ld(
                                      (resData.year || activeYear || "")
                                        .split(/[-–/]/)[0]
                                        .trim(),
                                    )}
                                  </p>
                                )}
                              </div>

                              {/* ডান পাশে গ্রেডিং সিস্টেম বিবরণী */}
                              <div className="w-full sm:w-auto print:w-auto flex justify-center sm:justify-end print:justify-end overflow-x-auto print:overflow-visible">
                                <table className="border-collapse border border-slate-600 text-[9.5px] sm:text-[7px] print:text-[7px] leading-tight text-center bg-white shadow-xs">
                                  <thead>
                                    <tr className="bg-primary-dark text-amber-300 font-bold">
                                      <th className="border border-slate-500 px-1 py-0.5 whitespace-nowrap">
                                        {t("examResults.common.marks")}
                                      </th>
                                      <th className="border border-slate-500 px-0.5 py-0.5 whitespace-nowrap">
                                        {t("examResults.common.grade")}
                                      </th>
                                      <th className="border border-slate-500 px-1 py-0.5 whitespace-nowrap">
                                        {t("examResults.common.point")}
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    <tr>
                                      <td className="border border-slate-400 px-1 py-0">
                                        {ld("80-100")}
                                      </td>
                                      <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                        A+
                                      </td>
                                      <td className="border border-slate-400 px-1 py-0">
                                        {ld("5.00")}
                                      </td>
                                    </tr>
                                    <tr>
                                      <td className="border border-slate-400 px-1 py-0">
                                        {ld("70-79")}
                                      </td>
                                      <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                        A
                                      </td>
                                      <td className="border border-slate-400 px-1 py-0">
                                        {ld("4.00")}
                                      </td>
                                    </tr>
                                    <tr>
                                      <td className="border border-slate-400 px-1 py-0">
                                        {ld("60-69")}
                                      </td>
                                      <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                        A-
                                      </td>
                                      <td className="border border-slate-400 px-1 py-0">
                                        {ld("3.00")}
                                      </td>
                                    </tr>
                                    <tr>
                                      <td className="border border-slate-400 px-1 py-0">
                                        {ld("50-59")}
                                      </td>
                                      <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                        B
                                      </td>
                                      <td className="border border-slate-400 px-1 py-0">
                                        {ld("2.00")}
                                      </td>
                                    </tr>
                                    <tr>
                                      <td className="border border-slate-400 px-1 py-0">
                                        {ld("40-49")}
                                      </td>
                                      <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                        C
                                      </td>
                                      <td className="border border-slate-400 px-1 py-0">
                                        {ld("1.00")}
                                      </td>
                                    </tr>
                                    <tr>
                                      <td className="border border-slate-400 px-1 py-0">
                                        {ld("0-39")}
                                      </td>
                                      <td className="border border-slate-400 px-0.5 py-0 font-bold text-red-600">
                                        F
                                      </td>
                                      <td className="border border-slate-400 px-1 py-0">
                                        {ld("0.00")}
                                      </td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                            </div>

                            {/* পরীক্ষার্থীর ডট ডট তথ্যাবলী */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-x-4 gap-y-1.5 sm:gap-y-1 print:gap-y-1 text-xs sm:text-[11px] print:text-[11px] my-2 px-0.5">
                              <div className="flex items-end">
                                <span className="font-bold w-24 sm:w-20 print:w-20 shrink-0 text-gray-700">
                                  {t("examResults.common.examineeName")}:
                                </span>
                                <span className="font-bold border-b border-dashed border-gray-400 flex-1 truncate">
                                  {studentName}
                                </span>
                              </div>

                              <div className="flex items-end">
                                <span className="font-bold w-24 sm:w-16 print:w-16 shrink-0 text-gray-700">
                                  {t("examResults.common.id")}:
                                </span>
                                <span className="font-bold border-b border-dashed border-gray-400 flex-1">
                                  {ld(student.studentId)}
                                </span>
                              </div>

                              <div className="flex items-end">
                                <span className="font-bold w-24 sm:w-20 print:w-20 shrink-0 text-gray-700">
                                  {t("examResults.common.fatherName")}:
                                </span>
                                <span className="border-b border-dashed border-gray-400 flex-1 truncate">
                                  {studentFatherName}
                                </span>
                              </div>

                              <div className="flex items-end">
                                <span className="font-bold w-24 sm:w-16 print:w-16 shrink-0 text-gray-700">
                                  {t("examResults.common.rollNo")}:
                                </span>
                                <span className="border-b border-dashed border-gray-400 flex-1">
                                  {studentRoll
                                    ? ld(studentRoll)
                                    : t("examResults.common.na")}
                                </span>
                              </div>

                              <div className="flex items-end">
                                <span className="font-bold w-24 sm:w-20 print:w-20 shrink-0 text-gray-700">
                                  {t("examResults.common.upazila")}:
                                </span>
                                <span className="border-b border-dashed border-gray-400 flex-1">
                                  {studentThana}
                                </span>
                              </div>

                              <div className="flex items-end">
                                <span className="font-bold w-24 sm:w-16 print:w-16 shrink-0 text-gray-700">
                                  {t("examResults.common.district")}:
                                </span>
                                <span className="border-b border-dashed border-gray-400 flex-1">
                                  {studentDistrict}
                                </span>
                              </div>

                              <div className="flex items-end">
                                <span className="font-bold w-24 sm:w-20 print:w-20 shrink-0 text-gray-700">
                                  {t("examResults.common.class")}:
                                </span>
                                <span className="border-b border-dashed border-gray-400 flex-1 truncate">
                                  {localizeClassName(studentClass, language)}
                                </span>
                              </div>

                              <div className="flex items-end">
                                <span className="font-bold w-24 sm:w-16 print:w-16 shrink-0 text-gray-700">
                                  {t("examResults.common.merit")}:
                                </span>
                                <span className="border-b border-dashed border-gray-400 flex-1 font-bold text-primary-dark min-h-[1.1rem]">
                                  {studentMerit}
                                </span>
                              </div>
                            </div>

                            {/* টেবিল হেডার টাইটেল */}
                            <div className="text-center font-bold text-xs my-1.5 text-primary-dark tracking-wide">
                              {t("examResults.results.subjectMarksStatement")}
                            </div>
                          </div>

                          {/* নম্বর টেবিল */}
                          <div className="my-1 flex-shrink-0 w-full overflow-x-auto print:overflow-visible">
                            <table
                              className={`w-full ${isAnnualExamType(activeExamType)
                                ? "min-w-[540px]"
                                : "min-w-[340px]"
                                } sm:min-w-0 print:min-w-0 border-collapse border border-gold-accent text-center text-xs print:text-[11px]`}
                            >
                              <thead>
                                <tr className="bg-voucher-bg font-bold text-gray-800 text-[11px] sm:text-xs">
                                  <th className="border border-gold-accent p-1.5 text-start px-2.5">
                                    {t("examResults.common.subject")}
                                  </th>

                                  {isAnnualExamType(activeExamType) && (
                                    <>
                                      <th className="border border-gold-accent p-1 w-14 whitespace-nowrap">
                                        {localizeExamName("term1", language, { short: true })}
                                      </th>
                                      <th className="border border-gold-accent p-1 w-14 whitespace-nowrap">
                                        {localizeExamName("term2", language, { short: true })}
                                      </th>
                                      <th className="border border-gold-accent p-1 w-14 whitespace-nowrap">
                                        {localizeExamName(activeExamType, language, { short: true })}
                                      </th>
                                      <th className="border border-gold-accent p-1 w-16 font-bold whitespace-nowrap">
                                        {t("examResults.results.totalMarksCol")}
                                      </th>
                                    </>
                                  )}

                                  <th className="border border-gold-accent p-1.5 w-16 font-bold whitespace-nowrap">
                                    {isAnnualExamType(activeExamType)
                                      ? t("examResults.results.obtainedMarkShort")
                                      : t("examResults.results.obtainedMarks")}
                                  </th>
                                  <th className="border border-gold-accent p-1.5 w-14 whitespace-nowrap">
                                    {t("examResults.common.grade")}
                                  </th>
                                  <th className="border border-gold-accent p-1.5 w-14 whitespace-nowrap">
                                    {t("examResults.common.gradePoint")}
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {results.length === 0 ? (
                                  <tr>
                                    <td
                                      colSpan={
                                        isAnnualExamType(activeExamType) ? 8 : 4
                                      }
                                      className="p-3 text-center border border-gold-accent"
                                    >
                                      {t("examResults.results.noMarksFound")}
                                    </td>
                                  </tr>
                                ) : (
                                  results.map((item, idx) => {
                                    const isSpoken =
                                      isSpokenEnglishSubject(item);
                                    const t1 = isSpoken
                                      ? "-"
                                      : parseExamData(
                                        item.term1 ||
                                        item["১ম সাময়িক পরীক্ষা"],
                                      );
                                    const t2 = isSpoken
                                      ? "-"
                                      : parseExamData(
                                        item.term2 ||
                                        item["২য় সাময়িক পরীক্ষা"],
                                      );
                                    const ann = parseExamData(
                                      item.annual || item["বার্ষিক পরীক্ষা"],
                                    );
                                    const subjectTotalFullMark =
                                      getSubjectTotalFullMarks(
                                        item,
                                        activeExamType,
                                      );

                                    const finalMark = getMarkForExamType(
                                      item,
                                      activeExamType,
                                    );

                                    let gradeInfo;
                                    if (isAnnualExamType(activeExamType)) {
                                      gradeInfo =
                                        getFinalSubjectGradeForAnnual(item);
                                    } else {
                                      const normalizedMark =
                                        getNormalizedMarkForGrade(
                                          item,
                                          activeExamType,
                                        );
                                      gradeInfo =
                                        calculateSubjectGrade(normalizedMark);
                                    }

                                    const formatVal = (v) => {
                                      if (isAbsentToken(v)) {
                                        return (
                                          <span className="inline-block px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[10px] sm:text-[10.5px] print:text-[9.5px] whitespace-nowrap">
                                            {t("examResults.common.absent")}
                                          </span>
                                        );
                                      }
                                      if (
                                        v === "-" ||
                                        v === undefined ||
                                        v === null
                                      )
                                        return "-";
                                      if (
                                        typeof v === "number" ||
                                        (!isNaN(parseFloat(v)) && isFinite(v))
                                      ) {
                                        return ld(v);
                                      }
                                      return v;
                                    };

                                    return (
                                      <tr
                                        key={String(
                                          item.subjectCode ||
                                          item.subjectId ||
                                          item.subjectName ||
                                          formatSubjectName(item.subject) ||
                                          item.subject ||
                                          idx,
                                        ).trim()}
                                        className="border-b border-gold-accent odd:bg-white even:bg-voucher-bg/45"
                                      >
                                        <td className="border border-gold-accent p-1.5 text-start px-2.5 font-semibold">
                                          {formatSubjectName(item.subject)}
                                        </td>

                                        {isAnnualExamType(activeExamType) && (
                                          <>
                                            <td className="border border-gold-accent p-1">
                                              {formatVal(t1)}
                                            </td>
                                            <td className="border border-gold-accent p-1">
                                              {formatVal(t2)}
                                            </td>
                                            <td className="border border-gold-accent p-1">
                                              {formatVal(ann)}
                                            </td>
                                            <td className="border border-gold-accent p-1 font-semibold">
                                              {ld(subjectTotalFullMark)}
                                            </td>
                                          </>
                                        )}

                                        <td className="border border-gold-accent p-1.5 font-bold">
                                          {formatVal(finalMark)}
                                        </td>
                                        <td
                                          className={`border border-gold-accent p-1.5 font-bold ${
                                            gradeInfo.grade === "অনুঃ"
                                              ? "text-amber-700"
                                              : gradeInfo.grade === "F"
                                                ? "text-red-600"
                                                : ""
                                          }`}
                                        >
                                          {gradeInfo.grade === "অনুঃ"
                                            ? t("examResults.common.absentShort")
                                            : gradeInfo.grade}
                                        </td>
                                        <td className="border border-gold-accent p-1.5">
                                          {gradeInfo.grade === "অনুঃ" ||
                                          gradeInfo.gpa === "-"
                                            ? "-"
                                            : ld(gradeInfo.gpa)}
                                        </td>
                                      </tr>
                                    );
                                  })
                                )}
                              </tbody>
                            </table>
                          </div>

                          {/* সামারি সেকশন */}
                          <div className="mt-1.5 border border-gold-accent bg-voucher-bg px-1.5 py-1.5 rounded-sm flex-shrink-0">
                            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 print:grid-cols-7 gap-2 md:gap-1 print:gap-1 text-center text-xs md:text-[11px] print:text-[11px] font-bold text-gray-800 items-center">
                              <div className="bg-white/70 md:bg-transparent print:bg-transparent rounded p-1 md:p-0 print:p-0">
                                <span className="block text-[10px] md:text-[9.5px] print:text-[9.5px] text-gray-600 font-normal whitespace-nowrap">
                                  {t("examResults.results.totalMarksCol")}
                                </span>
                                {ld(summary.totalFullMarks)}
                              </div>
                              <div className="bg-white/70 md:bg-transparent print:bg-transparent rounded p-1 md:p-0 print:p-0">
                                <span className="block text-[10px] md:text-[9.5px] print:text-[9.5px] text-gray-600 font-normal whitespace-nowrap">
                                  {t("examResults.results.obtainedMarks")}
                                </span>
                                <span
                                  className={
                                    summary.totalObtained === "অনুপস্থিত"
                                      ? "inline-block px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200"
                                      : ""
                                  }
                                >
                                  {summary.totalObtained === "অনুপস্থিত"
                                    ? t("examResults.common.absent")
                                    : ld(summary.totalObtained)}
                                </span>
                              </div>
                              <div className="bg-white/70 md:bg-transparent print:bg-transparent rounded p-1 md:p-0 print:p-0">
                                <span className="block text-[10px] md:text-[9.5px] print:text-[9.5px] text-gray-600 font-normal whitespace-nowrap">
                                  {t("examResults.results.averageMarks")}
                                </span>
                                {ld(summary.average)}
                              </div>
                              <div className="bg-white/70 md:bg-transparent print:bg-transparent rounded p-1 md:p-0 print:p-0">
                                <span className="block text-[10px] md:text-[9.5px] print:text-[9.5px] text-gray-600 font-normal whitespace-nowrap">
                                  {t("examResults.results.finalGrade")}
                                </span>
                                <span
                                  className={
                                    summary.grade === "অনুঃ" ||
                                    summary.grade === "অসম্পূর্ণ"
                                      ? "text-amber-700"
                                      : summary.grade === "F"
                                        ? "text-red-600"
                                        : ""
                                  }
                                >
                                  {localizeStatusCode(summary.grade, language)}
                                </span>
                              </div>
                              <div className="bg-white/70 md:bg-transparent print:bg-transparent rounded p-1 md:p-0 print:p-0">
                                <span className="block text-[10px] md:text-[9.5px] print:text-[9.5px] text-gray-600 font-normal whitespace-nowrap">
                                  {t("examResults.results.finalGpa")}
                                </span>
                                {summary.gpa === "-" ? "-" : ld(summary.gpa)}
                              </div>

                              <div className="bg-primary-dark/10 rounded-sm py-1 md:py-0.5 print:py-0.5 px-1 border border-primary-dark/20">
                                <span className="block text-[10px] md:text-[9.5px] print:text-[9.5px] text-primary-dark font-bold whitespace-nowrap">
                                  {t("examResults.common.merit")}
                                </span>
                                <span className="text-primary-dark font-black min-h-[1rem] inline-block">
                                  {studentMerit}
                                </span>
                              </div>
                              <div className="col-span-2 sm:col-span-1 md:col-span-1 print:col-span-1 bg-white/70 md:bg-transparent print:bg-transparent rounded p-1 md:p-0 print:p-0">
                                <span className="block text-[10px] md:text-[9.5px] print:text-[9.5px] text-gray-600 font-normal whitespace-nowrap">
                                  {t("examResults.common.remark")}
                                </span>
                                <span
                                  className={`whitespace-nowrap text-[11px] md:text-[10.5px] print:text-[10.5px] ${
                                    summary.status === "অনুপস্থিত" ||
                                    summary.status === "অসম্পূর্ণ"
                                      ? "text-amber-700"
                                      : summary.grade === "F"
                                        ? "text-red-600"
                                        : ""
                                  }`}
                                >
                                  {summary.status === "অনুপস্থিত" ||
                                  summary.status === "অসম্পূর্ণ"
                                    ? localizeStatusCode(summary.status, language)
                                    : localizeGradeRemark(summary.grade, language) || "-"}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* ফুটার লেআউট */}
                        <div className="mt-3 md:mt-4 print:mt-auto flex-shrink-0 pt-1.5 relative z-10">
                          <PrintSignatures
                            principalTopClass="-top-2"
                            controllerLabel={t("examResults.common.controllerSign")}
                            principalLabel={t("examResults.common.principalSign")}
                            className="flex justify-between items-end my-1 px-1 sm:px-3 print:px-3 flex-shrink-0 gap-2"
                          />
                          <PrintSocialFooter language={language} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : searchTerm ? (
        <div className="print:hidden exam-result-card text-center py-6 bg-white dark:bg-surface-card rounded-3xl p-3 sm:p-4 max-w-xl mx-auto shadow-sm border border-border-soft/70 text-primary dark:text-accent-soft font-bold text-sm sm:text-base flex flex-col items-center gap-3">
          <span className="w-12 h-12 rounded-2xl bg-surface-tint dark:bg-surface-subtle border border-border-soft flex items-center justify-center text-2xl">
            🔍
          </span>
          <span>{t("examResults.results.noResultForId")}</span>
        </div>
      ) : null}
    </div>
  );
}

export default function ResultSheetGenerator({ initialSyllabus = null }) {
  const { t } = useLanguage();
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-100 dark:bg-surface-dark text-text-body p-3 sm:p-4 md:p-6 flex items-center justify-center">
          <div className="text-center py-12 bg-white dark:bg-surface-card rounded-lg p-6 max-w-7xl mx-auto text-primary dark:text-accent-soft font-bold">
            {t("examResults.common.loading")}
          </div>
        </div>
      }
    >
      <ResultSheetGeneratorContent initialSyllabus={initialSyllabus} />
    </Suspense>
  );
}
