"use client";

import { serverRequest } from "@/lib/serverActionClient";
import Image from "next/image";
import { useState, useEffect, useCallback, useMemo, useRef, Suspense } from "react";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import { formatSubjectName } from "@/lib/subjectFormatter";
import {
  getOrderedSubjectsForClass,
  isExcludedSubjectForClass,
  sortSubjectsByClassOrder,
} from "@/lib/subjectConfig";
import {
  calculateModelTestEarnedMark,
  deduplicateSubjects,
  evaluateSemesterSummary,
  formatCleanDecimal,
  formatOrdinalRank,
  getCTMarkState,
  getFinalSubjectGradeForAnnual,
  getMarkForExamType,
  getModelTestMarkState,
  getSemesterMarkState,
  hasAnySemesterAbsence,
  isModelTestOnlyRecord,
  isSpokenEnglishSubject,
  isSubjectAbsent,
  localizeClassName,
  localizeDeptName,
  localizeExamName,
  localizeStatusCode,
  parseExamData,
  shouldExcludeSpokenEnglishForTerm,
} from "@/lib/resultCalculations";
import { useLanguage } from "@/context/LanguageContext";
import Pagination from "@/components/common/Pagination";
import PrintSignatures from "@/components/print/PrintSignatures";
import PrintSocialFooter from "@/components/print/PrintSocialFooter";
import useUrlPagination from "@/hooks/useUrlPagination";
import { toLocalizedDigits } from "@/lib/studentUtils";
import { useReactToPrint } from "react-to-print";
import { Printer, Loader2 } from "lucide-react";
import siteConfig from "@/config/siteConfig";
import CTResultPrintView, {
  CT_PAGE_STYLE,
} from "@/components/print/CTResultPrintView";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000"
).replace(/\/$/, "");

