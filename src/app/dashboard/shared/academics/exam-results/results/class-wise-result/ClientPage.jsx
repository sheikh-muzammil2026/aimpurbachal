"use client";

import { serverRequest } from "@/lib/serverActionClient";
import Image from "next/image";
import { useState, useEffect, useCallback, useMemo, useRef, Suspense } from "react";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import { formatSubjectName } from "@/lib/subjectFormatter";
import {
  getOrderedSubjectsForClass,
  sortSubjectsByClassOrder,
} from "@/lib/subjectConfig";
import {
  getCTMarkState,
  getModelTestMarkState,
  getSemesterMarkState,
  isModelTestOnlyRecord,
  shouldExcludeSpokenEnglishForTerm,
} from "@/lib/resultCalculations";
import Pagination from "@/components/dashboard/Pagination";
import PrintSignatures from "@/components/shared/print/PrintSignatures";
import PrintSocialFooter from "@/components/shared/print/PrintSocialFooter";
import useUrlPagination from "@/hooks/useUrlPagination";
import { toBengaliDigits } from "@/lib/studentUtils";
import { useReactToPrint } from "react-to-print";
import { Printer, Loader2 } from "lucide-react";
import siteConfig from "@/config/siteConfig";
import CTResultPrintView, {
  CT_PAGE_STYLE,
} from "@/components/dashboard/academics/CTResultPrintView";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:5000"
).replace(/\/$/, "");

function ClassWiseResultContent({ initialData = null }) {
  const { currentPage, currentLimit, updatePaginationParams, resetPageToFirst } =
    useUrlPagination();

  const { data: session } = authClient.useSession();
  const user = session?.user;
  const isAdmin =
    user?.role?.toLowerCase() === "admin" ||
    user?.role?.toLowerCase() === "superadmin";

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const [selectedClass, setSelectedClass] = useState("প্রথম");
  const [examType, setExamType] = useState("term1");
  const [year, setYear] = useState("২০২৬");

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
  const [fullClassResultsForPrint, setFullClassResultsForPrint] = useState([]);
  const [isPreparingCTPrint, setIsPreparingCTPrint] = useState(false);
  const ctPrintRef = useRef(null);

  const reactToPrintCT = useReactToPrint({
    contentRef: ctPrintRef,
    documentTitle: isModelTestTab
      ? `Model-Test-Result-${selectedClass}-${year}`
      : `CT-Result-${selectedClass}-${examType}-${year}`,
    pageStyle: CT_PAGE_STYLE,
  });

  const fetchClassResults = useCallback(async () => {
    if (!selectedClass) return;

    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        class: selectedClass,
        year: year,
        term: examType,
        tab: activeTab,
        page: String(currentPage),
        limit: String(currentLimit),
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
        setIsPublished(Boolean(forbiddenData?.isPublished));
        setIsCTPublished(Boolean(forbiddenData?.isCTPublished));
        setIsModelTestPublished(Boolean(forbiddenData?.isModelTestPublished));
        setTotalPages(1);
        setTotalResults(0);
        return;
      }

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
      toast.error("ফলাফলের তথ্য লোড করতে সমস্যা হয়েছে!");
    } finally {
      setLoading(false);
    }
  }, [selectedClass, year, examType, activeTab, currentPage, currentLimit]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchClassResults();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchClassResults]);

  const handleTogglePublish = async () => {
    if (!isAdmin) {
      toast.error("শুধুমাত্র অ্যাডমিন ফলাফল প্রকাশ বা অপ্রকাশিত করতে পারেন।");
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
          term: examType,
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
        const absentStudents = [];

        fullResults.forEach((s) => {
          const calc = allCalcs.get(s.studentId);
          if (calc?.isAbsentAll) {
            absentStudents.push(s);
          } else if (calc?.hasFailed || calc?.isPartialAbsent) {
            failedStudents.push(s);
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
          examType: examType,
          year: year,
          publishTarget: "semester",
          isPublished: nextStatus,
          rollUpdates: nextStatus && rollUpdates.length > 0 ? rollUpdates : undefined,
        }),
      });

      if (!res.ok) {
        throw new Error(`Failed to update publish status: ${res.status}`);
      }

      const data = await res.json();
      if (data.success) {
        setIsPublished(
          typeof data.isPublished === "boolean" ? data.isPublished : nextStatus,
        );
        if (typeof data.isCTPublished === "boolean") {
          setIsCTPublished(data.isCTPublished);
        }
        toast.success(
          data.message ||
            (nextStatus
              ? "সাময়িক ফলাফল সফলভাবে প্রকাশিত হয়েছে!"
              : "সাময়িক ফলাফল সফলভাবে অপ্রকাশিত করা হয়েছে!"),
        );
        fetchClassResults();
      } else {
        toast.error(data.message || "স্ট্যাটাস পরিবর্তন করতে ব্যর্থ হয়েছে।");
      }
    } catch (error) {
      console.error("Publish toggle error:", error);
      toast.error("সার্ভারে সমস্যা হয়েছে!");
    } finally {
      setToggling(false);
    }
  };

  // স্বাধীন সিটি (CT) ফলাফল প্রকাশ / অপ্রকাশিত টগল হ্যান্ডলার
  // (শুধুমাত্র সিটি পাবলিশ ফ্ল্যাগ আপডেট করে, সাময়িক ফলাফল বা রোল স্পর্শ করে না)
  const handleToggleCTPublish = async () => {
    if (!isAdmin) {
      toast.error("শুধুমাত্র অ্যাডমিন সিটি ফলাফল প্রকাশ বা অপ্রকাশিত করতে পারেন।");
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
          examType: examType,
          year: year,
          publishTarget: "ct",
          isPublished: nextCTStatus,
        }),
      });

      if (!res.ok) {
        throw new Error(`Failed to update CT publish status: ${res.status}`);
      }

      const data = await res.json();
      if (data.success) {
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
              ? "সিটি (Class Test) ফলাফল সফলভাবে প্রকাশিত হয়েছে!"
              : "সিটি (Class Test) ফলাফল সফলভাবে অপ্রকাশিত করা হয়েছে!"),
        );
        fetchClassResults();
      } else {
        toast.error(data.message || "সিটি স্ট্যাটাস পরিবর্তন করতে ব্যর্থ হয়েছে।");
      }
    } catch (error) {
      console.error("CT Publish toggle error:", error);
      toast.error("সার্ভারে সমস্যা হয়েছে!");
    } finally {
      setTogglingCT(false);
    }
  };

  // স্বাধীন মডেল টেস্ট ফলাফল প্রকাশ / অপ্রকাশিত টগল হ্যান্ডলার
  // (শুধুমাত্র modelTest.isPublished আপডেট করে; সাময়িক বা সিটি স্পর্শ করে না)
  const handleToggleModelTestPublish = async () => {
    if (!isAdmin) {
      toast.error("শুধুমাত্র অ্যাডমিন মডেল টেস্ট ফলাফল প্রকাশ বা অপ্রকাশিত করতে পারেন।");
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

      if (!res.ok) {
        throw new Error(`Failed to update Model Test publish status: ${res.status}`);
      }

      const data = await res.json();
      if (data.success) {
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
              ? "মডেল টেস্ট ফলাফল সফলভাবে প্রকাশিত হয়েছে!"
              : "মডেল টেস্ট ফলাফল সফলভাবে অপ্রকাশিত করা হয়েছে!"),
        );
        fetchClassResults();
      } else {
        toast.error(data.message || "মডেল টেস্ট স্ট্যাটাস পরিবর্তন করতে ব্যর্থ হয়েছে।");
      }
    } catch (error) {
      console.error("Model Test Publish toggle error:", error);
      toast.error("সার্ভারে সমস্যা হয়েছে!");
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
      const subjects = (student.allSubjects || []).filter(
        (sub) =>
          !isModelTestOnlyRecord(sub) &&
          !shouldExcludeSpokenEnglishForTerm(sub, examType),
      );
      const totalSubs = subjects.length;

      if (totalSubs === 0) {
        return {
          totalMarks: 0,
          average: "0.00",
          totalGradePoints: "0.00",
          gpa: "0.00",
          grade: "F",
          hasFailed: true,
          isAbsentAll: true,
        };
      }

      let totalMarks = 0;
      let totalPoints = 0;
      let absentSubsCount = 0;
      let hasFailedSub = false;

      subjects.forEach((sub) => {
        const termData = sub[examType] || {};
        const state = getSemesterMarkState(termData);
        const isAbsent = state.status === "absent" || state.status === "empty";
        const total = isAbsent ? 0 : state.total;

        if (isAbsent) {
          absentSubsCount++;
          hasFailedSub = true;
        } else if (total < 40) {
          hasFailedSub = true;
          totalMarks += total;
        } else {
          totalMarks += total;
          totalPoints += getSubjectPoint(total);
        }
      });

      const isAbsentAll = absentSubsCount === totalSubs;
      const isPartialAbsent = absentSubsCount > 0 && absentSubsCount < totalSubs;
      const average =
        totalSubs > 0 ? (totalMarks / totalSubs).toFixed(2) : "0.00";
      const totalGradePoints = totalPoints.toFixed(2);

      let gpa = "0.00";
      let grade = "F";

      if (isAbsentAll) {
        gpa = "0.00";
        grade = "অনুঃ";
      } else if (isPartialAbsent) {
        gpa = "0.00";
        grade = "অসম্পূর্ণ";
      } else if (hasFailedSub) {
        gpa = "0.00";
        grade = "F";
      } else {
        const calculatedGPA = Math.min(5.0, totalPoints / totalSubs);
        gpa = calculatedGPA.toFixed(2);
        grade = getOverallGradeFromGPA(calculatedGPA);
      }

      return {
        totalMarks,
        average,
        totalGradePoints,
        gpa,
        grade,
        hasFailed: hasFailedSub,
        isAbsentAll,
        isPartialAbsent,
      };
    },
    [examType],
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
  let failedCount = 0;
  let passedCount = 0;

  results.forEach((student) => {
    const calc = studentCalculationsMap.get(student.studentId);
    if (!calc) return;
    if (calc.isAbsentAll) {
      absentCount++;
    } else if (calc.hasFailed || calc.isPartialAbsent) {
      failedCount++;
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
                !shouldExcludeSpokenEnglishForTerm(s, examType),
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
      const averageCT =
        totalSubs > 0 ? (totalCT / totalSubs).toFixed(2) : "0.00";

      return {
        totalCTMarks: totalCT,
        averageCT,
        validCount,
        isAbsentAll,
      };
    },
    [examType, isModelTestTab],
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
          return calc && !calc.isAbsentAll && calc.totalCTMarks > 0;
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
      let absentCount = 0;

      studentList.forEach((s) => {
        const calc = calcsMap.get(s.studentId);
        if (calc) {
          if (calc.isAbsentAll) {
            absentCount++;
          } else {
            presentStudents++;
            sumTotalMarks += calc.totalCTMarks;
            if (calc.totalCTMarks > highestMarks) {
              highestMarks = calc.totalCTMarks;
            }
          }
        }
      });

      const classAverage =
        presentStudents > 0
          ? (sumTotalMarks / presentStudents).toFixed(2)
          : "0.00";

      return {
        calcsMap,
        rankMap,
        tied,
        stats: {
          totalStudents: studentList.length,
          presentStudents,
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
      toast.error("প্রিন্ট করার মতো কোনো তথ্য নেই!");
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
        term: examType,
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
            color: var(--color-text-body) !important;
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
      `}</style>

      <div className="p-1 sm:p-6 bg-slate-50 min-h-screen">
        <div className="max-w-7xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 sm:p-7 relative print-container">
          {/* ট্যাব সুইচ বার (সাময়িক ফলাফল, ক্লাস টেস্ট এবং স্বতন্ত্র মডেল টেস্ট) */}
          <div className="flex flex-wrap items-center gap-2 mb-5 p-1 bg-slate-100/90 rounded-xl border border-slate-200/80 w-fit no-print">
            <button
              type="button"
              onClick={() => setActiveTab("term")}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                activeTab === "term"
                  ? "bg-primary-dark text-amber-300 shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
              }`}
            >
              <span>📄</span>
              <span>সাময়িক পরীক্ষার ফলাফল শিট</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("ct")}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                activeTab === "ct"
                  ? "bg-primary-dark text-amber-300 shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
              }`}
            >
              <span>📝</span>
              <span>সিটি (Class Test) ফলাফল শিট</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("modelTest")}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                activeTab === "modelTest"
                  ? "bg-primary-dark text-amber-300 shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
              }`}
            >
              <span>📋</span>
              <span>মডেল টেস্ট ফলাফল শিট</span>
            </button>
          </div>

          <div className="border-b border-slate-100 pb-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-primary-dark">
                  {activeTab === "modelTest"
                    ? "শ্রেণিভিত্তিক মডেল টেস্ট ফলাফল"
                    : activeTab === "ct"
                      ? "শ্রেণিভিত্তিক ক্লাস টেস্ট (সিটি) ফলাফল"
                      : "শ্রেণিভিত্তিক ফলাফল ও মেরিট তালিকা"}
                </h1>
                {activeTab === "modelTest" ? (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                      isModelTestPublished
                        ? "bg-indigo-50 text-indigo-700 border-indigo-300"
                        : "bg-amber-50 text-amber-800 border-amber-300"
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isModelTestPublished ? "bg-indigo-500" : "bg-amber-500"
                      }`}
                    ></span>
                    মডেল টেস্ট: {isModelTestPublished ? "প্রকাশিত" : "অপ্রকাশিত"}
                  </span>
                ) : (
                  <>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                        isPublished
                          ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                          : "bg-rose-50 text-rose-700 border-rose-300"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isPublished ? "bg-emerald-500" : "bg-rose-500"
                        }`}
                      ></span>
                      সাময়িক: {isPublished ? "প্রকাশিত" : "অপ্রকাশিত"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                        isCTPublished
                          ? "bg-teal-50 text-teal-800 border-teal-300"
                          : "bg-amber-50 text-amber-800 border-amber-300"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isCTPublished ? "bg-teal-500" : "bg-amber-500"
                        }`}
                      ></span>
                      সিটি (CT): {isCTPublished ? "প্রকাশিত" : "অপ্রকাশিত"}
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {activeTab === "modelTest"
                  ? "শ্রেণি ও শিক্ষাবর্ষ অনুযায়ী স্বতন্ত্র মডেল টেস্টের নম্বর ও মেধা তালিকা (সাময়িক/সিটি থেকে সম্পূর্ণ আলাদা)।"
                  : activeTab === "ct"
                    ? "শ্রেণি, পরীক্ষার ধরন এবং শিক্ষাবর্ষ অনুযায়ী ক্লাস টেস্টের নম্বর ও সিটি মেধা তালিকা।"
                    : "শ্রেণি, পরীক্ষার ধরন এবং শিক্ষাবর্ষ অনুযায়ী সম্পূর্ণ ক্লাসের ফলাফল এক নজরে দেখুন।"}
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
                      : "bg-indigo-700 hover:bg-indigo-800 text-white border border-indigo-800"
                  }`}
                >
                  {togglingModelTest ? (
                    <>
                      <span className="inline-block animate-spin">⏳</span>
                      আপডেট...
                    </>
                  ) : isModelTestPublished ? (
                    <>
                      <span>🚫</span>
                      মডেল টেস্ট অপ্রকাশিত করুন
                    </>
                  ) : (
                    <>
                      <span>📢</span>
                      মডেল টেস্ট প্রকাশ করুন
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
                        : "bg-teal-700 hover:bg-teal-800 text-white border border-teal-800"
                    }`}
                  >
                    {togglingCT ? (
                      <>
                        <span className="inline-block animate-spin">⏳</span>
                        আপডেট...
                      </>
                    ) : isCTPublished ? (
                      <>
                        <span>🚫</span>
                        CT অপ্রকাশিত করুন
                      </>
                    ) : (
                      <>
                        <span>📢</span>
                        CT প্রকাশ করুন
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
                        : "bg-primary-dark hover:bg-emerald-900 text-amber-300 border border-emerald-950"
                    }`}
                  >
                    {toggling ? (
                      <>
                        <span className="inline-block animate-spin">⏳</span>
                        আপডেট...
                      </>
                    ) : isPublished ? (
                      <>
                        <span>🚫</span>
                        সাময়িক অপ্রকাশিত করুন
                      </>
                    ) : (
                      <>
                        <span>📢</span>
                        সাময়িক প্রকাশ করুন
                      </>
                    )}
                  </button>
                </>
              )}

              {activeTab === "term" && results.length > 0 && (
                <button
                  onClick={handlePrint}
                  className="inline-flex items-center justify-center gap-2 bg-primary-dark hover:bg-primary-dark text-amber-300 px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  🖨️ প্রিন্ট করুন
                </button>
              )}

              {(activeTab === "ct" || activeTab === "modelTest") &&
                results.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCTPrintClick}
                    disabled={isPreparingCTPrint}
                    className="inline-flex items-center justify-center gap-2 bg-primary-dark hover:bg-primary-dark text-amber-300 px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-60"
                  >
                    {isPreparingCTPrint ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>প্রস্তুত হচ্ছে...</span>
                      </>
                    ) : (
                      <>
                        <Printer className="w-4 h-4" />
                        <span>
                          {isModelTestTab
                            ? "মডেল টেস্ট প্রিন্ট করুন"
                            : "CT ফলাফল প্রিন্ট করুন"}
                        </span>
                      </>
                    )}
                  </button>
                )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 mb-6 no-print">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                শ্রেণি
              </label>
              <select
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value);
                  resetPageToFirst();
                }}
                className="w-full bg-white border border-slate-300 text-slate-800 text-xs sm:text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              >
                {Object.keys(syllabusCategories).length > 0 ? (
                  Object.entries(syllabusCategories).map(([dept, classes]) => (
                    <optgroup key={dept} label={`-- ${dept} --`}>
                      {classes.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </optgroup>
                  ))
                ) : (
                  <>
                    <optgroup label="-- প্রি-হিফজ --">
                      <option value="কায়দা/আমপারা">কায়দা/আমপারা</option>
                      <option value="নাজেরা">নাজেরা</option>
                    </optgroup>
                    <optgroup label="-- হিফজ --">
                      <option value="সবক">সবক</option>
                      <option value="শুনানি">শুনানি</option>
                    </optgroup>
                    <optgroup label="-- প্রাক-প্রাথমিক --">
                      <option value="প্লে">প্লে</option>
                      <option value="নার্সারি">নার্সারি</option>
                    </optgroup>
                    <optgroup label="-- প্রাথমিক --">
                      <option value="প্রথম">প্রথম</option>
                      <option value="দ্বিতীয়">দ্বিতীয়</option>
                      <option value="তৃতীয়">তৃতীয়</option>
                      <option value="চতুর্থ">চতুর্থ</option>
                      <option value="পঞ্চম">পঞ্চম</option>
                    </optgroup>
                    <optgroup label="-- মাধ্যমিক --">
                      <option value="ষষ্ঠ">ষষ্ঠ</option>
                      <option value="সপ্তম">সপ্তম</option>
                      <option value="অষ্টম">অষ্টম</option>
                      <option value="নবম">নবম</option>
                      <option value="দশম">দশম</option>
                    </optgroup>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                পরীক্ষার ধরন
              </label>
              {isModelTestTab ? (
                <div className="w-full bg-indigo-50/70 border border-indigo-200 text-indigo-900 text-xs sm:text-sm font-bold rounded-lg p-2.5">
                  মডেল টেস্ট (স্বতন্ত্র পরীক্ষা)
                </div>
              ) : (
                <select
                  value={examType}
                  onChange={(e) => {
                    setExamType(e.target.value);
                    resetPageToFirst();
                  }}
                  className="w-full bg-white border border-slate-300 text-slate-800 text-xs sm:text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                >
                  <option value="term1">প্রথম সাময়িক</option>
                  <option value="term2">দ্বিতীয় সাময়িক</option>
                  <option value="annual">বার্ষিক পরীক্ষা</option>
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                শিক্ষাবর্ষ
              </label>
              <input
                type="text"
                value={year}
                onChange={(e) => {
                  setYear(e.target.value);
                  resetPageToFirst();
                }}
                className="w-full bg-white border border-slate-300 text-slate-800 text-xs sm:text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          {!isAdmin &&
          !loading &&
          ((activeTab === "term" && !isPublished) ||
            (activeTab === "ct" && !isCTPublished) ||
            (activeTab === "modelTest" && !isModelTestPublished)) ? (
            <div className="py-16 px-6 text-center bg-amber-50/60 rounded-2xl border border-amber-200 text-slate-700 max-w-xl mx-auto my-8 shadow-sm no-print">
              <div className="w-16 h-16 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                🔒
              </div>
              <h3 className="text-lg font-black text-slate-900 mb-2">
                {activeTab === "modelTest"
                  ? "মডেল টেস্ট ফলাফল এখনো প্রকাশ করা হয়নি"
                  : activeTab === "ct"
                    ? "সিটি (Class Test) ফলাফল এখনো প্রকাশ করা হয়নি"
                    : "সাময়িক ফলাফল এখনো প্রকাশ করা হয়নি"}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {selectedClass} শ্রেণির{" "}
                {activeTab === "modelTest"
                  ? "মডেল টেস্ট"
                  : `${
                      examType === "term1"
                        ? "১ম সাময়িক"
                        : examType === "term2"
                          ? "২য় সাময়িক"
                          : "বার্ষিক"
                    } ${activeTab === "ct" ? "সিটি (Class Test)" : "পরীক্ষার"}`}{" "}
                ফলাফল কর্তৃপক্ষ কর্তৃক আনুষ্ঠানিকভাবে এখনো প্রকাশিত হয়নি। ফলাফল
                প্রকাশিত হলে এখানে দেখা যাবে।
              </p>
            </div>
          ) : loading ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              ফলাফল প্রস্তুত করা হচ্ছে...
            </div>
          ) : results.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-500 text-sm">
              এই শ্রেণিতে কোনো ফলাফলের রেকর্ড পাওয়া যায়নি।
            </div>
          ) : (
            <div className="relative">
              {activeTab === "ct" || activeTab === "modelTest" ? (
                <div>
                  {isAdmin &&
                    ((activeTab === "ct" && !isCTPublished) ||
                      (activeTab === "modelTest" && !isModelTestPublished)) && (
                      <div className="bg-amber-100/70 border border-amber-300 rounded-lg p-3 text-xs text-amber-900 font-bold flex items-center gap-2 mb-4 no-print">
                        <span>⚠️</span>
                        {isModelTestTab
                          ? 'এটি একটি অপ্রকাশিত মডেল টেস্ট ফলাফল। অ্যাডমিন প্রিভিউ হিসেবে আপনি এটি দেখতে পাচ্ছেন। প্রকাশ করতে উপরের "মডেল টেস্ট প্রকাশ করুন" বাটনে চাপুন।'
                          : 'এটি একটি অপ্রকাশিত সিটি (CT) ফলাফল। অ্যাডমিন প্রিভিউ হিসেবে আপনি এটি দেখতে পাচ্ছেন। প্রকাশ করতে উপরের "CT প্রকাশ করুন" বাটনে চাপুন।'}
                      </div>
                    )}
                  {/* মোবাইল ভিউ (স্ক্রিন অনলি) */}
                  <div className="block sm:hidden divide-y divide-slate-200 bg-white/90 no-print relative z-10">
                    {results.map((student) => {
                      const calc =
                        activeCTData.calcsMap.get(student.studentId) || {
                          totalCTMarks: 0,
                          averageCT: "0.00",
                          isAbsentAll: true,
                        };
                      const merit =
                        calc.isAbsentAll
                          ? "-"
                          : activeCTData.rankMap.get(student.studentId) || "-";
                      const isTied =
                        !calc.isAbsentAll &&
                        calc.totalCTMarks > 0 &&
                        activeCTData.tied.has(calc.totalCTMarks);

                      return (
                        <div
                          key={student.studentId}
                          className={`p-4 space-y-3 ${
                            isTied
                              ? "bg-emerald-50/70 border-l-4 border-emerald-500"
                              : ""
                          }`}
                        >
                          <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                            <div className="flex items-center gap-2">
                              <span className="bg-primary-dark text-amber-300 font-bold px-2 py-0.5 rounded text-xs">
                                রোল:{" "}
                                {student.roll
                                  ? toBengaliDigits(student.roll)
                                  : "প্রযোজ্য নয়"}
                              </span>
                              <span className="font-mono font-bold text-slate-700 text-xs">
                                আইডি: {toBengaliDigits(student.studentId)}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] text-slate-500 block leading-tight">
                                {isModelTestTab ? "মডেল টেস্ট মেধাস্থান" : "সিটি মেধাস্থান"}
                              </span>
                              <span className="font-extrabold text-primary-dark text-sm">
                                {merit !== "-" ? toBengaliDigits(merit) : "-"}
                              </span>
                            </div>
                          </div>

                          <div>
                            <span className="text-[11px] font-semibold text-slate-500 block">
                              শিক্ষার্থীর নাম
                            </span>
                            <h4 className="font-bold text-slate-800 text-sm">
                              {student.studentName || "প্রযোজ্য নয়"}
                            </h4>
                          </div>

                          <div>
                            <span className="text-[11px] font-semibold text-slate-500 block mb-1.5">
                              {isModelTestTab ? "বিষয়ভিত্তিক মডেল টেস্ট নম্বর" : "বিষয়ভিত্তিক সিটি নম্বর"}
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
                                        ? "bg-rose-50 text-rose-700 border-rose-200 font-bold"
                                        : "bg-slate-100 text-slate-800 border-slate-200/60 font-semibold"
                                    }`}
                                  >
                                    <span className="font-semibold">
                                      {formatSubjectName(subjName)}:
                                    </span>
                                    <span>
                                      {isAbsent
                                        ? "অনুঃ"
                                        : ctState.status === "present"
                                          ? toBengaliDigits(ctState.mark)
                                          : "-"}
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-center text-xs">
                            <div className="bg-slate-50 p-1.5 rounded">
                              <span className="text-[10px] text-slate-500 block">
                                {isModelTestTab ? "মোট মডেল টেস্ট নম্বর" : "মোট সিটি নম্বর"}
                              </span>
                              <span className="font-bold text-slate-800">
                                {calc.isAbsentAll
                                  ? "অনুঃ"
                                  : toBengaliDigits(calc.totalCTMarks)}
                              </span>
                            </div>
                            <div className="bg-slate-50 p-1.5 rounded">
                              <span className="text-[10px] text-slate-500 block">
                                {isModelTestTab ? "মডেল টেস্ট গড়" : "সিটি গড়"}
                              </span>
                              <span className="font-bold text-slate-800">
                                {calc.isAbsentAll
                                  ? "-"
                                  : toBengaliDigits(calc.averageCT)}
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
                        <tr className="bg-primary-dark text-amber-300">
                          <th className="p-2 border border-emerald-900 font-bold text-center w-12">
                            রোল
                          </th>
                          <th className="p-2 border border-emerald-900 font-bold text-center w-16">
                            আইডি
                          </th>
                          <th className="p-2 border border-emerald-900 font-bold text-left min-w-[130px] px-3">
                            শিক্ষার্থীর নাম
                          </th>

                          {allSubjectsList.map((subjectName, i) => (
                            <th
                              key={i}
                              className="p-1.5 border border-emerald-900 font-bold text-center whitespace-nowrap min-w-[50px]"
                            >
                              {formatSubjectName(subjectName)}
                            </th>
                          ))}

                          <th className="p-2 border border-emerald-900 font-bold text-center whitespace-nowrap w-20">
                            মোট নম্বর
                          </th>
                          <th className="p-2 border border-emerald-900 font-bold text-center whitespace-nowrap w-16">
                            গড়
                          </th>
                          <th className="p-2 border border-emerald-900 font-bold text-center whitespace-nowrap w-20">
                            {isModelTestTab ? "মেধাস্থান" : "সিটি মেধা"}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white/95">
                        {results.map((student) => {
                          const calc =
                            activeCTData.calcsMap.get(student.studentId) || {
                              totalCTMarks: 0,
                              averageCT: "0.00",
                              isAbsentAll: true,
                            };
                          const merit =
                            calc.isAbsentAll
                              ? "-"
                              : activeCTData.rankMap.get(student.studentId) || "-";
                          const isTied =
                            !calc.isAbsentAll &&
                            calc.totalCTMarks > 0 &&
                            activeCTData.tied.has(calc.totalCTMarks);

                          return (
                            <tr
                              key={student.studentId}
                              className={`border-b border-slate-200 transition-colors ${
                                isTied
                                  ? "bg-emerald-50/80 font-medium"
                                  : "hover:bg-slate-50 bg-white/90"
                              }`}
                            >
                              <td className="p-2 border border-slate-300 font-bold text-slate-700 text-center">
                                {student.roll
                                  ? toBengaliDigits(student.roll)
                                  : "প্রযোজ্য নয়"}
                              </td>
                              <td className="p-2 border border-slate-300 font-mono font-bold text-slate-800 text-center">
                                {toBengaliDigits(student.studentId)}
                              </td>
                              <td className="p-2 border border-slate-300 font-bold text-slate-900 text-left px-3 whitespace-nowrap">
                                {student.studentName || "প্রযোজ্য নয়"}
                              </td>

                              {allSubjectsList.map((subjName, idx) => {
                                const matchedSub = student.allSubjects?.find(
                                  (s) => s.subject === subjName,
                                );
                                if (!matchedSub) {
                                  return (
                                    <td
                                      key={idx}
                                      className="p-1.5 border border-slate-300 text-center text-slate-400"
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
                                      className="p-1.5 border border-slate-300 text-center font-bold text-rose-600 bg-rose-50"
                                    >
                                      অনুঃ
                                    </td>
                                  );
                                }

                                if (ctState.status === "empty") {
                                  return (
                                    <td
                                      key={idx}
                                      className="p-1.5 border border-slate-300 text-center text-slate-400"
                                    >
                                      -
                                    </td>
                                  );
                                }

                                return (
                                  <td
                                    key={idx}
                                    className="p-1.5 border border-slate-300 text-center font-bold text-slate-800"
                                  >
                                    {toBengaliDigits(ctState.mark)}
                                  </td>
                                );
                              })}

                              <td className="p-2 border border-slate-300 font-extrabold text-center text-slate-900 bg-slate-50/50">
                                {calc.isAbsentAll
                                  ? "অনুঃ"
                                  : toBengaliDigits(calc.totalCTMarks)}
                              </td>
                              <td className="p-2 border border-slate-300 font-semibold text-center text-slate-800">
                                {calc.isAbsentAll
                                  ? "-"
                                  : toBengaliDigits(calc.averageCT)}
                              </td>
                              <td className="p-2 border border-slate-300 font-black text-center text-primary-dark bg-emerald-50/40">
                                {merit !== "-" ? toBengaliDigits(merit) : "-"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* CT এক নজরে পরিসংখ্যান */}
                  <div className="text-[10px] sm:text-xs font-bold text-slate-800 bg-emerald-50/60 border border-emerald-100 rounded-lg mt-3 py-2 px-4 flex flex-wrap items-center justify-between gap-2 no-print">
                    <div className="flex items-center gap-3">
                      <span>
                        মোট পরীক্ষার্থী:{" "}
                        <strong className="text-slate-900 font-extrabold">
                          {toBengaliDigits(results.length)}
                        </strong>{" "}
                        জন
                      </span>
                      <span>•</span>
                      <span>
                        উপস্থিত:{" "}
                        <strong className="text-emerald-700 font-extrabold">
                          {toBengaliDigits(activeCTData.stats.presentStudents)}
                        </strong>{" "}
                        জন
                      </span>
                      <span>•</span>
                      <span>
                        অনুপস্থিত:{" "}
                        <strong className="text-rose-600 font-extrabold">
                          {toBengaliDigits(activeCTData.stats.absentCount)}
                        </strong>{" "}
                        জন
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span>
                        {isModelTestTab
                          ? "সর্বোচ্চ মডেল টেস্ট মার্ক:"
                          : "সর্বোচ্চ সিটি মার্ক:"}{" "}
                        <strong className="text-primary-dark font-black">
                          {toBengaliDigits(activeCTData.stats.highestMarks)}
                        </strong>
                      </span>
                      <span>•</span>
                      <span>
                        ক্লাস গড়:{" "}
                        <strong className="text-slate-900 font-extrabold">
                          {toBengaliDigits(activeCTData.stats.classAverage)}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {isAdmin && !isPublished && (
                <div className="bg-amber-100/70 border border-amber-300 rounded-lg p-3 text-xs text-amber-900 font-bold flex items-center gap-2 mb-4 no-print">
                  <span>⚠️</span>
                  এটি একটি অপ্রকাশিত ফলাফল। অ্যাডমিন প্রিভিউ হিসেবে আপনি এটি
                  দেখতে পাচ্ছেন। প্রকাশ করতে উপরের বাটনে চাপুন।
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
                  <div className="mb-3 border-b-2 border-slate-800 pb-2 print-page-break-avoid">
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
                          className="w-full h-auto max-h-34 object-fill mx-auto print:max-h-34"
                        />

                        <p className="text-[10px] sm:text-xs font-semibold text-slate-700">
                          শ্রেণি:{" "}
                          <span className="font-bold text-slate-900">
                            {selectedClass}
                          </span>{" "}
                          | পরীক্ষা:{" "}
                          <span className="font-bold text-slate-900">
                            {examType === "term1"
                              ? "প্রথম সাময়িক"
                              : examType === "term2"
                                ? "দ্বিতীয় সাময়িক"
                                : "বার্ষিক পরীক্ষা"}
                          </span>
                          <span> - </span>
                          <span>
                            {toBengaliDigits(
                              (year || "").split(/[-–/]/)[0].trim(),
                            )}
                          </span>
                        </p>
                      </div>

                      <div className="grading-box-container w-30 h-30 print:w-30 print:h-30 flex-shrink-0 flex justify-end">
                        <table className="grading-box-table w-full h-full border-collapse border border-slate-600 text-[6.5px] sm:text-[7px] leading-none text-center bg-white shadow-xs table-fixed">
                          <thead>
                            <tr className="bg-slate-100 text-slate-800 font-bold h-[16px]">
                              <th className="border border-slate-500 px-0.5 py-0 whitespace-nowrap">
                                নম্বর
                              </th>
                              <th className="border border-slate-500 px-0.5 py-0 whitespace-nowrap">
                                গ্রেড
                              </th>
                              <th className="border border-slate-500 px-0.5 py-0 whitespace-nowrap">
                                পয়েন্ট
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="h-[14px]">
                              <td className="border border-slate-400 px-0.5 py-0">
                                ৮০ - ১০০
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                A+
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0">
                                ৫.০০
                              </td>
                            </tr>
                            <tr className="h-[14px]">
                              <td className="border border-slate-400 px-0.5 py-0">
                                ৭০ - ৭৯
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                A
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0">
                                ৪.০০
                              </td>
                            </tr>
                            <tr className="h-[14px]">
                              <td className="border border-slate-400 px-0.5 py-0">
                                ৬০ - ৬৯
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                A-
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0">
                                ৩.০০
                              </td>
                            </tr>
                            <tr className="h-[14px]">
                              <td className="border border-slate-400 px-0.5 py-0">
                                ৫০ - ৫৯
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                B
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0">
                                ২.০০
                              </td>
                            </tr>
                            <tr className="h-[14px]">
                              <td className="border border-slate-400 px-0.5 py-0">
                                ৪০ - ৪৯
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0 font-bold">
                                C
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0">
                                ১.০০
                              </td>
                            </tr>
                            <tr className="h-[14px]">
                              <td className="border border-slate-400 px-0.5 py-0">
                                ০ - ৩৯
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0 font-bold text-red-600/30 grading-fail">
                                F
                              </td>
                              <td className="border border-slate-400 px-0.5 py-0">
                                ০.০০
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* মোবাইল ভিউ (স্ক্রিন অনলি) */}
                  <div className="block sm:hidden divide-y divide-slate-200 bg-white/90 no-print relative z-10">
                    {results.map((student) => {
                      const calc =
                        studentCalculationsMap.get(student.studentId) || {};
                      const merit =
                        calc.hasFailed || calc.isAbsentAll
                          ? "-"
                          : meritRankMap.get(student.studentId) || "-";
                      const isTied = tiedMarksSet.has(calc.totalMarks);

                      return (
                        <div
                          key={student.studentId}
                          className={`p-4 space-y-3 ${
                            isTied
                              ? "bg-green-50/80 border-l-4 border-green-500"
                              : ""
                          }`}
                        >
                          <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                            <div className="flex items-center gap-2">
                              <span className="bg-primary-dark text-amber-300 font-bold px-2 py-0.5 rounded text-xs">
                                রোল:{" "}
                                {student.roll
                                  ? toBengaliDigits(student.roll)
                                  : "প্রযোজ্য নয়"}
                              </span>
                              <span className="font-mono font-bold text-slate-700 text-xs">
                                আইডি: {toBengaliDigits(student.studentId)}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] text-slate-500 block leading-tight">
                                মেধাস্থান
                              </span>
                              <span className="font-extrabold text-primary-dark text-sm">
                                {merit !== "-" ? toBengaliDigits(merit) : "-"}
                              </span>
                            </div>
                          </div>

                          <div>
                            <span className="text-[11px] font-semibold text-slate-500 block">
                              শিক্ষার্থীর নাম
                            </span>
                            <h4 className="font-bold text-slate-800 text-sm">
                              {student.studentName || "প্রযোজ্য নয়"}
                            </h4>
                          </div>

                          <div>
                            <span className="text-[11px] font-semibold text-slate-500 block mb-1.5">
                              বিষয়ভিত্তিক নম্বর
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {sortSubjectsByClassOrder(
                                (student.allSubjects || []).filter(
                                  (s) =>
                                    !isModelTestOnlyRecord(s) &&
                                    !shouldExcludeSpokenEnglishForTerm(
                                      s,
                                      examType,
                                    ),
                                ),
                                selectedClass,
                                syllabusMap,
                                (s) => s?.subject,
                              ).map((sub, idx) => {
                                const termData = sub[examType] || {};
                                const state = getSemesterMarkState(termData);
                                const isAbsent =
                                  state.status === "absent" ||
                                  state.status === "empty";
                                const subTotal = isAbsent ? 0 : state.total;
                                const isSubjectFailed = isAbsent || subTotal < 40;
                                const isFailedCell =
                                  !isPublished && calc?.hasFailed && isSubjectFailed;

                                return (
                                  <span
                                    key={idx}
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs border ${
                                      isFailedCell || isAbsent
                                        ? "bg-red-100 text-red-700 border-red-300 font-bold"
                                        : "bg-slate-100 text-slate-800 border-slate-200/60 font-semibold"
                                    }`}
                                  >
                                    <span className="font-semibold">
                                      {formatSubjectName(sub.subject)}:
                                    </span>
                                    <span>
                                      {isAbsent
                                        ? "অনুপস্থিত"
                                        : toBengaliDigits(subTotal)}
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center text-xs">
                            <div className="bg-slate-50 p-1.5 rounded">
                              <span className="text-[10px] text-slate-500 block">
                                মোট মার্ক
                              </span>
                              <span className="font-bold text-slate-800">
                                {calc.isAbsentAll
                                  ? "অনুঃ"
                                  : toBengaliDigits(calc.totalMarks)}
                              </span>
                            </div>
                            <div className="bg-slate-50 p-1.5 rounded">
                              <span className="text-[10px] text-slate-500 block">
                                জিপিএ
                              </span>
                              <span className="font-bold text-slate-800">
                                {toBengaliDigits(calc.gpa)}
                              </span>
                            </div>
                            <div className="bg-slate-50 p-1.5 rounded">
                              <span className="text-[10px] text-slate-500 block">
                                গ্রেড
                              </span>
                              <span
                                className={`font-bold ${
                                  calc.grade === "F"
                                    ? "text-red-600/30"
                                    : calc.grade === "অসম্পূর্ণ" ||
                                        calc.grade === "অনুঃ"
                                      ? "text-slate-900"
                                      : "text-emerald-700"
                                }`}
                              >
                                {calc.grade}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* ২. ডেস্কটপ ও প্রিন্ট টেবিল ভিউ */}
                  <div className="hidden sm:block print-only overflow-x-auto relative z-10">
                    <table className="main-result-table w-full text-left border-collapse text-[10px] sm:text-xs">
                      <thead>
                        <tr className="bg-primary-dark text-amber-300">
                          <th className="p-1.5 border border-emerald-900 font-bold text-center w-10">
                            রোল
                          </th>
                          <th className="p-1.5 border border-emerald-900 font-bold w-16">
                            আইডি
                          </th>
                          <th className="p-1.5 border border-emerald-900 font-bold min-w-[120px]">
                            শিক্ষার্থীর নাম
                          </th>

                          {allSubjectsList.map((subjectName, i) => (
                            <th
                              key={i}
                              className="p-1 border border-emerald-900 font-bold text-center whitespace-nowrap"
                            >
                              {formatSubjectName(subjectName)}
                            </th>
                          ))}

                          <th className="p-1.5 border border-emerald-900 font-bold text-center whitespace-nowrap">
                            মোট মার্ক
                          </th>
                          <th className="p-1.5 border border-emerald-900 font-bold text-center whitespace-nowrap">
                            গড়
                          </th>
                          <th className="p-1.5 border border-emerald-900 font-bold text-center whitespace-nowrap">
                            মোট পয়েন্ট
                          </th>
                          <th className="p-1.5 border border-emerald-900 font-bold text-center whitespace-nowrap">
                            জিপিএ
                          </th>
                          <th className="p-1.5 border border-emerald-900 font-bold text-center whitespace-nowrap">
                            গ্রেড
                          </th>
                          <th className="p-1.5 border border-emerald-900 font-bold text-center whitespace-nowrap">
                            মেধাস্থান
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white/90">
                        {results.map((student) => {
                          const calc =
                            studentCalculationsMap.get(student.studentId) || {};
                          const merit =
                            calc.hasFailed || calc.isAbsentAll
                              ? "-"
                              : meritRankMap.get(student.studentId) || "-";
                          const isTied = tiedMarksSet.has(calc.totalMarks);

                          return (
                            <tr
                              key={student.studentId}
                              className={`border-b border-slate-200 ${
                                isTied
                                  ? "bg-green-100 dark:bg-green-950/30 tied-row"
                                  : "hover:bg-slate-50 bg-white/90"
                              }`}
                            >
                              <td className="p-1.5 border border-slate-300 font-bold text-slate-700 text-center">
                                {student.roll
                                  ? toBengaliDigits(student.roll)
                                  : "প্রযোজ্য নয়"}
                              </td>
                              <td className="p-1.5 border border-slate-300 font-mono font-bold text-slate-800">
                                {toBengaliDigits(student.studentId)}
                              </td>
                              <td className="p-1.5 border border-slate-300 font-bold text-slate-900 whitespace-nowrap">
                                {student.studentName || "প্রযোজ্য নয়"}
                              </td>

                              {allSubjectsList.map((subjName, idx) => {
                                const matchedSub = student.allSubjects?.find(
                                  (s) => s.subject === subjName,
                                );
                                if (!matchedSub) {
                                  return (
                                    <td
                                      key={idx}
                                      className="p-1 border border-slate-300 text-center text-slate-400"
                                    >
                                      -
                                    </td>
                                  );
                                }

                                const termData = matchedSub[examType] || {};
                                const state = getSemesterMarkState(termData);
                                const isAbsent =
                                  state.status === "absent" ||
                                  state.status === "empty";

                                const subTotal = isAbsent ? 0 : state.total;
                                const isSubjectFailed = isAbsent || subTotal < 40;
                                const isFailedCell =
                                  !isPublished && calc?.hasFailed && isSubjectFailed;

                                if (isAbsent) {
                                  return (
                                    <td
                                      key={idx}
                                      title="অনুপস্থিত"
                                      className={`p-1 border border-slate-300 text-center font-bold text-[9.5px] sm:text-[10px] print:text-[8px] whitespace-nowrap ${
                                        isFailedCell
                                          ? "failed-subject-cell"
                                          : "text-rose-600"
                                      }`}
                                    >
                                      অনুপস্থিত
                                    </td>
                                  );
                                }

                                return (
                                  <td
                                    key={idx}
                                    className={`p-1 border border-slate-300 text-center font-semibold ${
                                      isFailedCell
                                        ? "failed-subject-cell"
                                        : "text-slate-900"
                                    }`}
                                  >
                                    {toBengaliDigits(subTotal)}
                                  </td>
                                );
                              })}

                              <td className="p-1.5 border border-slate-300 font-bold text-center text-slate-900">
                                {calc.isAbsentAll
                                  ? "অনুঃ"
                                  : toBengaliDigits(calc.totalMarks)}
                              </td>
                              <td className="p-1.5 border border-slate-300 font-semibold text-center text-slate-800">
                                {calc.isAbsentAll
                                  ? "-"
                                  : toBengaliDigits(calc.average)}
                              </td>
                              <td className="p-1.5 border border-slate-300 font-semibold text-center text-slate-800">
                                {calc.isAbsentAll
                                  ? "-"
                                  : toBengaliDigits(calc.totalGradePoints)}
                              </td>
                              <td className="p-1.5 border border-slate-300 font-bold text-center text-slate-900">
                                {toBengaliDigits(calc.gpa)}
                              </td>
                              <td
                                className={`p-1.5 border border-slate-300 font-bold text-center ${
                                  calc.grade === "F"
                                    ? "text-red-600/30 grade-f"
                                    : calc.grade === "অসম্পূর্ণ" ||
                                        calc.grade === "অনুঃ" ||
                                        calc.grade === "ABS"
                                      ? "text-slate-900 grade-incomplete"
                                      : "text-emerald-700"
                                }`}
                              >
                                {calc.grade}
                              </td>
                              <td className="p-1.5 border border-slate-300 font-bold text-center text-primary-dark">
                                {merit !== "-" ? toBengaliDigits(merit) : "-"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* এক নজরে পরিসংখ্যান */}
                  <div className="text-[10px] sm:text-xs font-bold text-slate-800 bg-white/95 rounded-lg mt-1.5 py-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 print-page-break-avoid">
                    <span>
                      মোট পরীক্ষার্থী:{" "}
                      <strong className="text-slate-900">
                        {toBengaliDigits(totalStudents)}
                      </strong>{" "}
                      জন,
                    </span>
                    <span>
                      পাশ করেছে:{" "}
                      <strong className="text-emerald-700">
                        {toBengaliDigits(passedCount)}
                      </strong>{" "}
                      জন,
                    </span>
                    <span>
                      পাসের হার:{" "}
                      <strong className="text-primary-dark">
                        {toBengaliDigits(passRate)}%
                      </strong>
                      ,
                    </span>
                    <span>
                      অকৃতকার্য:{" "}
                      <strong className="text-rose-600">
                        {toBengaliDigits(failedCount)}
                      </strong>{" "}
                      জন,
                    </span>
                    <span>
                      অনুপস্থিত:{" "}
                      <strong className="text-amber-600">
                        {toBengaliDigits(absentCount)}
                      </strong>{" "}
                      জন।
                    </span>
                  </div>
                </div>

                {/* ৫. ফুটার লেআউট (স্বাক্ষর এরিয়া এবং সোশ্যাল ও কন্টাক্ট ইনফো) */}
                <div className="mt-auto pt-2 print-page-break-avoid relative z-10 print-footer-container">
                  <PrintSignatures
                    variant="large"
                    controllerSignatureSrc={controllerSignatureSrc}
                    principalSignatureSrc={principalSignatureSrc}
                    controllerLabel="পরীক্ষা নিয়ন্ত্রক"
                  />

                  <PrintSocialFooter
                    className="relative z-10 pt-2 border-t border-gray-300 print-social-info"
                    innerClassName="flex flex-wrap justify-center items-center gap-x-2.5 gap-y-0.5 text-[8.5px] sm:text-[9px] font-semibold text-gray-800"
                  />
                </div>
              </div>
                </>
              )}
            </div>
          )}

          {results.length > 0 && (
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
              examType={examType}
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

export default function ClassResultView({ initialData = null }) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-slate-500 font-medium">
          লোড হচ্ছে...
        </div>
      }
    >
      <ClassWiseResultContent initialData={initialData} />
    </Suspense>
  );
}