function ClassWiseResultContent({ initialData = null, initialUser = null }) {
  const { t, language, dir } = useLanguage();
  const ld = (v) => toLocalizedDigits(v, language);
  const { currentPage, currentLimit, updatePaginationParams, resetPageToFirst } =
    useUrlPagination();

  const { data: session } = authClient.useSession();
  const user = session?.user || initialUser;
  const userRoleLower = String(user?.role || "").toLowerCase();
  const isAdmin =
    userRoleLower === "admin" ||
    userRoleLower === "superadmin" ||
    userRoleLower === "super_admin";

  const assignedClasses = useMemo(
    () =>
      Array.isArray(initialData?.assignedClasses)
        ? initialData.assignedClasses
        : [],
    [initialData],
  );
  const assignedClassNames = useMemo(
    () => assignedClasses.map((c) => c.className).filter(Boolean),
    [assignedClasses],
  );
  const isUnassignedTeacher = !isAdmin && assignedClassNames.length === 0;

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const [selectedClass, setSelectedClass] = useState(() =>
    isAdmin ? "প্রথম" : assignedClassNames[0] || "",
  );
  const [notAssignedError, setNotAssignedError] = useState(false);
  const [examType, setExamType] = useState("term1");
  const [year, setYear] = useState(siteConfig.academicSession.currentBn);

  // ডায়নামিক সিলেবাস স্টেট (MongoDB syllabus কালেকশন থেকে)
  const [syllabusCategories, setSyllabusCategories] = useState(
    () => initialData?.syllabus?.categories || {},
  );
  const [syllabusMap, setSyllabusMap] = useState(
    () => initialData?.syllabus?.classSubjects || {},
  );

  useEffect(() => {
    let isMounted = true;
    const fetchSyllabus = async () => {
      try {
        const res = await serverRequest(`${API_BASE_URL}/api/syllabus`);
        if (!res.ok) {
          throw new Error(`Failed to fetch syllabus: ${res.status} ${res.statusText}`);
        }
        const data = await res.json();
        if (isMounted && data?.success && data?.classSubjects) {
          setSyllabusMap(data.classSubjects);
          if (data.categories) setSyllabusCategories(data.categories);
        }
      } catch (err) {
        console.error("Error fetching syllabus in class-wise-result:", err);
      }
    };
    fetchSyllabus();
    return () => {
      isMounted = false;
    };
  }, []);

  const [results, setResults] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [isPublished, setIsPublished] = useState(false);
  const [isCTPublished, setIsCTPublished] = useState(false);
  const [isModelTestPublished, setIsModelTestPublished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [togglingCT, setTogglingCT] = useState(false);
  const [togglingModelTest, setTogglingModelTest] = useState(false);

  const [principalSignatureSrc] = useState(siteConfig.assets.principalSignature);
  const [controllerSignatureSrc] = useState(siteConfig.assets.controllerSignature);

  // ট্যাব স্টেট: 'term' (সাময়িক ফলাফল), 'ct' (ক্লাস টেস্ট), 'modelTest' (স্বতন্ত্র মডেল টেস্ট)
  const [activeTab, setActiveTab] = useState("term");
  const isModelTestTab = activeTab === "modelTest";
  const isCombinedExam = activeTab === "term" && examType === "combined";
  const apiExamType = examType === "combined" ? "annual" : examType;
  const [fullClassResultsForPrint, setFullClassResultsForPrint] = useState([]);
  const [isPreparingCTPrint, setIsPreparingCTPrint] = useState(false);
  const ctPrintRef = useRef(null);

  const reactToPrintCT = useReactToPrint({
    contentRef: ctPrintRef,
    documentTitle: isModelTestTab
      ? `Model-Test-Result-${selectedClass}-${year}`
      : `CT-Result-${selectedClass}-${apiExamType}-${year}`,
    pageStyle: CT_PAGE_STYLE,
  });

  const fetchClassResults = useCallback(async () => {
    if (!selectedClass) return;

    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        class: selectedClass,
        year: year,
        term: apiExamType,
        tab: activeTab,
        page: isCombinedExam ? "1" : String(currentPage),
        limit: isCombinedExam ? "1000" : String(currentLimit),
      });

      const res = await serverRequest(
        `${API_BASE_URL}/api/results/class?${queryParams.toString()}`,
        {
          headers: {
            "x-user-email": userRef.current?.email || "",
            "x-user-role": userRef.current?.role || "",
          },
        },
      );

      if (res.status === 403) {
        const forbiddenData = await res.json().catch(() => ({}));
        setResults([]);
        setNotAssignedError(Boolean(forbiddenData?.notAssignedClassTeacher));
        setIsPublished(Boolean(forbiddenData?.isPublished));
        setIsCTPublished(Boolean(forbiddenData?.isCTPublished));
        setIsModelTestPublished(Boolean(forbiddenData?.isModelTestPublished));
        setTotalPages(1);
        setTotalResults(0);
        return;
      }
      setNotAssignedError(false);

      if (!res.ok) {
        throw new Error(`Failed to fetch results: ${res.status} ${res.statusText}`);
      }

      const data = await res.json();

      if (data && data.success && Array.isArray(data.data)) {
        const sorted = [...data.data].sort(
          (a, b) =>
            (parseInt(a.roll, 10) || Infinity) -
            (parseInt(b.roll, 10) || Infinity),
        );
        setResults(sorted);
        setIsPublished(Boolean(data.isPublished));
        setIsCTPublished(Boolean(data.isCTPublished));
        setIsModelTestPublished(Boolean(data.isModelTestPublished));
        setTotalPages(data.totalPages || 1);
        setTotalResults(
          data.total !== undefined
            ? data.total
            : data.totalCount || data.data.length,
        );
      } else {
        setResults([]);
        setIsPublished(Boolean(data?.isPublished));
        setIsCTPublished(Boolean(data?.isCTPublished));
        setIsModelTestPublished(Boolean(data?.isModelTestPublished));
        setTotalPages(1);
        setTotalResults(0);
      }
    } catch (error) {
      console.error("Fetch Class Results Error:", error);
      setResults([]);
      setIsPublished(false);
      setIsCTPublished(false);
      setIsModelTestPublished(false);
      setTotalPages(1);
      setTotalResults(0);
      toast.error(t("examResults.results.loadResultsError"));
    } finally {
      setLoading(false);
    }
  }, [
    selectedClass,
    year,
    apiExamType,
    isCombinedExam,
    activeTab,
    currentPage,
    currentLimit,
    t,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchClassResults();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchClassResults]);

  const handleTogglePublish = async () => {
    if (!isAdmin) {
      toast.error(t("examResults.results.adminOnlyPublish"));
      return;
    }

    setToggling(true);
    try {
      const nextStatus = !isPublished;
      let rollUpdates = [];

      if (nextStatus) {
        // ফলাফল প্রকাশের সময় ক্লাসের সকল শিক্ষার্থীর মেধা অনুযায়ী স্বয়ংক্রিয় রোল নাম্বার নির্ধারণ
        const queryParams = new URLSearchParams({
          class: selectedClass,
          year: year,
          term: apiExamType,
          page: "1",
          limit: "1000",
        });

        const resAll = await serverRequest(
          `${API_BASE_URL}/api/results/class?${queryParams.toString()}`,
          {
            headers: {
              "x-user-email": userRef.current?.email || "",
              "x-user-role": userRef.current?.role || "",
            },
          },
        );
        if (!resAll.ok) {
          throw new Error(`Failed to fetch records: ${resAll.status}`);
        }
        const dataAll = await resAll.json();
        const fullResults =
          dataAll?.success && Array.isArray(dataAll?.data) ? dataAll.data : results;

        const allCalcs = new Map();
        fullResults.forEach((s) => {
          allCalcs.set(s.studentId, getStudentCalculations(s));
        });

        const passedStudents = [];
        const failedStudents = [];
        const incompleteStudents = [];
        const absentStudents = [];

        fullResults.forEach((s) => {
          const calc = allCalcs.get(s.studentId);
          if (calc?.isAbsentAll) {
            absentStudents.push(s);
          } else if (calc?.hasFailed) {
            failedStudents.push(s);
          } else if (calc?.isPartialAbsent) {
            incompleteStudents.push(s);
          } else {
            passedStudents.push(s);
          }
        });

        // ১. উত্তীর্ণ শিক্ষার্থীদের মোট মার্ক (অবতরণ), GPA (অবতরণ) এবং পূর্ববর্তী রোল (আরোহণ) অনুযায়ী সাজানো
        passedStudents.sort((a, b) => {
          const calcA = allCalcs.get(a.studentId);
          const calcB = allCalcs.get(b.studentId);
          const markDiff = (calcB?.totalMarks || 0) - (calcA?.totalMarks || 0);
          if (markDiff !== 0) return markDiff;
          const gpaDiff = parseFloat(calcB?.gpa || 0) - parseFloat(calcA?.gpa || 0);
          if (Math.abs(gpaDiff) > 0.001) return gpaDiff;
          const rollA = parseInt(a.roll, 10) || 999999;
          const rollB = parseInt(b.roll, 10) || 999999;
          return rollA - rollB;
        });

        // ২. অনুত্তীর্ণ শিক্ষার্থীদের মোট মার্ক (অবতরণ) ও পূর্ববর্তী রোল (আরোহণ) অনুযায়ী সাজানো
        failedStudents.sort((a, b) => {
          const calcA = allCalcs.get(a.studentId);
          const calcB = allCalcs.get(b.studentId);
          const markDiff = (calcB?.totalMarks || 0) - (calcA?.totalMarks || 0);
          if (markDiff !== 0) return markDiff;
          const rollA = parseInt(a.roll, 10) || 999999;
          const rollB = parseInt(b.roll, 10) || 999999;
          return rollA - rollB;
        });

        // ২.৫ অসম্পূর্ণ (আংশিক অনুপস্থিত) শিক্ষার্থীদের মোট মার্ক (অবতরণ) ও পূর্ববর্তী রোল (আরোহণ) অনুযায়ী সাজানো
        incompleteStudents.sort((a, b) => {
          const calcA = allCalcs.get(a.studentId);
          const calcB = allCalcs.get(b.studentId);
          const markDiff = (calcB?.totalMarks || 0) - (calcA?.totalMarks || 0);
          if (markDiff !== 0) return markDiff;
          const rollA = parseInt(a.roll, 10) || 999999;
          const rollB = parseInt(b.roll, 10) || 999999;
          return rollA - rollB;
        });

        // ৩. অনুপস্থিত শিক্ষার্থীদের পূর্ববর্তী রোল (আরোহণ) অনুযায়ী সাজানো
        absentStudents.sort((a, b) => {
          const rollA = parseInt(a.roll, 10) || 999999;
          const rollB = parseInt(b.roll, 10) || 999999;
          return rollA - rollB;
        });

        let currentRoll = 1;
        passedStudents.forEach((s) => {
          rollUpdates.push({
            studentId: s.studentId,
            roll: String(currentRoll++),
          });
        });

        failedStudents.forEach((s) => {
          rollUpdates.push({
            studentId: s.studentId,
            roll: String(currentRoll++),
          });
        });

        incompleteStudents.forEach((s) => {
          rollUpdates.push({
            studentId: s.studentId,
            roll: String(currentRoll++),
          });
        });

        absentStudents.forEach((s) => {
          rollUpdates.push({
            studentId: s.studentId,
            roll: String(currentRoll++),
          });
        });
      }

      const res = await serverRequest(`${API_BASE_URL}/api/results/publish`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userRef.current?.email || "",
          "x-user-role": userRef.current?.role || "",
        },
        body: JSON.stringify({
          class: selectedClass,
          examType: apiExamType,
          year: year,
          publishTarget: "semester",
          isPublished: nextStatus,
          rollUpdates: nextStatus && rollUpdates.length > 0 ? rollUpdates : undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        setIsPublished(
          typeof data.isPublished === "boolean" ? data.isPublished : nextStatus,
        );
        if (typeof data.isCTPublished === "boolean") {
          setIsCTPublished(data.isCTPublished);
        }
        if (typeof data.isModelTestPublished === "boolean") {
          setIsModelTestPublished(data.isModelTestPublished);
        }
        toast.success(
          data.message ||
            (nextStatus
              ? t("examResults.results.semesterPublishedToast")
              : t("examResults.results.semesterUnpublishedToast")),
        );
        fetchClassResults();
      } else {
        toast.error(
          data?.message || t("examResults.results.statusChangeFailed"),
        );
      }
    } catch (error) {
      console.error("Publish toggle error:", error);
      toast.error(t("examResults.common.serverError"));
    } finally {
      setToggling(false);
    }
  };

  // স্বাধীন সিটি (CT) ফলাফল প্রকাশ / অপ্রকাশিত টগল হ্যান্ডলার
  // (শুধুমাত্র সিটি পাবলিশ ফ্ল্যাগ আপডেট করে, সাময়িক ফলাফল বা রোল স্পর্শ করে না)
  const handleToggleCTPublish = async () => {
    if (!isAdmin) {
      toast.error(t("examResults.results.adminOnlyPublish"));
      return;
    }

    setTogglingCT(true);
    try {
      const nextCTStatus = !isCTPublished;
      const res = await serverRequest(`${API_BASE_URL}/api/results/publish`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userRef.current?.email || "",
          "x-user-role": userRef.current?.role || "",
        },
        body: JSON.stringify({
          class: selectedClass,
          examType: apiExamType,
          year: year,
          publishTarget: "ct",
          isPublished: nextCTStatus,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        setIsCTPublished(
          typeof data.isCTPublished === "boolean"
            ? data.isCTPublished
            : nextCTStatus,
        );
        if (typeof data.isPublished === "boolean") {
          setIsPublished(data.isPublished);
        }
        if (typeof data.isModelTestPublished === "boolean") {
          setIsModelTestPublished(data.isModelTestPublished);
        }
        toast.success(
          data.message ||
            (nextCTStatus
              ? t("examResults.results.ctPublishedToast")
              : t("examResults.results.ctUnpublishedToast")),
        );
        fetchClassResults();
      } else {
        toast.error(
          data?.message || t("examResults.results.statusChangeFailed"),
        );
      }
    } catch (error) {
      console.error("CT Publish toggle error:", error);
      toast.error(t("examResults.common.serverError"));
    } finally {
      setTogglingCT(false);
    }
  };

  // স্বাধীন মডেল টেস্ট ফলাফল প্রকাশ / অপ্রকাশিত টগল হ্যান্ডলার
  // (শুধুমাত্র modelTest.isPublished আপডেট করে; সাময়িক বা সিটি স্পর্শ করে না)
  const handleToggleModelTestPublish = async () => {
    if (!isAdmin) {
      toast.error(t("examResults.results.adminOnlyPublish"));
      return;
    }

    setTogglingModelTest(true);
    try {
      const nextStatus = !isModelTestPublished;
      const res = await serverRequest(`${API_BASE_URL}/api/results/publish`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userRef.current?.email || "",
          "x-user-role": userRef.current?.role || "",
        },
        body: JSON.stringify({
          class: selectedClass,
          examType: "modelTest",
          year: year,
          publishTarget: "modelTest",
          isPublished: nextStatus,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        setIsModelTestPublished(
          typeof data.isModelTestPublished === "boolean"
            ? data.isModelTestPublished
            : nextStatus,
        );
        if (typeof data.isPublished === "boolean") {
          setIsPublished(data.isPublished);
        }
        if (typeof data.isCTPublished === "boolean") {
          setIsCTPublished(data.isCTPublished);
        }
        toast.success(
          data.message ||
            (nextStatus
              ? t("examResults.results.mtPublishedToast")
              : t("examResults.results.mtUnpublishedToast")),
        );
        fetchClassResults();
      } else {
        toast.error(
          data?.message || t("examResults.results.statusChangeFailed"),
        );
      }
    } catch (error) {
      console.error("Model Test Publish toggle error:", error);
      toast.error(t("examResults.common.serverError"));
    } finally {
      setTogglingModelTest(false);
    }
  };

  const getSubjectPoint = (mark) => {
    const num = typeof mark === "number" ? mark : parseFloat(mark) || 0;
    if (num >= 80) return 5.0;
    if (num >= 70) return 4.0;
    if (num >= 60) return 3.0;
    if (num >= 50) return 2.0;
    if (num >= 40) return 1.0;
    return 0.0;
  };

  const getOverallGradeFromGPA = (gpaVal) => {
    const num = parseFloat(gpaVal) || 0;
    if (num >= 5.0) return "A+";
    if (num >= 4.0) return "A";
    if (num >= 3.0) return "A-";
    if (num >= 2.0) return "B";
    if (num >= 1.0) return "C";
    return "F";
  };

  const getStudentCalculations = useCallback(
    (student) => {
      // চূড়ান্ত সমন্বিত নম্বরপত্র: ব্যক্তিগত ফলাফলের (৩য় সাময়িক) ৩-টার্ম সমন্বিত গণনার হুবহু অভিন্ন লজিক
      if (examType === "combined") {
        return evaluateSemesterSummary(
          student.allSubjects || [],
          "combined",
          selectedClass,
        );
      }

      const subjects = (student.allSubjects || []).filter(
        (sub) =>
          !isModelTestOnlyRecord(sub) &&
          !shouldExcludeSpokenEnglishForTerm(sub, examType) &&
          !isExcludedSubjectForClass(sub, selectedClass),
      );
      const totalSubs = subjects.length;

      if (totalSubs === 0) {
        return {
          totalMarks: 0,
          average: "-",
          totalGradePoints: "-",
          gpa: "-",
          grade: "অনুঃ",
          hasFailed: false,
          isAbsentAll: true,
          isPartialAbsent: false,
          hasSemesterAbsence: true,
        };
      }

      let totalMarks = 0;
      let totalPoints = 0;
      let absentSubsCount = 0;
      let validCount = 0;
      let hasFailedSub = false;

      subjects.forEach((sub) => {
        const termData = sub[examType] || {};
        const state = getSemesterMarkState(termData);
        const isAbsent = state.status === "absent" || state.status === "empty";
        const total = isAbsent ? 0 : state.total;

        if (isAbsent) {
          absentSubsCount++;
        } else if (total < 40) {
          hasFailedSub = true;
          validCount++;
          totalMarks += total;
        } else {
          validCount++;
          totalMarks += total;
          totalPoints += getSubjectPoint(total);
        }
      });

      totalMarks = Math.round(totalMarks * 100) / 100;
      const isAbsentAll = absentSubsCount === totalSubs;
      const isPartialAbsent = absentSubsCount > 0 && absentSubsCount < totalSubs;
      const average =
        validCount > 0 ? (totalMarks / validCount).toFixed(2) : "-";
      const totalGradePoints = totalPoints.toFixed(2);

      let gpa = "0.00";
      let grade = "F";

      if (isAbsentAll) {
        gpa = "-";
        grade = "অনুঃ";
      } else if (hasFailedSub) {
        gpa = "0.00";
        grade = "F";
      } else if (isPartialAbsent) {
        gpa = "-";
        grade = "অসম্পূর্ণ";
      } else {
        const calculatedGPA = Math.min(5.0, totalPoints / totalSubs);
        gpa = calculatedGPA.toFixed(2);
        grade = getOverallGradeFromGPA(calculatedGPA);
      }

      const hasSemesterAbsence = hasAnySemesterAbsence(subjects, examType);

      return {
        totalMarks,
        average,
        totalGradePoints,
        gpa,
        grade,
        hasFailed: hasFailedSub,
        isAbsentAll,
        isPartialAbsent,
        hasSemesterAbsence,
      };
    },
    [examType, selectedClass],
  );

  const studentCalculationsMap = useMemo(() => {
    const map = new Map();
    results.forEach((s) => {
      map.set(s.studentId, getStudentCalculations(s));
    });
    return map;
  }, [results, getStudentCalculations]);

  const meritRankMap = useMemo(() => {
    const rankMap = new Map();
    const passedList = results
      .filter((s) => {
        const calc = studentCalculationsMap.get(s.studentId);
        return (
          calc &&
          !calc.hasFailed &&
          !calc.isAbsentAll &&
          !calc.isPartialAbsent
        );
      })
      .sort((a, b) => {
        const calcA = studentCalculationsMap.get(a.studentId);
        const calcB = studentCalculationsMap.get(b.studentId);

        // ১ম ধাপ: মোট নম্বর (Total Marks) অনুযায়ী সর্বোচ্চ থেকে সর্বনিম্ন (অবতরণ ক্রম)
        const markDiff = (calcB?.totalMarks || 0) - (calcA?.totalMarks || 0);
        if (markDiff !== 0) return markDiff;

        // টাই-ব্রেকিং ১: GPA (অবতরণ ক্রম)
        const gpaDiff = parseFloat(calcB?.gpa || 0) - parseFloat(calcA?.gpa || 0);
        if (Math.abs(gpaDiff) > 0.001) return gpaDiff;

        // টাই-ব্রেকিং ২: পূর্ববর্তী রোল (আরোহণ ক্রম)
        const rollA = parseInt(a.roll, 10) || 999999;
        const rollB = parseInt(b.roll, 10) || 999999;
        return rollA - rollB;
      });

    passedList.forEach((student, idx) => {
      if (idx > 0) {
        const prevStudent = passedList[idx - 1];
        const prevCalc = studentCalculationsMap.get(prevStudent.studentId);
        const currCalc = studentCalculationsMap.get(student.studentId);
        // যদি মোট নম্বর সমান হয়, তবে তাদের একই মেধাস্থান হবে
        if ((currCalc?.totalMarks || 0) === (prevCalc?.totalMarks || 0)) {
          rankMap.set(student.studentId, rankMap.get(prevStudent.studentId));
        } else {
          rankMap.set(student.studentId, idx + 1);
        }
      } else {
        rankMap.set(student.studentId, 1);
      }
    });

    return rankMap;
  }, [results, studentCalculationsMap]);

  // একই মোট মার্ক পাওয়া শিক্ষার্থীদের (Tied Scores) শনাক্ত করার সেট
  const tiedMarksSet = useMemo(() => {
    const counts = {};
    results.forEach((s) => {
      const calc = studentCalculationsMap.get(s.studentId);
      if (calc && !calc.isAbsentAll && calc.totalMarks > 0) {
        counts[calc.totalMarks] = (counts[calc.totalMarks] || 0) + 1;
      }
    });
    const tied = new Set();
    Object.entries(counts).forEach(([mark, count]) => {
      if (count > 1) tied.add(Number(mark));
    });
    return tied;
  }, [results, studentCalculationsMap]);

  const totalStudents = results.length;
  let absentCount = 0;
  let incompleteCount = 0;
  let failedCount = 0;
  let passedCount = 0;

  results.forEach((student) => {
    const calc = studentCalculationsMap.get(student.studentId);
    if (!calc) return;
    if (calc.isAbsentAll) {
      absentCount++;
    } else if (calc.hasFailed) {
      failedCount++;
    } else if (calc.isPartialAbsent) {
      incompleteCount++;
    } else {
      passedCount++;
    }
  });

  const presentStudents = totalStudents - absentCount;
  const passRate =
    presentStudents > 0
      ? ((passedCount / presentStudents) * 100).toFixed(2)
      : "0.00";

  // ডেটাবেজ থেকে সেভ করা বিষয়সমূহ সেন্ট্রাল সিলেবাসের ক্রমানুসারে সাজানো
  const allSubjectsList = useMemo(() => {
    const dbSubjects = Array.from(
      new Set(
        results.flatMap((student) => {
          const subs = student.allSubjects || [];
          if (isModelTestTab) {
            return subs
              .filter((s) => {
                if (isExcludedSubjectForClass(s, selectedClass)) return false;
                const st = getModelTestMarkState(s?.modelTest);
                return st.status === "present" || st.status === "absent";
              })
              .map((s) => s.subject)
              .filter(Boolean);
          }
          return subs
            .filter(
              (s) =>
                !isModelTestOnlyRecord(s) &&
                !shouldExcludeSpokenEnglishForTerm(s, examType) &&
                !isExcludedSubjectForClass(s, selectedClass),
            )
            .map((s) => s.subject)
            .filter(Boolean);
        }),
      ),
    );
    if (dbSubjects.length > 0) {
      return sortSubjectsByClassOrder(dbSubjects, selectedClass, syllabusMap);
    }
    return getOrderedSubjectsForClass(selectedClass, syllabusMap);
  }, [results, syllabusMap, selectedClass, examType, isModelTestTab]);

  const handlePrint = () => {
    window.print();
  };

  // --- ক্লাস টেস্ট (সিটি) ও স্বতন্ত্র মডেল টেস্ট গণনা ও মেধা তালিকা লজিক ---
  const getStudentCTCalculations = useCallback(
    (student) => {
      const subjects = (student.allSubjects || []).filter((sub) => {
        if (isExcludedSubjectForClass(sub, selectedClass)) return false;
        if (isModelTestTab) {
          const st = getModelTestMarkState(sub?.modelTest);
          return st.status === "present" || st.status === "absent";
        }
        return (
          !isModelTestOnlyRecord(sub) &&
          !shouldExcludeSpokenEnglishForTerm(sub, examType)
        );
      });
      const totalSubs = subjects.length;

      if (totalSubs === 0) {
        return {
          totalCTMarks: 0,
          averageCT: "0.00",
          validCount: 0,
          isAbsentAll: true,
          isPartialAbsent: false,
          hasAnyAbsent: true,
        };
      }

      let totalCT = 0;
      let validCount = 0;
      let absentCount = 0;

      subjects.forEach((sub) => {
        const ctState = isModelTestTab
          ? getModelTestMarkState(sub.modelTest)
          : getCTMarkState(sub[examType] || {});

        if (ctState.status === "absent") {
          absentCount++;
        } else if (ctState.status === "present") {
          totalCT += ctState.mark;
          validCount++;
        }
      });

      const isAbsentAll = absentCount === totalSubs && totalSubs > 0;
      const isPartialAbsent = absentCount > 0 && absentCount < totalSubs;
      const hasAnyAbsent = absentCount > 0;
      const averageCT =
        totalSubs > 0 ? (totalCT / totalSubs).toFixed(2) : "0.00";

      return {
        totalCTMarks: totalCT,
        averageCT,
        validCount,
        isAbsentAll,
        isPartialAbsent,
        hasAnyAbsent,
      };
    },
    [examType, isModelTestTab, selectedClass],
  );

  const computeCTData = useCallback(
    (studentList = []) => {
      const calcsMap = new Map();
      studentList.forEach((s) => {
        calcsMap.set(s.studentId, getStudentCTCalculations(s));
      });

      const rankMap = new Map();
      const validStudents = studentList
        .filter((s) => {
          const calc = calcsMap.get(s.studentId);
          return (
            calc &&
            !calc.isAbsentAll &&
            !calc.hasAnyAbsent &&
            calc.totalCTMarks > 0
          );
        })
        .sort((a, b) => {
          const calcA = calcsMap.get(a.studentId);
          const calcB = calcsMap.get(b.studentId);
          const markDiff = (calcB?.totalCTMarks || 0) - (calcA?.totalCTMarks || 0);
          if (markDiff !== 0) return markDiff;
          const rollA = parseInt(a.roll, 10) || 999999;
          const rollB = parseInt(b.roll, 10) || 999999;
          return rollA - rollB;
        });

      validStudents.forEach((student, idx) => {
        if (idx > 0) {
          const prevStudent = validStudents[idx - 1];
          const prevCalc = calcsMap.get(prevStudent.studentId);
          const currCalc = calcsMap.get(student.studentId);
          if ((currCalc?.totalCTMarks || 0) === (prevCalc?.totalCTMarks || 0)) {
            rankMap.set(student.studentId, rankMap.get(prevStudent.studentId));
          } else {
            rankMap.set(student.studentId, idx + 1);
          }
        } else {
          rankMap.set(student.studentId, 1);
        }
      });

      const counts = {};
      studentList.forEach((s) => {
        const calc = calcsMap.get(s.studentId);
        if (calc && !calc.isAbsentAll && calc.totalCTMarks > 0) {
          counts[calc.totalCTMarks] = (counts[calc.totalCTMarks] || 0) + 1;
        }
      });
      const tied = new Set();
      Object.entries(counts).forEach(([mark, count]) => {
        if (count > 1) tied.add(Number(mark));
      });

      let highestMarks = 0;
      let sumTotalMarks = 0;
      let presentStudents = 0;
      let incompleteCount = 0;
      let absentCount = 0;

      studentList.forEach((s) => {
        const calc = calcsMap.get(s.studentId);
        if (calc) {
          if (calc.isAbsentAll) {
            absentCount++;
          } else {
            if (calc.isPartialAbsent) {
              incompleteCount++;
            } else {
              presentStudents++;
            }
            sumTotalMarks += calc.totalCTMarks;
            if (calc.totalCTMarks > highestMarks) {
              highestMarks = calc.totalCTMarks;
            }
          }
        }
      });

      const attendedStudents = presentStudents + incompleteCount;
      const classAverage =
        attendedStudents > 0
          ? (sumTotalMarks / attendedStudents).toFixed(2)
          : "0.00";

      return {
        calcsMap,
        rankMap,
        tied,
        stats: {
          totalStudents: studentList.length,
          presentStudents,
          incompleteCount,
          absentCount,
          highestMarks,
          classAverage,
        },
      };
    },
    [getStudentCTCalculations],
  );

  const activeCTData = useMemo(() => {
    return computeCTData(results);
  }, [results, computeCTData]);

  const printCTData = useMemo(() => {
    const targetList =
      fullClassResultsForPrint.length > 0
        ? fullClassResultsForPrint
        : results;
    return computeCTData(targetList);
  }, [fullClassResultsForPrint, results, computeCTData]);

  // সিটি রেজাল্ট শিট প্রিন্ট হ্যান্ডলার (পেজিনেশন বাইপাস সহ)
  const handleCTPrintClick = async () => {
    if (results.length === 0) {
      toast.error(t("examResults.results.nothingToPrint"));
      return;
    }

    if (totalResults <= results.length) {
      setFullClassResultsForPrint(results);
      setTimeout(() => {
        reactToPrintCT();
      }, 50);
      return;
    }

    setIsPreparingCTPrint(true);
    try {
      const queryParams = new URLSearchParams({
        class: selectedClass,
        year: year,
        term: apiExamType,
        tab: isModelTestTab ? "modelTest" : "ct",
        page: "1",
        limit: "1000",
      });

      const res = await serverRequest(
        `${API_BASE_URL}/api/results/class?${queryParams.toString()}`,
        {
          headers: {
            "x-user-email": userRef.current?.email || "",
            "x-user-role": userRef.current?.role || "",
          },
        },
      );

      if (!res.ok) {
        throw new Error(`Failed to fetch records: ${res.status}`);
      }

      const data = await res.json();
      if (data?.success && Array.isArray(data.data)) {
        const sorted = [...data.data].sort(
          (a, b) =>
            (parseInt(a.roll, 10) || Infinity) -
            (parseInt(b.roll, 10) || Infinity),
        );
        setFullClassResultsForPrint(sorted);
      } else {
        setFullClassResultsForPrint(results);
      }
    } catch (err) {
      console.error("Error fetching full class records for print:", err);
      setFullClassResultsForPrint(results);
    } finally {
      setIsPreparingCTPrint(false);
      setTimeout(() => {
        reactToPrintCT();
      }, 100);
    }
  };

  return (
    <>
      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 10mm;
          }
          html,
          body {
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: var(--color-surface-card) !important;
            color: var(--color-text-body) !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
          }
          .print-only {
            display: block !important;
          }
          .print-container {
            padding: 0 !important;
            margin: 0 !important;
            box-shadow: none !important;
            border: none !important;
            max-width: 100% !important;
            width: 100% !important;
            position: relative !important;
          }
          .overflow-x-auto {
            overflow: visible !important;
            width: 100% !important;
          }
          *::-webkit-scrollbar {
            display: none !important;
            width: 0 !important;
            height: 0 !important;
          }
          .watermark-wrapper {
            position: fixed !important;
            top: 50% !important;
            left: 50% !important;
            transform: translate(-50%, -50%) !important;
            margin: 0 !important;
            z-index: 0 !important;
            opacity: 0.06 !important;
            pointer-events: none !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: 480px !important;
            height: 480px !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .main-result-table {
            width: 100% !important;
            min-width: 100% !important;
            font-size: 9px !important;
            border-collapse: collapse !important;
            background: transparent !important;
            page-break-inside: auto !important;
          }
          .main-result-table thead {
            display: table-header-group !important;
          }
          .main-result-table tfoot {
            display: table-footer-group !important;
          }
          .main-result-table tr {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .main-result-table th,
          .main-result-table td {
            border: 1px solid var(--color-text-muted) !important;
            padding: 3.5px 2px !important;
          }
          .main-result-table thead th {
            background-color: var(--color-primary-dark) !important;
            color: var(--color-highlight-yellow) !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .tied-row,
          .tied-row td {
            background-color: var(--color-surface-tint) !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .failed-subject-cell,
          .tied-row td.failed-subject-cell,
          .main-result-table td.failed-subject-cell {
            background-color: var(--color-surface-tint) !important;
            color: var(--color-danger) !important;
            font-weight: 700 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .absent-subject-cell,
          .tied-row td.absent-subject-cell,
          .main-result-table td.absent-subject-cell {
            background-color: #FEF3C7 !important;
            color: #B45309 !important;
            font-weight: 700 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .grading-box-container {
            width: 7.5rem !important;
            height: 7.5rem !important;
            flex-shrink: 0 !important;
            display: flex !important;
            justify-content: flex-end !important;
          }
          .grading-box-table {
            width: 7.5rem !important;
            height: 7.5rem !important;
            table-layout: fixed !important;
            border-collapse: collapse !important;
            background-color: var(--color-surface-card) !important;
            border: 1px solid var(--color-text-muted) !important;
            font-size: 7px !important;
            line-height: 1 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .grading-box-table th,
          .grading-box-table td {
            padding: 0 1px !important;
            text-align: center !important;
            vertical-align: middle !important;
            font-size: 7px !important;
            line-height: 1 !important;
          }
          .grading-box-table th {
            background-color: var(--color-surface-subtle) !important;
            color: var(--color-text-body) !important;
            border: 1px solid var(--color-text-muted) !important;
            font-weight: 700 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .grading-box-table td {
            background-color: var(--color-surface-card) !important;
            color: var(--color-surface-dark-elevated) !important;
            border: 1px solid var(--color-text-muted) !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .grading-box-table td.grading-fail {
            color: rgba(220, 38, 38, 0.3) !important;
            font-weight: 700 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .grade-f {
            color: rgba(220, 38, 38, 0.3) !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .grade-incomplete {
            color: #B45309 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .print-page-break-avoid {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .header-logo-container {
            width: 7.5rem !important;
            height: 7.5rem !important;
            flex-shrink: 0 !important;
          }
          .signature-controller,
          .signature-principal {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            image-rendering: -webkit-optimize-contrast !important;
            image-rendering: crisp-edges !important;
          }
          .print-result-wrapper {
            display: flex !important;
            flex-direction: column !important;
            min-height: 185mm !important;
            position: relative !important;
          }
          .print-footer-container {
            margin-top: auto !important;
            display: block !important;
            width: 100% !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .print-social-info {
            display: block !important;
            visibility: visible !important;
            width: 100% !important;
            padding-top: 4px !important;
            border-top: 1px solid var(--color-border-soft) !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .print-social-info span {
            display: inline-flex !important;
            align-items: center !important;
            color: var(--color-text-body) !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .print-social-info svg {
            display: inline-block !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
        .failed-subject-cell,
        .tied-row td.failed-subject-cell,
        .main-result-table td.failed-subject-cell {
          background-color: var(--color-surface-tint) !important;
          color: var(--color-danger) !important;
          font-weight: 700 !important;
        }
        .absent-subject-cell,
        .tied-row td.absent-subject-cell,
        .main-result-table td.absent-subject-cell {
          background-color: #FEF3C7 !important;
          color: #B45309 !important;
          font-weight: 700 !important;
        }
        .dark .absent-subject-cell,
        .dark .tied-row td.absent-subject-cell,
        .dark .main-result-table td.absent-subject-cell {
          background-color: rgba(120, 53, 15, 0.45) !important;
          color: #FCD34D !important;
        }
      `}</style>

      <div dir={dir} className="exam-result-page p-1 sm:p-6 bg-slate-50 dark:bg-surface-dark min-h-screen transition-colors">
        <div className="exam-result-card max-w-7xl mx-auto bg-white dark:bg-surface-card rounded-2xl shadow-sm border border-slate-200/80 dark:border-border-soft p-5 sm:p-7 relative print-container">
          {/* ট্যাব সুইচ বার (সাময়িক ফলাফল, ক্লাস টেস্ট এবং স্বতন্ত্র মডেল টেস্ট) */}
          <div className="flex flex-wrap items-center gap-2 mb-5 p-1 bg-slate-100/90 dark:bg-surface-subtle rounded-xl border border-slate-200/80 dark:border-border-soft w-fit no-print">
            <button
              type="button"
              onClick={() => setActiveTab("term")}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                activeTab === "term"
                  ? "bg-primary-dark text-amber-300 shadow-sm"
                  : "text-slate-600 dark:text-text-muted hover:text-slate-900 dark:hover:text-text-body hover:bg-white/60 dark:hover:bg-surface-card"
              }`}
            >
              <span>📄</span>
              <span>{t("examResults.results.tabTerm")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (examType === "combined") {
                  setExamType("annual");
                }
                setActiveTab("ct");
              }}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                activeTab === "ct"
                  ? "bg-primary text-white shadow-sm"
                  : "text-slate-600 dark:text-text-muted hover:text-slate-900 dark:hover:text-text-body hover:bg-white/60 dark:hover:bg-surface-card"
              }`}
            >
              <span>📝</span>
              <span>{t("examResults.results.tabCT")}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("modelTest")}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                activeTab === "modelTest"
                  ? "bg-mt-primary text-mt-badge-text shadow-sm"
                  : "text-slate-600 dark:text-text-muted hover:text-slate-900 dark:hover:text-text-body hover:bg-white/60 dark:hover:bg-surface-card"
              }`}
            >
              <span>📋</span>
              <span>{t("examResults.results.tabModelTest")}</span>
            </button>
          </div>

          <div className="border-b border-slate-100 dark:border-border-soft pb-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-primary-dark dark:text-accent-soft">
                  {activeTab === "modelTest"
                    ? t("examResults.results.classWiseTitleMT")
                    : activeTab === "ct"
                      ? t("examResults.results.classWiseTitleCT")
                      : isCombinedExam
                        ? t("examResults.results.classWiseTitleCombined")
                        : t("examResults.results.classWiseTitleTerm")}
                </h1>
                {activeTab === "modelTest" ? (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                      isModelTestPublished
                        ? "bg-mt-surface text-mt-primary border-mt-border-soft dark:text-amber-200"
                        : "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700"
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isModelTestPublished ? "bg-mt-primary dark:bg-amber-300" : "bg-amber-500"
                      }`}
                    ></span>
                    {t("examResults.results.statusMTLabel")}{" "}
                    {isModelTestPublished
                      ? t("examResults.common.published")
                      : t("examResults.common.unpublished")}
                  </span>
                ) : (
                  <>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                        isPublished
                          ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800"
                          : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isPublished ? "bg-emerald-500" : "bg-rose-500"
                        }`}
                      ></span>
                      {t("examResults.results.statusSemesterLabel")}{" "}
                      {isPublished
                        ? t("examResults.common.published")
                        : t("examResults.common.unpublished")}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                        isCTPublished
                          ? "bg-surface-tint dark:bg-surface-subtle text-primary dark:text-accent-soft border-border-soft"
                          : "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isCTPublished ? "bg-accent" : "bg-amber-500"
                        }`}
                      ></span>
                      {t("examResults.results.statusCTLabel")}{" "}
                      {isCTPublished
                        ? t("examResults.common.published")
                        : t("examResults.common.unpublished")}
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-text-muted mt-1">
                {activeTab === "modelTest"
                  ? t("examResults.results.classWiseDescMT")
                  : activeTab === "ct"
                    ? t("examResults.results.classWiseDescCT")
                    : isCombinedExam
                      ? t("examResults.results.classWiseDescCombined")
                      : t("examResults.results.classWiseDescTerm")}
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {isAdmin && activeTab === "modelTest" && (
                <button
                  type="button"
                  onClick={handleToggleModelTestPublish}
                  disabled={togglingModelTest || loading}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold shadow-sm transition-all duration-200 cursor-pointer disabled:opacity-50 flex items-center gap-1.5 ${
                    isModelTestPublished
                      ? "bg-rose-600 hover:bg-rose-700 text-white border border-rose-700"
                      : "bg-mt-primary hover:bg-mt-dark text-mt-badge-text border border-mt-dark"
                  }`}
                >
                  {togglingModelTest ? (
                    <>
                      <span className="inline-block animate-spin">⏳</span>
                      {t("examResults.common.updating")}
                    </>
                  ) : isModelTestPublished ? (
                    <>
                      <span>🚫</span>
                      {t("examResults.results.unpublishMT")}
                    </>
                  ) : (
                    <>
                      <span>📢</span>
                      {t("examResults.results.publishMT")}
                    </>
                  )}
                </button>
              )}

              {isAdmin && activeTab !== "modelTest" && (
                <>
                  <button
                    type="button"
                    onClick={handleToggleCTPublish}
                    disabled={togglingCT || toggling || loading}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold shadow-sm transition-all duration-200 cursor-pointer disabled:opacity-50 flex items-center gap-1.5 ${
                      isCTPublished
                        ? "bg-amber-600 hover:bg-amber-700 text-white border border-amber-700"
                        : "bg-primary hover:bg-primary-hover text-white border border-primary-dark"
                    }`}
                  >
                    {togglingCT ? (
                      <>
                        <span className="inline-block animate-spin">⏳</span>
                        {t("examResults.common.updating")}
                      </>
                    ) : isCTPublished ? (
                      <>
                        <span>🚫</span>
                        {t("examResults.results.unpublishCT")}
                      </>
                    ) : (
                      <>
                        <span>📢</span>
                        {t("examResults.results.publishCT")}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleTogglePublish}
                    disabled={toggling || togglingCT || loading}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold shadow-sm transition-all duration-200 cursor-pointer disabled:opacity-50 flex items-center gap-1.5 ${
                      isPublished
                        ? "bg-rose-600 hover:bg-rose-700 text-white border border-rose-700"
                        : "bg-primary-dark hover:bg-primary text-amber-300 border border-primary"
                    }`}
                  >
                    {toggling ? (
                      <>
                        <span className="inline-block animate-spin">⏳</span>
                        {t("examResults.common.updating")}
                      </>
                    ) : isPublished ? (
                      <>
                        <span>🚫</span>
                        {t("examResults.results.unpublishSemester")}
                      </>
                    ) : (
                      <>
                        <span>📢</span>
                        {t("examResults.results.publishSemester")}
                      </>
                    )}
                  </button>
                </>
              )}

              {activeTab === "term" && results.length > 0 && (
                <button
                  onClick={handlePrint}
                  className="inline-flex items-center justify-center gap-2 bg-primary-dark hover:bg-primary text-amber-300 px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  🖨️ {t("examResults.common.print")}
                </button>
              )}

              {(activeTab === "ct" || activeTab === "modelTest") &&
                results.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCTPrintClick}
                    disabled={isPreparingCTPrint}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-60 ${
                      isModelTestTab
                        ? "bg-mt-primary hover:bg-mt-dark text-mt-badge-text"
                        : "bg-primary hover:bg-primary-hover text-white"
                    }`}
                  >
                    {isPreparingCTPrint ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{t("examResults.common.preparingPrint")}</span>
                      </>
                    ) : (
                      <>
                        <Printer className="w-4 h-4" />
                        <span>
                          {isModelTestTab
                            ? t("examResults.results.printMT")
                            : t("examResults.results.printCT")}
                        </span>
                      </>
                    )}
                  </button>
                )}
            </div>
          </div>

          <div className="exam-result-panel grid grid-cols-1 sm:grid-cols-3 gap-4 bg-surface-tint/60 dark:bg-surface-subtle p-4 rounded-xl border border-border-soft mb-6 no-print">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-text-body mb-1.5">
                {t("examResults.common.class")}
              </label>
              <select
                value={selectedClass}
                disabled={isUnassignedTeacher}
                onChange={(e) => {
                  setSelectedClass(e.target.value);
                  resetPageToFirst();
                }}
                className="exam-result-input w-full bg-white dark:bg-surface-card border border-slate-300 dark:border-border-soft text-slate-800 dark:text-text-body text-xs sm:text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-accent focus:outline-none disabled:opacity-60"
              >
                {!isAdmin ? (
                  assignedClassNames.length > 0 ? (
                    assignedClassNames.map((cls) => (
                      <option key={cls} value={cls}>
                        {localizeClassName(cls, language)} (অ্যাসাইনকৃত শ্রেণি)
                      </option>
                    ))
                  ) : (
                    <option value="">কোনো শ্রেণি অ্যাসাইন করা নেই</option>
                  )
                ) : Object.keys(syllabusCategories).length > 0 ? (
                  Object.entries(syllabusCategories).map(([dept, classes]) => (
                    <optgroup key={dept} label={`-- ${localizeDeptName(dept, language)} --`}>
                      {classes.map((cls) => (
                        <option key={cls} value={cls}>
                          {localizeClassName(cls, language)}
                        </option>
                      ))}
                    </optgroup>
                  ))
                ) : (
                  <>
                    <optgroup label={`-- ${localizeDeptName("প্রি-হিফজ", language)} --`}>
                      <option value="কায়দা/আমপারা">{localizeClassName("কায়দা/আমপারা", language)}</option>
                      <option value="নাজেরা">{localizeClassName("নাজেরা", language)}</option>
                    </optgroup>
                    <optgroup label={`-- ${localizeDeptName("হিফজ", language)} --`}>
                      <option value="সবক">{localizeClassName("সবক", language)}</option>
                      <option value="শুনানি">{localizeClassName("শুনানি", language)}</option>
                    </optgroup>
                    <optgroup label={`-- ${localizeDeptName("প্রাক-প্রাথমিক", language)} --`}>
                      <option value="প্লে">{localizeClassName("প্লে", language)}</option>
                      <option value="নার্সারি">{localizeClassName("নার্সারি", language)}</option>
                    </optgroup>
                    <optgroup label={`-- ${localizeDeptName("প্রাথমিক", language)} --`}>
                      <option value="প্রথম">{localizeClassName("প্রথম", language)}</option>
                      <option value="দ্বিতীয়">{localizeClassName("দ্বিতীয়", language)}</option>
                      <option value="তৃতীয়">{localizeClassName("তৃতীয়", language)}</option>
                      <option value="চতুর্থ">{localizeClassName("চতুর্থ", language)}</option>
                      <option value="পঞ্চম">{localizeClassName("পঞ্চম", language)}</option>
                    </optgroup>
                    <optgroup label={`-- ${localizeDeptName("মাধ্যমিক", language)} --`}>
                      <option value="ষষ্ঠ">{localizeClassName("ষষ্ঠ", language)}</option>
                      <option value="সপ্তম">{localizeClassName("সপ্তম", language)}</option>
                      <option value="অষ্টম">{localizeClassName("অষ্টম", language)}</option>
                      <option value="নবম">{localizeClassName("নবম", language)}</option>
                      <option value="দশম">{localizeClassName("দশম", language)}</option>
                    </optgroup>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-text-body mb-1.5">
                {t("examResults.common.examType")}
              </label>
              {isModelTestTab ? (
                <div className="w-full bg-mt-surface border border-mt-border-soft text-mt-primary dark:text-amber-200 text-xs sm:text-sm font-bold rounded-lg p-2.5">
                  {t("examResults.common.modelTestStandaloneFull")}
                </div>
              ) : (
                <select
                  value={examType}
                  onChange={(e) => {
                    setExamType(e.target.value);
                    resetPageToFirst();
                  }}
                  className="exam-result-input w-full bg-white dark:bg-surface-card border border-slate-300 dark:border-border-soft text-slate-800 dark:text-text-body text-xs sm:text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-accent focus:outline-none"
                >
                  <option value="term1">{t("examResults.common.firstTerm")}</option>
                  <option value="term2">{t("examResults.common.secondTerm")}</option>
                  <option value="annual">{t("examResults.common.thirdTerm")}</option>
                  {activeTab === "term" && (
                    <option value="combined">
                      {t("examResults.common.finalCombinedMarksheet")}
                    </option>
                  )}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-text-body mb-1.5">
                {t("examResults.common.sessionYear")}
              </label>
              <input
                type="text"
                value={year}
                onChange={(e) => {
                  setYear(e.target.value);
                  resetPageToFirst();
                }}
                className="exam-result-input w-full bg-white dark:bg-surface-card border border-slate-300 dark:border-border-soft text-slate-800 dark:text-text-body text-xs sm:text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-accent focus:outline-none"
              />
            </div>
          </div>

          {(isUnassignedTeacher || notAssignedError) && !isAdmin ? (
            <div className="py-16 px-6 text-center bg-slate-50 dark:bg-surface-subtle rounded-2xl border border-border-soft text-slate-700 dark:text-text-body max-w-xl mx-auto my-8 shadow-xs no-print">
              <h3 className="text-lg font-black text-primary dark:text-accent-soft mb-2">
                শ্রেণি শিক্ষক হিসেবে অ্যাসাইনকৃত নন
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-text-muted leading-relaxed">
                শুধুমাত্র নির্ধারিত শ্রেণি শিক্ষক (Class Teacher) তাঁর অ্যাসাইনকৃত শ্রেণির প্রকাশিত ফলাফল দেখতে ও প্রিন্ট করতে পারবেন। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।
              </p>
            </div>
          ) : !isAdmin &&
          !loading &&
          ((activeTab === "term" && !isPublished) ||
            (activeTab === "ct" && !isCTPublished) ||
            (activeTab === "modelTest" && !isModelTestPublished)) ? (
            <div className="py-16 px-6 text-center bg-amber-50/60 dark:bg-amber-950/30 rounded-2xl border border-amber-200 dark:border-amber-800 text-slate-700 dark:text-text-body max-w-xl mx-auto my-8 shadow-sm no-print">
              <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                🔒
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-text-body mb-2">
                {activeTab === "modelTest"
                  ? t("examResults.results.unpublishedTitleMT")
                  : activeTab === "ct"
                    ? t("examResults.results.unpublishedTitleCT")
                    : t("examResults.results.unpublishedTitleTerm")}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-text-muted leading-relaxed">
                {t("examResults.results.unpublishedNoticeBody", {
                  cls: localizeClassName(selectedClass, language),
                  exam:
                    activeTab === "modelTest"
                      ? t("examResults.common.modelTest")
                      : `${localizeExamName(examType, language)} ${
                          activeTab === "ct"
                            ? t("examResults.common.classTestShort")
                            : ""
                        }`.trim(),
                })}
              </p>
            </div>
          ) : loading ? (
            <div className="py-12 text-center text-slate-500 dark:text-text-muted text-sm">
              {t("examResults.results.preparingResults")}
            </div>
          ) : results.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 dark:bg-surface-subtle rounded-xl border border-dashed border-slate-200 dark:border-border-soft text-slate-500 dark:text-text-muted text-sm">
              {t("examResults.results.noRecordsInClass")}
            </div>
          ) : (
            <div className="relative">
              {activeTab === "ct" || activeTab === "modelTest" ? (
                <div>
                  {isAdmin &&
                    ((activeTab === "ct" && !isCTPublished) ||
                      (activeTab === "modelTest" && !isModelTestPublished)) && (
                      <div className="bg-amber-100/70 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-lg p-3 text-xs text-amber-900 dark:text-amber-200 font-bold flex items-center gap-2 mb-4 no-print">
                        <span>⚠️</span>
                        {isModelTestTab
                          ? t("examResults.results.adminPreviewMT")
                          : t("examResults.results.adminPreviewCT")}
                      </div>
                    )}
                  {/* মোবাইল ভিউ (স্ক্রিন অনলি) */}
                  <div className="block sm:hidden divide-y divide-slate-200 dark:divide-border-soft bg-white/90 dark:bg-surface-card no-print relative z-10">
                    {results.map((student) => {
                      const calc =
                        activeCTData.calcsMap.get(student.studentId) || {
                          totalCTMarks: 0,
                          averageCT: "0.00",
                          isAbsentAll: true,
                        };
                      const merit =
                        calc.isAbsentAll || calc.hasAnyAbsent
                          ? ""
                          : formatOrdinalRank(
                              activeCTData.rankMap.get(student.studentId),
                              language,
                            );
                      const isTied =
                        !calc.isAbsentAll &&
                        calc.totalCTMarks > 0 &&
                        activeCTData.tied.has(calc.totalCTMarks);

                      return (
                        <div
                          key={student.studentId}
                          className={`p-4 space-y-3 ${
                            isTied
                              ? "bg-surface-tint/60 dark:bg-surface-tint/30 border-s-4 border-accent"
                              : ""
                          }`}
                        >
                          <div className="flex justify-between items-center bg-slate-50 dark:bg-surface-subtle p-2.5 rounded-lg border border-slate-200 dark:border-border-soft">
                            <div className="flex items-center gap-2">
                              <span className="bg-primary-dark text-amber-300 font-bold px-2 py-0.5 rounded text-xs">
                                {t("examResults.common.roll")}:{" "}
                                {student.roll
                                  ? ld(student.roll)
                                  : t("examResults.common.na")}
                              </span>
                              <span className="font-mono font-bold text-slate-700 dark:text-text-body text-xs">
                                {t("examResults.common.id")}: {ld(student.studentId)}
                              </span>
                            </div>
                            <div className="text-end">
                              <span className="text-[10px] text-slate-500 dark:text-text-muted block leading-tight">
                                {isModelTestTab
                                  ? t("examResults.results.modelTestMerit")
                                  : t("examResults.results.ctMerit")}
                              </span>
                              <span className="font-extrabold text-primary-dark dark:text-accent-soft text-sm">
                                {merit}
                              </span>
                            </div>
                          </div>

                          <div>
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-text-muted block">
                              {t("examResults.common.studentName")}
                            </span>
                            <h4 className="font-bold text-slate-800 dark:text-text-body text-sm">
                              {student.studentName || t("examResults.common.na")}
                            </h4>
                          </div>

                          <div>
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-text-muted block mb-1.5">
                              {isModelTestTab
                                ? t("examResults.results.subjectWiseMTMarks")
                                : t("examResults.results.subjectWiseCTMarks")}
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {allSubjectsList.map((subjName, idx) => {
                                const matchedSub = student.allSubjects?.find(
                                  (s) => s.subject === subjName,
                                );
                                const ctState = isModelTestTab
                                  ? getModelTestMarkState(matchedSub?.modelTest)
                                  : getCTMarkState(matchedSub?.[examType] || {});
                                const isAbsent = ctState.status === "absent";

                                return (
                                  <span
                                    key={idx}
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs border ${
                                      isAbsent
                                        ? "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-700/60 font-bold"
                                        : "bg-slate-100 dark:bg-surface-subtle text-slate-800 dark:text-text-body border-slate-200/60 dark:border-border-soft font-semibold"
                                    }`}
                                  >
                                    <span className="font-semibold">
                                      {formatSubjectName(subjName)}:
                                    </span>
                                    <span>
                                      {isAbsent
                                        ? t("examResults.common.absentShort")
                                        : ctState.status === "present"
                                          ? ld(ctState.mark)
                                          : "-"}
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          <div
                            className={`grid ${
                              isModelTestTab ? "grid-cols-3" : "grid-cols-2"
                            } gap-2 pt-2 border-t border-slate-100 dark:border-border-soft text-center text-xs`}
                          >
                            <div className="bg-slate-50 dark:bg-surface-subtle p-1.5 rounded">
                              <span className="text-[10px] text-slate-500 dark:text-text-muted block">
                                {isModelTestTab
                                  ? t("examResults.results.obtainedMarks")
                                  : t("examResults.results.totalCTMarks")}
                              </span>
                              <span
                                className={`font-bold ${
                                  calc.isAbsentAll
                                    ? "text-amber-700 dark:text-amber-300"
                                    : "text-slate-800 dark:text-text-body"
                                }`}
                              >
                                {calc.isAbsentAll
                                  ? t("examResults.common.absentShort")
                                  : ld(formatCleanDecimal(calc.totalCTMarks))}
                              </span>
                            </div>
                            {isModelTestTab && (
                              <div className="bg-slate-50 dark:bg-surface-subtle p-1.5 rounded">
                                <span className="text-[10px] text-slate-500 dark:text-text-muted block">
                                  {t("examResults.results.earnedMarks")}
                                </span>
                                <span className="font-bold text-primary-dark dark:text-accent-soft">
                                  {calc.isAbsentAll
                                    ? "-"
                                    : ld(
                                        formatCleanDecimal(
                                          calculateModelTestEarnedMark(
                                            calc.totalCTMarks,
                                          ),
                                        ),
                                      )}
                                </span>
                              </div>
                            )}
                            <div className="bg-slate-50 dark:bg-surface-subtle p-1.5 rounded">
                              <span className="text-[10px] text-slate-500 dark:text-text-muted block">
                                {isModelTestTab
                                  ? t("examResults.results.mtAverage")
                                  : t("examResults.results.ctAverage")}
                              </span>
                              <span className="font-bold text-slate-800 dark:text-text-body">
                                {calc.isAbsentAll ? "-" : ld(calc.averageCT)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* ডেস্কটপ ভিউ */}
                  <div className="hidden sm:block overflow-x-auto relative z-10">
                    <table className="w-full text-center border-collapse text-[11px] sm:text-xs">
                      <thead>
                        <tr
                          className={
                            isModelTestTab
                              ? "bg-mt-primary text-mt-badge-text"
                              : "bg-primary text-white"
                          }
                        >
                          <th className="p-2 border border-primary-dark/40 font-bold text-center w-12">
                            {t("examResults.common.roll")}
                          </th>
                          <th className="p-2 border border-primary-dark/40 font-bold text-center w-16">
                            {t("examResults.common.id")}
                          </th>
                          <th className="p-2 border border-primary-dark/40 font-bold text-start min-w-[130px] px-3">
                            {t("examResults.common.studentName")}
                          </th>

                          {allSubjectsList.map((subjectName, i) => (
                            <th
                              key={i}
                              className="p-1.5 border border-primary-dark/40 font-bold text-center whitespace-nowrap min-w-[50px]"
                            >
                              {formatSubjectName(subjectName)}
                            </th>
                          ))}

                          <th className="p-2 border border-primary-dark/40 font-bold text-center whitespace-nowrap w-20">
                            {isModelTestTab
                              ? t("examResults.results.obtainedMarks")
                              : t("examResults.results.totalMarksCol")}
                          </th>
                          {isModelTestTab && (
                            <th className="p-2 border border-primary-dark/40 font-bold text-center whitespace-nowrap w-20">
                              {t("examResults.results.earnedMarks")}
                            </th>
                          )}
                          <th className="p-2 border border-primary-dark/40 font-bold text-center whitespace-nowrap w-16">
                            {t("examResults.common.average")}
                          </th>
                          <th className="p-2 border border-primary-dark/40 font-bold text-center whitespace-nowrap w-20">
                            {isModelTestTab
                              ? t("examResults.common.merit")
                              : t("examResults.results.ctMeritShort")}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white/95 dark:bg-surface-card">
                        {results.map((student) => {
                          const calc =
                            activeCTData.calcsMap.get(student.studentId) || {
                              totalCTMarks: 0,
                              averageCT: "0.00",
                              isAbsentAll: true,
                            };
                          const merit =
                            calc.isAbsentAll || calc.hasAnyAbsent
                              ? ""
                              : formatOrdinalRank(
                                  activeCTData.rankMap.get(student.studentId),
                                  language,
                                );
                          const isTied =
                            !calc.isAbsentAll &&
                            calc.totalCTMarks > 0 &&
                            activeCTData.tied.has(calc.totalCTMarks);

                          return (
                            <tr
                              key={student.studentId}
                              className={`border-b border-slate-200 dark:border-border-soft transition-colors ${
                                isTied
                                  ? "bg-surface-tint/60 dark:bg-surface-tint/30 font-medium"
                                  : "hover:bg-slate-50 dark:hover:bg-surface-subtle bg-white/90 dark:bg-surface-card"
                              }`}
                            >
                              <td className="p-2 border border-slate-300 dark:border-border-soft/70 font-bold text-slate-700 dark:text-text-body text-center">
                                {student.roll
                                  ? ld(student.roll)
                                  : t("examResults.common.na")}
                              </td>
                              <td className="p-2 border border-slate-300 dark:border-border-soft/70 font-mono font-bold text-slate-800 dark:text-text-body text-center">
                                {ld(student.studentId)}
                              </td>
                              <td className="p-2 border border-slate-300 dark:border-border-soft/70 font-bold text-slate-900 dark:text-text-body text-start px-3 whitespace-nowrap">
                                {student.studentName || t("examResults.common.na")}
                              </td>

                              {allSubjectsList.map((subjName, idx) => {
                                const matchedSub = student.allSubjects?.find(
                                  (s) => s.subject === subjName,
                                );
                                if (!matchedSub) {
                                  return (
                                    <td
                                      key={idx}
                                      className="p-1.5 border border-slate-300 dark:border-border-soft/70 text-center text-slate-400"
                                    >
                                      -
                                    </td>
                                  );
                                }

                                const ctState = isModelTestTab
                                  ? getModelTestMarkState(matchedSub.modelTest)
                                  : getCTMarkState(matchedSub[examType] || {});

                                if (ctState.status === "absent") {
                                  return (
                                    <td
                                      key={idx}
                                      className="p-1.5 border border-slate-300 dark:border-border-soft/70 text-center font-bold text-amber-800 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/50"
                                    >
                                      {t("examResults.common.absentShort")}
                                    </td>
                                  );
                                }

                                if (ctState.status === "empty") {
                                  return (
                                    <td
                                      key={idx}
                                      className="p-1.5 border border-slate-300 dark:border-border-soft/70 text-center text-slate-400"
                                    >
                                      -
                                    </td>
                                  );
                                }

                                return (
                                  <td
                                    key={idx}
                                    className="p-1.5 border border-slate-300 dark:border-border-soft/70 text-center font-bold text-slate-800 dark:text-text-body"
                                  >
                                    {ld(ctState.mark)}
                                  </td>
                                );
                              })}

                              <td
                                className={`p-2 border border-slate-300 dark:border-border-soft/70 font-extrabold text-center bg-slate-50/50 dark:bg-surface-subtle ${
                                  calc.isAbsentAll
                                    ? "text-amber-700 dark:text-amber-300"
                                    : "text-slate-900 dark:text-text-body"
                                }`}
                              >
                                {calc.isAbsentAll
                                  ? t("examResults.common.absentShort")
                                  : ld(formatCleanDecimal(calc.totalCTMarks))}
                              </td>
                              {isModelTestTab && (
                                <td className="p-2 border border-slate-300 dark:border-border-soft/70 font-extrabold text-center text-primary-dark dark:text-accent-soft bg-slate-50/50 dark:bg-surface-subtle">
                                  {calc.isAbsentAll
                                    ? "-"
                                    : ld(
                                        formatCleanDecimal(
                                          calculateModelTestEarnedMark(
                                            calc.totalCTMarks,
                                          ),
                                        ),
                                      )}
                                </td>
                              )}
                              <td className="p-2 border border-slate-300 dark:border-border-soft/70 font-semibold text-center text-slate-800 dark:text-text-body">
                                {calc.isAbsentAll ? "-" : ld(calc.averageCT)}
                              </td>
                              <td className="p-2 border border-slate-300 dark:border-border-soft/70 font-black text-center text-primary-dark dark:text-accent-soft bg-surface-tint/40 dark:bg-surface-tint/20">
                                {merit}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* CT এক নজরে পরিসংখ্যান */}
                  <div className="exam-result-panel text-[10px] sm:text-xs font-bold text-slate-800 dark:text-text-body bg-surface-tint/60 dark:bg-surface-subtle border border-border-soft rounded-lg mt-3 py-2 px-4 flex flex-wrap items-center justify-between gap-2 no-print">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span>
                        {t("examResults.results.totalExaminees")}{" "}
                        <strong className="text-slate-900 dark:text-text-body font-extrabold">
                          {ld(results.length)}
                        </strong>{" "}
                        {t("examResults.common.personUnit")}
                      </span>
                      <span>•</span>
                      <span>
                        {t("examResults.common.present")}:{" "}
                        <strong className="text-emerald-700 dark:text-emerald-400 font-extrabold">
                          {ld(activeCTData.stats.presentStudents)}
                        </strong>{" "}
                        {t("examResults.common.personUnit")}
                      </span>
                      <span>•</span>
                      <span>
                        {t("examResults.common.incomplete")}:{" "}
                        <strong className="text-amber-600 dark:text-amber-400 font-extrabold">
                          {ld(activeCTData.stats.incompleteCount ?? 0)}
                        </strong>{" "}
                        {t("examResults.common.personUnit")}
                      </span>
                      <span>•</span>
                      <span>
                        {t("examResults.common.absent")}:{" "}
                        <strong className="text-amber-700 dark:text-amber-400 font-extrabold">
                          {ld(activeCTData.stats.absentCount)}
                        </strong>{" "}
                        {t("examResults.common.personUnit")}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      <span>
                        {isModelTestTab
                          ? t("examResults.results.highestMTMark")
                          : t("examResults.results.highestCTMark")}{" "}
                        <strong className="text-primary-dark dark:text-accent-soft font-black">
                          {ld(formatCleanDecimal(activeCTData.stats.highestMarks))}
                        </strong>
                      </span>
                      <span>•</span>
                      <span>
                        {t("examResults.results.classAverage")}{" "}
                        <strong className="text-slate-900 dark:text-text-body font-extrabold">
                          {ld(activeCTData.stats.classAverage)}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {isAdmin && !isPublished && (
                <div className="bg-amber-100/70 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-lg p-3 text-xs text-amber-900 dark:text-amber-200 font-bold flex items-center gap-2 mb-4 no-print">
                  <span>⚠️</span>
                  {t("examResults.results.adminPreviewTerm")}
                </div>
              )}

              <div className="watermark-wrapper absolute inset-0 m-auto flex items-center justify-center pointer-events-none z-0 opacity-[0.06] overflow-hidden">
                <div className="w-[480px] h-[480px] rounded-full overflow-hidden flex items-center justify-center">
                  <Image
                    src={siteConfig.assets.logo}
                    alt="Watermark Logo"
                    width={480}
                    height={480}
                    className="w-full h-full object-cover scale-[1.08] transform-gpu"
                  />
                </div>
              </div>

              <div className="relative z-10 print-result-wrapper flex flex-col min-h-[calc(100vh-280px)] print:min-h-[185mm]">
                <div className="flex-1 flex flex-col">
                  {/* ১. ৩-কলাম হেডার লেআউট (Madrasah Logo, Banner & Info, Grading System Table) */}
                  <div className="mb-3 border-b-2 border-slate-800 dark:border-border-soft pb-2 print-page-break-avoid">
                    <div className="flex items-center justify-between gap-2">
                      <div className="header-logo-container w-30 h-30 print:w-30 print:h-30 rounded-full overflow-hidden flex-shrink-0 bg-transparent relative flex items-center justify-center -mr-3">
                        <Image
                          src={siteConfig.assets.logo}
                          alt="Institution Logo"
                          width={120}
                          height={120}
                          quality={100}
                          priority
                          className="w-full h-full object-cover scale-[1.10] transform-gpu"
                        />
                      </div>
                      <div className="flex-1 text-center px-1">
                        <Image
                          src={siteConfig.assets.bannerRoutine || siteConfig.assets.banner}
                          alt="Institution Banner"
                          width={2000}
                          height={400}
                          quality={100}
                          priority
                          className="w-full h-auto max-h-34 object-fill mx-auto print:max-h-34 rounded-sm"
                        />

                        <p className="text-[10px] sm:text-xs font-semibold text-slate-700 dark:text-text-muted print:text-slate-700">
                          {t("examResults.common.class")}:{" "}
                          <span className="font-bold text-slate-900 dark:text-text-body print:text-slate-900">
                            {localizeClassName(selectedClass, language)}
                          </span>{" "}
                          | {t("examResults.common.exam")}:{" "}
                          <span className="font-bold text-slate-900 dark:text-text-body print:text-slate-900">
                            {localizeExamName(examType, language)}
                          </span>
                          <span> - </span>
                          <span>
                            {ld((year || "").split(/[-–/]/)[0].trim())}
                          </span>
                        </p>
                        {isCombinedExam && (
                          <p className="text-[9.5px] sm:text-[10.5px] font-semibold text-slate-600 dark:text-text-muted print:text-slate-700 mt-0.5 leading-tight">
                            {t("examResults.results.annualCombinedSubtitle")}
                          </p>
                        )}
                      </div>

                      <div className="grading-box-container w-30 h-30 print:w-30 print:h-30 flex-shrink-0 flex justify-end">
                        <table className="grading-box-table w-full h-full border-collapse border border-slate-600 text-[6.5px] sm:text-[7px] leading-none text-center bg-white text-slate-900 shadow-xs table-fixed">
                          <thead>
                            <tr className="bg-slate-100 text-slate-800 font-bold h-[16px]">
                              <th className="border border-slate-500 px-0.5 py-0 whitespace-nowrap">
                                {t("examResults.common.marks")}
                              </th>
                              <th className="border border-slate-500 px-0.5 py-0 whitespace-nowrap">
                                {t("examResults.common.grade")}
                              </th>
                              <th className="border border-slate-500 px-0.5 py-0 whitespace-nowrap">
                                {t("examResults.common.point")}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="h-[14px]">
                              <td className="border border-slate-400 px-0.5 py-0">
                                {ld("80 - 100")}
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                A+
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0">
                                {ld("5.00")}
                              </td>
                            </tr>
                            <tr className="h-[14px]">
                              <td className="border border-slate-400 px-0.5 py-0">
                                {ld("70 - 79")}
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                A
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0">
                                {ld("4.00")}
                              </td>
                            </tr>
                            <tr className="h-[14px]">
                              <td className="border border-slate-400 px-0.5 py-0">
                                {ld("60 - 69")}
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                A-
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0">
                                {ld("3.00")}
                              </td>
                            </tr>
                            <tr className="h-[14px]">
                              <td className="border border-slate-400 px-0.5 py-0">
                                {ld("50 - 59")}
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                B
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0">
                                {ld("2.00")}
                              </td>
                            </tr>
                            <tr className="h-[14px]">
                              <td className="border border-slate-400 px-0.5 py-0">
                                {ld("40 - 49")}
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                C
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0">
                                {ld("1.00")}
                              </td>
                            </tr>
                            <tr className="h-[14px]">
                              <td className="border border-slate-400 px-0.5 py-0">
                                {ld("0 - 39")}
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0 font-bold text-red-600/30 grading-fail">
                                F
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0">
                                {ld("0.00")}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* মোবাইল ভিউ (স্ক্রিন অনলি) */}
                  <div className="block sm:hidden divide-y divide-slate-200 dark:divide-border-soft bg-white/90 dark:bg-surface-card no-print relative z-10">
                    {results.map((student) => {
                      const calc =
                        studentCalculationsMap.get(student.studentId) || {};
                      const merit =
                        calc.hasFailed ||
                        calc.isAbsentAll ||
                        calc.isPartialAbsent
                          ? ""
                          : formatOrdinalRank(
                              meritRankMap.get(student.studentId),
                              language,
                            );
                      const isTied = tiedMarksSet.has(calc.totalMarks);

                      return (
                        <div
                          key={student.studentId}
                          className={`p-4 space-y-3 ${
                            isTied
                              ? "bg-surface-tint/60 dark:bg-surface-tint/30 border-s-4 border-accent"
                              : ""
                          }`}
                        >
                          <div className="flex justify-between items-center bg-slate-50 dark:bg-surface-subtle p-2.5 rounded-lg border border-slate-200 dark:border-border-soft">
                            <div className="flex items-center gap-2">
                              <span className="bg-primary-dark text-amber-300 font-bold px-2 py-0.5 rounded text-xs">
                                {t("examResults.common.roll")}:{" "}
                                {student.roll
                                  ? ld(student.roll)
                                  : t("examResults.common.na")}
                              </span>
                              <span className="font-mono font-bold text-slate-700 dark:text-text-body text-xs">
                                {t("examResults.common.id")}: {ld(student.studentId)}
                              </span>
                            </div>
                            <div className="text-end">
                              <span className="text-[10px] text-slate-500 dark:text-text-muted block leading-tight">
                                {t("examResults.common.merit")}
                              </span>
                              <span className="font-extrabold text-primary-dark dark:text-accent-soft text-sm">
                                {merit}
                              </span>
                            </div>
                          </div>

                          <div>
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-text-muted block">
                              {t("examResults.common.studentName")}
                            </span>
                            <h4 className="font-bold text-slate-800 dark:text-text-body text-sm">
                              {student.studentName || t("examResults.common.na")}
                            </h4>
                          </div>

                          <div>
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-text-muted block mb-1.5">
                              {t("examResults.results.subjectWiseMarks")}
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {sortSubjectsByClassOrder(
                                (isCombinedExam
                                  ? deduplicateSubjects(student.allSubjects || [])
                                  : student.allSubjects || []
                                ).filter(
                                  (s) =>
                                    !isModelTestOnlyRecord(s) &&
                                    !shouldExcludeSpokenEnglishForTerm(
                                      s,
                                      examType,
                                    ) &&
                                    !isExcludedSubjectForClass(s, selectedClass),
                                ),
                                selectedClass,
                                syllabusMap,
                                (s) => s?.subject,
                              ).map((sub, idx) => {
                                let isAbsent = false;
                                let subTotal = 0;
                                let isSubjectFailed = false;
                                let subjectTooltip = undefined;

                                if (isCombinedExam) {
                                  isAbsent = isSubjectAbsent(sub, "combined");
                                  const combinedMark = getMarkForExamType(
                                    sub,
                                    "combined",
                                  );
                                  const subGrade =
                                    getFinalSubjectGradeForAnnual(sub);
                                  subTotal =
                                    typeof combinedMark === "number"
                                      ? combinedMark
                                      : 0;
                                  isSubjectFailed =
                                    !isAbsent && subGrade.failed3rd;
                                  const isSpoken = isSpokenEnglishSubject(sub);
                                  const formatTermVal = (v) =>
                                    v === "অনুপস্থিত"
                                      ? t("examResults.common.absent")
                                      : v === "-"
                                        ? "-"
                                        : ld(v);
                                  const annVal = parseExamData(
                                    sub.annual || sub["বার্ষিক পরীক্ষা"],
                                  );
                                  subjectTooltip = isSpoken
                                    ? `${localizeExamName("annual", language, { short: true })}: ${formatTermVal(annVal)}`
                                    : `${localizeExamName("term1", language, { short: true })}: ${formatTermVal(parseExamData(sub.term1 || sub["১ম সাময়িক পরীক্ষা"]))} | ${localizeExamName("term2", language, { short: true })}: ${formatTermVal(parseExamData(sub.term2 || sub["২য় সাময়িক পরীক্ষা"]))} | ${localizeExamName("annual", language, { short: true })}: ${formatTermVal(annVal)}`;
                                } else {
                                  const termData = sub[examType] || {};
                                  const state = getSemesterMarkState(termData);
                                  isAbsent =
                                    state.status === "absent" ||
                                    state.status === "empty";
                                  subTotal = isAbsent ? 0 : state.total;
                                  isSubjectFailed = !isAbsent && subTotal < 40;
                                }

                                const isFailedCell =
                                  !isPublished && calc?.hasFailed && isSubjectFailed;

                                return (
                                  <span
                                    key={idx}
                                    title={subjectTooltip}
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs border ${
                                      isAbsent
                                        ? "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-700/60 font-bold"
                                        : isFailedCell
                                          ? "bg-red-100 text-red-700 border-red-300 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800 font-bold"
                                          : "bg-slate-100 dark:bg-surface-subtle text-slate-800 dark:text-text-body border-slate-200/60 dark:border-border-soft font-semibold"
                                    }`}
                                  >
                                    <span className="font-semibold">
                                      {formatSubjectName(sub.subject)}:
                                    </span>
                                    <span>
                                      {isAbsent
                                        ? t("examResults.common.absent")
                                        : ld(subTotal)}
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-border-soft text-center text-xs">
                            <div className="bg-slate-50 dark:bg-surface-subtle p-1.5 rounded">
                              <span className="text-[10px] text-slate-500 dark:text-text-muted block">
                                {t("examResults.results.totalMarksCol")}
                              </span>
                              <span
                                className={`font-bold ${
                                  calc.isAbsentAll
                                    ? "text-amber-700 dark:text-amber-300"
                                    : "text-slate-800 dark:text-text-body"
                                }`}
                              >
                                {calc.isAbsentAll
                                  ? t("examResults.common.absentShort")
                                  : ld(calc.totalMarks)}
                              </span>
                            </div>
                            <div className="bg-slate-50 dark:bg-surface-subtle p-1.5 rounded">
                              <span className="text-[10px] text-slate-500 dark:text-text-muted block">
                                {t("examResults.common.gpa")}
                              </span>
                              <span className="font-bold text-slate-800 dark:text-text-body">
                                {calc.gpa === "-" ? "-" : ld(calc.gpa)}
                              </span>
                            </div>
                            <div className="bg-slate-50 dark:bg-surface-subtle p-1.5 rounded">
                              <span className="text-[10px] text-slate-500 dark:text-text-muted block">
                                {t("examResults.common.grade")}
                              </span>
                              <span
                                className={`font-bold ${
                                  calc.grade === "F"
                                    ? "text-red-600/30"
                                    : calc.grade === "অসম্পূর্ণ" ||
                                        calc.grade === "অনুঃ" ||
                                        calc.grade === "-"
                                      ? "text-amber-700 dark:text-amber-300"
                                      : "text-emerald-700 dark:text-emerald-400"
                                }`}
                              >
                                {localizeStatusCode(calc.grade, language)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* ২. ডেস্কটপ ও প্রিন্ট টেবিল ভিউ */}
                  <div className="hidden sm:block print-only overflow-x-auto relative z-10">
                    <table className="main-result-table w-full text-start border-collapse text-[10px] sm:text-xs">
                      <thead>
                        <tr className="bg-primary-dark text-amber-300">
                          <th className="p-1.5 border border-primary/40 font-bold text-center w-10">
                            {t("examResults.common.roll")}
                          </th>
                          <th className="p-1.5 border border-primary/40 font-bold w-16 text-start">
                            {t("examResults.common.id")}
                          </th>
                          <th className="p-1.5 border border-primary/40 font-bold min-w-[120px] text-start">
                            {t("examResults.common.studentName")}
                          </th>

                          {allSubjectsList.map((subjectName, i) => (
                            <th
                              key={i}
                              className="p-1 border border-primary/40 font-bold text-center whitespace-nowrap"
                            >
                              {formatSubjectName(subjectName)}
                            </th>
                          ))}

                          <th className="p-1.5 border border-primary/40 font-bold text-center whitespace-nowrap">
                            {t("examResults.results.totalMarksCol")}
                          </th>
                          <th className="p-1.5 border border-primary/40 font-bold text-center whitespace-nowrap">
                            {t("examResults.common.average")}
                          </th>
                          <th className="p-1.5 border border-primary/40 font-bold text-center whitespace-nowrap">
                            {t("examResults.results.totalPoints")}
                          </th>
                          <th className="p-1.5 border border-primary/40 font-bold text-center whitespace-nowrap">
                            {t("examResults.common.gpa")}
                          </th>
                          <th className="p-1.5 border border-primary/40 font-bold text-center whitespace-nowrap">
                            {t("examResults.common.grade")}
                          </th>
                          <th className="p-1.5 border border-primary/40 font-bold text-center whitespace-nowrap">
                            {t("examResults.common.merit")}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white/90 dark:bg-surface-card">
                        {results.map((student) => {
                          const calc =
                            studentCalculationsMap.get(student.studentId) || {};
                          const merit =
                            calc.hasFailed ||
                            calc.isAbsentAll ||
                            calc.isPartialAbsent
                              ? ""
                              : formatOrdinalRank(
                                  meritRankMap.get(student.studentId),
                                  language,
                                );
                          const isTied = tiedMarksSet.has(calc.totalMarks);

                          return (
                            <tr
                              key={student.studentId}
                              className={`border-b border-slate-200 dark:border-border-soft ${
                                isTied
                                  ? "bg-surface-tint/70 dark:bg-surface-tint/30 tied-row"
                                  : "hover:bg-slate-50 dark:hover:bg-surface-subtle bg-white/90 dark:bg-surface-card"
                              }`}
                            >
                              <td className="p-1.5 border border-slate-300 dark:border-border-soft/70 font-bold text-slate-700 dark:text-text-body text-center">
                                {student.roll
                                  ? ld(student.roll)
                                  : t("examResults.common.na")}
                              </td>
                              <td className="p-1.5 border border-slate-300 dark:border-border-soft/70 font-mono font-bold text-slate-800 dark:text-text-body">
                                {ld(student.studentId)}
                              </td>
                              <td className="p-1.5 border border-slate-300 dark:border-border-soft/70 font-bold text-slate-900 dark:text-text-body whitespace-nowrap">
                                {student.studentName || t("examResults.common.na")}
                              </td>

                              {allSubjectsList.map((subjName, idx) => {
                                const subjectSource = isCombinedExam
                                  ? deduplicateSubjects(student.allSubjects || [])
                                  : student.allSubjects || [];
                                const matchedSub = subjectSource.find(
                                  (s) => s.subject === subjName,
                                );
                                if (!matchedSub) {
                                  return (
                                    <td
                                      key={idx}
                                      className="p-1 border border-slate-300 dark:border-border-soft/70 text-center text-slate-400"
                                    >
                                      -
                                    </td>
                                  );
                                }

                                let isAbsent = false;
                                let subTotal = 0;
                                let isSubjectFailed = false;
                                let cellTooltip = undefined;

                                if (isCombinedExam) {
                                  isAbsent = isSubjectAbsent(
                                    matchedSub,
                                    "combined",
                                  );
                                  const combinedMark = getMarkForExamType(
                                    matchedSub,
                                    "combined",
                                  );
                                  const subGrade =
                                    getFinalSubjectGradeForAnnual(matchedSub);
                                  subTotal =
                                    typeof combinedMark === "number"
                                      ? combinedMark
                                      : 0;
                                  isSubjectFailed =
                                    !isAbsent && subGrade.failed3rd;
                                  const isSpoken =
                                    isSpokenEnglishSubject(matchedSub);
                                  const formatTermVal = (v) =>
                                    v === "অনুপস্থিত"
                                      ? t("examResults.common.absent")
                                      : v === "-"
                                        ? "-"
                                        : ld(v);
                                  const annVal = parseExamData(
                                    matchedSub.annual ||
                                      matchedSub["বার্ষিক পরীক্ষা"],
                                  );
                                  const gradeSuffix = subGrade?.grade
                                    ? ` | ${t("examResults.common.grade")}: ${localizeStatusCode(subGrade.grade, language)} (${ld(subGrade.point.toFixed(2))})`
                                    : "";
                                  cellTooltip = isSpoken
                                    ? `${localizeExamName("annual", language, { short: true })}: ${formatTermVal(annVal)}${gradeSuffix}`
                                    : `${localizeExamName("term1", language, { short: true })}: ${formatTermVal(parseExamData(matchedSub.term1 || matchedSub["১ম সাময়িক পরীক্ষা"]))} | ${localizeExamName("term2", language, { short: true })}: ${formatTermVal(parseExamData(matchedSub.term2 || matchedSub["২য় সাময়িক পরীক্ষা"]))} | ${localizeExamName("annual", language, { short: true })}: ${formatTermVal(annVal)}${gradeSuffix}`;
                                } else {
                                  const termData = matchedSub[examType] || {};
                                  const state = getSemesterMarkState(termData);
                                  isAbsent =
                                    state.status === "absent" ||
                                    state.status === "empty";
                                  subTotal = isAbsent ? 0 : state.total;
                                  isSubjectFailed = !isAbsent && subTotal < 40;
                                }

                                const isFailedCell =
                                  !isPublished && calc?.hasFailed && isSubjectFailed;

                                if (isAbsent) {
                                  return (
                                    <td
                                      key={idx}
                                      title={cellTooltip || t("examResults.common.absent")}
                                      className="p-1 border border-slate-300 dark:border-border-soft/70 text-center font-bold text-[9.5px] sm:text-[10px] print:text-[8px] whitespace-nowrap absent-subject-cell"
                                    >
                                      {t("examResults.common.absent")}
                                    </td>
                                  );
                                }

                                return (
                                  <td
                                    key={idx}
                                    title={cellTooltip}
                                    className={`p-1 border border-slate-300 dark:border-border-soft/70 text-center font-semibold ${
                                      isFailedCell
                                        ? "failed-subject-cell"
                                        : "text-slate-900 dark:text-text-body"
                                    }`}
                                  >
                                    {ld(subTotal)}
                                  </td>
                                );
                              })}

                              <td
                                className={`p-1.5 border border-slate-300 dark:border-border-soft/70 font-bold text-center ${
                                  calc.isAbsentAll
                                    ? "text-amber-700 dark:text-amber-300"
                                    : "text-slate-900 dark:text-text-body"
                                }`}
                              >
                                {calc.isAbsentAll
                                  ? t("examResults.common.absentShort")
                                  : ld(calc.totalMarks)}
                              </td>
                              <td className="p-1.5 border border-slate-300 dark:border-border-soft/70 font-semibold text-center text-slate-800 dark:text-text-body">
                                {calc.isAbsentAll ? "-" : ld(calc.average)}
                              </td>
                              <td className="p-1.5 border border-slate-300 dark:border-border-soft/70 font-semibold text-center text-slate-800 dark:text-text-body">
                                {calc.isAbsentAll
                                  ? "-"
                                  : ld(calc.totalGradePoints)}
                              </td>
                              <td className="p-1.5 border border-slate-300 dark:border-border-soft/70 font-bold text-center text-slate-900 dark:text-text-body">
                                {calc.gpa === "-" ? "-" : ld(calc.gpa)}
                              </td>
                              <td
                                className={`p-1.5 border border-slate-300 dark:border-border-soft/70 font-bold text-center ${
                                  calc.grade === "F"
                                    ? "text-red-600/30 grade-f"
                                    : calc.grade === "অসম্পূর্ণ" ||
                                        calc.grade === "অনুঃ" ||
                                        calc.grade === "ABS" ||
                                        calc.grade === "-"
                                      ? "text-amber-700 dark:text-amber-300 grade-incomplete"
                                      : "text-emerald-700 dark:text-emerald-400"
                                }`}
                              >
                                {localizeStatusCode(calc.grade, language)}
                              </td>
                              <td className="p-1.5 border border-slate-300 dark:border-border-soft/70 font-bold text-center text-primary-dark dark:text-accent-soft">
                                {merit}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* এক নজরে পরিসংখ্যান */}
                  <div className="text-[10px] sm:text-xs font-bold text-slate-800 dark:text-text-body bg-white/95 dark:bg-surface-subtle print:bg-white rounded-lg mt-1.5 py-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 print-page-break-avoid">
                    <span>
                      {t("examResults.results.totalExaminees")}{" "}
                      <strong className="text-slate-900 dark:text-text-body">
                        {ld(totalStudents)}
                      </strong>{" "}
                      {t("examResults.common.personUnit")},
                    </span>
                    <span>
                      {t("examResults.results.passedCount")}{" "}
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        {ld(passedCount)}
                      </strong>{" "}
                      {t("examResults.common.personUnit")},
                    </span>
                    <span>
                      {t("examResults.results.passRate")}{" "}
                      <strong className="text-primary-dark dark:text-accent-soft">
                        {ld(passRate)}%
                      </strong>
                      ,
                    </span>
                    <span>
                      {t("examResults.common.failed")}:{" "}
                      <strong className="text-rose-600 dark:text-rose-400">
                        {ld(failedCount)}
                      </strong>{" "}
                      {t("examResults.common.personUnit")},
                    </span>
                    <span>
                      {t("examResults.common.incomplete")}:{" "}
                      <strong className="text-amber-600 dark:text-amber-400">
                        {ld(incompleteCount)}
                      </strong>{" "}
                      {t("examResults.common.personUnit")},
                    </span>
                    <span>
                      {t("examResults.common.absent")}:{" "}
                      <strong className="text-amber-600 dark:text-amber-400">
                        {ld(absentCount)}
                      </strong>{" "}
                      {t("examResults.common.personUnit")}।
                    </span>
                  </div>
                </div>

                {/* ৫. ফুটার লেআউট (স্বাক্ষর এরিয়া এবং সোশ্যাল ও কন্টাক্ট ইনফো) */}
                <div className="mt-auto pt-2 print-page-break-avoid relative z-10 print-footer-container">
                  <PrintSignatures
                    variant="large"
                    controllerSignatureSrc={controllerSignatureSrc}
                    principalSignatureSrc={principalSignatureSrc}
                    controllerLabel={t("examResults.common.controller")}
                    principalLabel={t("examResults.common.principalSign")}
                  />

                  <PrintSocialFooter
                    language={language}
                    className="relative z-10 pt-2 border-t border-gray-300 dark:border-border-soft print-social-info"
                    innerClassName="flex flex-wrap justify-center items-center gap-x-2.5 gap-y-0.5 text-[8.5px] sm:text-[9px] font-semibold text-gray-800 dark:text-text-muted print:text-gray-800"
                  />
                </div>
              </div>
                </>
              )}
            </div>
          )}

          {results.length > 0 && !isCombinedExam && (
            <div className="no-print mt-4">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={totalResults}
                limit={currentLimit}
                limitOptions={[10, 20, 50, 100]}
                onPageChange={(newPage) =>
                  updatePaginationParams(newPage, currentLimit)
                }
                onLimitChange={(newLimit) =>
                  updatePaginationParams(1, newLimit)
                }
                itemName="items"
                className="no-print"
              />
            </div>
          )}

          {/* অফস্ক্রিন সিটি প্রিন্ট ভিউ (react-to-print) */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "-9999px",
              top: "-9999px",
              width: "297mm",
              overflow: "hidden",
            }}
          >
            <CTResultPrintView
              ref={ctPrintRef}
              mode={isModelTestTab ? "modelTest" : "ct"}
              results={
                fullClassResultsForPrint.length > 0
                  ? fullClassResultsForPrint
                  : results
              }
              selectedClass={selectedClass}
              examType={apiExamType}
              year={year}
              allSubjectsList={allSubjectsList}
              ctCalculationsMap={printCTData.calcsMap}
              ctMeritRankMap={printCTData.rankMap}
              tiedMarksSet={printCTData.tied}
              stats={printCTData.stats}
              principalSignatureSrc={principalSignatureSrc}
              controllerSignatureSrc={controllerSignatureSrc}
            />
          </div>
        </div>
      </div>
    </>
  );
}

export default function ClassResultView({
  initialData = null,
  initialUser = null,
}) {
  const { t } = useLanguage();
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-slate-500 dark:text-text-muted font-medium">
          {t("examResults.common.loading")}
        </div>
      }
    >
      <ClassWiseResultContent
        initialData={initialData}
        initialUser={initialUser}
      />
    </Suspense>
  );
}
