"use client";

import { serverRequest } from "@/lib/serverActionClient";
import { useState, useEffect, useCallback, useMemo, useRef, Suspense } from "react";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import { formatAcademicYear } from "@/lib/academicYear";
import {
  RECENT_SESSION_YEARS,
  toBengaliDigits,
  toEnglishDigits,
} from "@/lib/studentUtils";
import Pagination from "@/components/dashboard/Pagination";
import useUrlPagination from "@/hooks/useUrlPagination";
import { getOrderedSubjectsForClass } from "@/lib/subjectConfig";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:5000"
).replace(/\/$/, "");

const normalizeMarkValue = (val) => {
  if (val === undefined || val === null) return "";
  const str = toEnglishDigits(String(val)).trim();
  if (!str) return "";
  if (/^(a|abs|absent|অনুঃ)$/i.test(str)) return "A";
  const num = Number(str);
  return Number.isFinite(num) && num >= 0 ? num : NaN;
};

function TeacherMarkInputContent({ initialData = null }) {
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
  const [selectedSubject, setSelectedSubject] = useState("কুরআন ও তাজভীদ-০১");
  const [examType, setExamType] = useState("annual");
  const [year, setYear] = useState("২০২৬");

  // ডায়নামিক সিলেবাস স্টেট (MongoDB syllabus কালেকশন থেকে)
  const [syllabusMap, setSyllabusMap] = useState(
    () => initialData?.syllabus?.classSubjects || {},
  );
  const [syllabusCategories, setSyllabusCategories] = useState(
    () => initialData?.syllabus?.categories || {},
  );

  useEffect(() => {
    const fetchSyllabus = async () => {
      try {
        const res = await serverRequest(`${API_BASE_URL}/api/syllabus`, {
          cache: "no-store",
        });
        const result = await res.json();
        if (result.success && result.classSubjects) {
          setSyllabusMap(result.classSubjects);
          if (result.categories) setSyllabusCategories(result.categories);
        }
      } catch (err) {
        console.error("Syllabus fetch error:", err);
      }
    };
    fetchSyllabus();
  }, []);

  const availableSubjects = useMemo(() => {
    return getOrderedSubjectsForClass(selectedClass, syllabusMap);
  }, [syllabusMap, selectedClass]);

  const activeSubject =
    availableSubjects.includes(selectedSubject)
      ? selectedSubject
      : availableSubjects[0] || "";

  const normalizedYear = useMemo(() => {
    return toBengaliDigits(formatAcademicYear(year)) || "২০২৬";
  }, [year]);

  const [studentsMarksList, setStudentsMarksList] = useState([]);
  const [isDirty, setIsDirty] = useState(false);

  const [isPublished, setIsPublished] = useState(false);
  const [isCTPublished, setIsCTPublished] = useState(false);
  const [isModelTestPublished, setIsModelTestPublished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // রেস কন্ডিশন রোধ করার জন্য রিকোয়েস্ট ট্র্যাকার
  const fetchReqIdRef = useRef(0);

  // পেজিনেশন স্টেটসমূহ
  const [totalPages, setTotalPages] = useState(1);
  const [totalStudents, setTotalStudents] = useState(0);

  const isModelTestMode = examType === "modelTest";

  // সাময়িক, সিটি ও মডেল টেস্ট আলাদাভাবে প্রকাশিত হলে নন-অ্যাডমিনদের জন্য আলাদা লক স্টেট
  const isModelTestLocked = isModelTestPublished && !isAdmin;
  const isCtLocked = isCTPublished && !isAdmin;
  const isExamLocked = isPublished && !isAdmin;
  const isLocked = isModelTestMode
    ? isModelTestLocked
    : isCtLocked && isExamLocked;

  // অসংরক্ষিত পরিবর্তনের ক্ষেত্রে সতর্কবার্তা হেলপার
  const confirmDiscardIfNeeded = useCallback(() => {
    if (!isDirty) return true;
    const confirmed = window.confirm(
      "আপনার পরিবর্তনগুলো এখনো সংরক্ষণ করা হয়নি। পেজ বা ফিল্টার পরিবর্তন করলে অসংরক্ষিত নম্বরগুলো মুছে যাবে। আপনি কি নিশ্চিত?",
    );
    if (confirmed) {
      setIsDirty(false);
    }
    return confirmed;
  }, [isDirty]);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // ২. শ্রেণি, বিষয়, পরীক্ষা ও বছর পরিবর্তন হলে শিক্ষার্থীদের তথ্য ও পূর্বের নম্বর ফেচ করা (পেজিনেটেড)
  const fetchClassData = useCallback(async () => {
    if (!selectedClass) return;

    const reqId = ++fetchReqIdRef.current;
    setLoading(true);
    try {
      // ১ম ধাপ: ব্যাকএন্ড থেকে Approved ও Active শিক্ষার্থীদের তালিকা নিয়ে আসা (পেজিনেটেড)
      const params = new URLSearchParams({
        class: selectedClass,
        status: "approved",
        activity: "active",
        page: String(currentPage),
        limit: String(currentLimit),
      });
      const studentRes = await serverRequest(
        `${API_BASE_URL}/api/students?${params.toString()}`,
        { cache: "no-store" },
      );
      if (!studentRes.ok) {
        throw new Error(`Failed to fetch students: ${studentRes.status}`);
      }
      const studentData = await studentRes.json();

      if (reqId !== fetchReqIdRef.current) return;

      let rawStudents = [];
      if (studentData.success && Array.isArray(studentData.data)) {
        rawStudents = [...studentData.data].sort(
          (a, b) =>
            (parseInt(toEnglishDigits(a.roll), 10) || Infinity) -
            (parseInt(toEnglishDigits(b.roll), 10) || Infinity),
        );
        setTotalPages(studentData.totalPages || 1);
        setTotalStudents(studentData.total || studentData.totalCount || 0);
      } else {
        setTotalPages(1);
        setTotalStudents(0);
      }

      // যদি কোনো বিষয় সিলেক্ট করা না থাকে
      if (!activeSubject) {
        const initialList = rawStudents.map((student) => ({
          studentId: student.studentId || "",
          studentName:
            student.studentNameBangla || student.studentNameEnglish || "N/A",
          roll: student.roll || "N/A",
          ctMark: "",
          examMark: "",
          modelTestMark: "",
        }));
        setStudentsMarksList(initialList);
        setIsDirty(false);
        return;
      }

      // ২য় ধাপ: /api/marks/get থেকে সরাসরি ওই বিষয় ও ক্লাসের মার্কস ও পাবলিশ স্ট্যাটাস আনা
      const markQueryParams = new URLSearchParams({
        class: selectedClass,
        subject: activeSubject,
        year: normalizedYear,
        examType: examType,
      });

      const marksRes = await serverRequest(
        `${API_BASE_URL}/api/marks/get?${markQueryParams.toString()}`,
        {
          cache: "no-store",
          headers: {
            "x-user-email": userRef.current?.email || "",
            "x-user-role": userRef.current?.role || "",
          },
        },
      );
      if (!marksRes.ok) {
        throw new Error(`Failed to fetch marks: ${marksRes.status}`);
      }
      const marksResult = await marksRes.json();

      if (reqId !== fetchReqIdRef.current) return;

      setIsPublished(Boolean(marksResult.isPublished));
      setIsCTPublished(Boolean(marksResult.isCTPublished));
      setIsModelTestPublished(Boolean(marksResult.isModelTestPublished));

      let existingMarksMap = {};

      if (marksResult.success && Array.isArray(marksResult.data)) {
        marksResult.data.forEach((item) => {
          const termData = item[examType] || {};
          const mtData = item.modelTest || {};
          const rawKey = String(item.studentId ?? "").trim();
          const normKey = toEnglishDigits(rawKey);
          const entry = {
            ctMark:
              termData.ct !== undefined && termData.ct !== null
                ? termData.ct
                : "",
            examMark:
              termData.exam !== undefined && termData.exam !== null
                ? termData.exam
                : "",
            modelTestMark:
              mtData.mark !== undefined && mtData.mark !== null
                ? mtData.mark
                : "",
          };
          if (rawKey) existingMarksMap[rawKey] = entry;
          if (normKey) existingMarksMap[normKey] = entry;
        });
      }

      // ৩য় ধাপ: শিক্ষার্থীদের লিস্ট এবং মার্কস মার্জ করা
      const mergedList = rawStudents.map((student) => {
        const id = String(student.studentId ?? "").trim();
        const existing =
          existingMarksMap[id] || existingMarksMap[toEnglishDigits(id)];

        return {
          studentId: student.studentId,
          studentName:
            student.studentNameBangla || student.studentNameEnglish || "N/A",
          roll: student.roll || "N/A",
          ctMark: existing ? existing.ctMark : "",
          examMark: existing ? existing.examMark : "",
          modelTestMark: existing ? existing.modelTestMark : "",
        };
      });

      setStudentsMarksList(mergedList);
      setIsDirty(false);
    } catch (error) {
      if (reqId !== fetchReqIdRef.current) return;
      console.error("Data fetch error:", error);
      toast.error("শিক্ষার্থীদের তথ্য পেতে সমস্যা হয়েছে!");
    } finally {
      if (reqId === fetchReqIdRef.current) {
        setLoading(false);
      }
    }
  }, [
    selectedClass,
    activeSubject,
    examType,
    normalizedYear,
    currentPage,
    currentLimit,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchClassData();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchClassData]);

  // ইনপুট টাইপ পরিবর্তন হ্যান্ডেল করা
  const handleMarkChange = (index, field, value) => {
    if (field === "modelTestMark" && isModelTestLocked) return;
    if (field === "ctMark" && isCtLocked) return;
    if (field === "examMark" && isExamLocked) return;
    setIsDirty(true);
    setStudentsMarksList((prevList) => {
      const updated = [...prevList];
      updated[index] = {
        ...updated[index],
        [field]: value,
      };
      return updated;
    });
  };

  // সকল শিক্ষার্থীর মার্কস একসাথে সাবমিট করা
  const handleSubmitAllMarks = async (e) => {
    e.preventDefault();
    if (studentsMarksList.length === 0) return;

    if (isLocked) {
      toast.error("ফলাফল প্রকাশিত থাকায় আপনি নম্বর পরিবর্তন করতে পারবেন না।");
      return;
    }

    if (!selectedClass || !activeSubject) {
      toast.error("অনুগ্রহ করে শ্রেণি এবং বিষয় নির্বাচন করুন।");
      return;
    }

    // সাবমিট করার পূর্বে বাংলা ডিজিটকে ইংরেজি ডিজিটে রূপান্তর ও ভ্যালিডেশন চেক
    const normalizedMarksData = [];
    for (let i = 0; i < studentsMarksList.length; i++) {
      const st = studentsMarksList[i];
      if (isModelTestMode) {
        const normMt = normalizeMarkValue(st.modelTestMark);
        if (Number.isNaN(normMt)) {
          toast.error(
            `শিক্ষার্থী "${st.studentName}" (রোল: ${st.roll}, আইডি: ${st.studentId})-এর জন্য সঠিক মডেল টেস্ট নম্বর অথবা অনুপস্থিত হলে 'A' লিখুন।`,
          );
          return;
        }
        normalizedMarksData.push({
          ...st,
          studentId: String(st.studentId ?? "").trim(),
          modelTestMark: normMt,
        });
      } else {
        const normCt = normalizeMarkValue(st.ctMark);
        const normExam = normalizeMarkValue(st.examMark);

        if (Number.isNaN(normCt) || Number.isNaN(normExam)) {
          toast.error(
            `শিক্ষার্থী "${st.studentName}" (রোল: ${st.roll}, আইডি: ${st.studentId})-এর জন্য সঠিক নম্বর অথবা অনুপস্থিত হলে 'A' লিখুন।`,
          );
          return;
        }

        normalizedMarksData.push({
          ...st,
          studentId: String(st.studentId ?? "").trim(),
          ctMark: normCt,
          examMark: normExam,
        });
      }
    }

    setSaving(true);
    try {
      const payload = {
        class: selectedClass.trim(),
        subject: activeSubject.trim(),
        examType: examType,
        year: normalizedYear,
        marksData: normalizedMarksData,
        teacher: userRef.current?.email || "",
        teacherEmail: userRef.current?.email || "",
        userRole: userRef.current?.role || "",
      };

      const response = await serverRequest(`${API_BASE_URL}/api/marks/input`, {
        method: "POST",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userRef.current?.email || "",
          "x-user-role": userRef.current?.role || "",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result || result.success !== true) {
        toast.error(
          result?.message ||
          `সংরক্ষণ করতে ব্যর্থ হয়েছে (স্ট্যাটাস: ${response.status})।`,
        );
        return;
      }

      // ডেটাবেজে সঠিকভাবে সংরক্ষিত হয়েছে কিনা তা নিশ্চিত করতে পুনরায় ডাটা ফেচ করা
      await fetchClassData();
      setIsDirty(false);
      toast.success(result.message || "মার্কস সফলভাবে সংরক্ষণ করা হয়েছে!");
    } catch (error) {
      console.error("Submit error:", error);
      toast.error("সার্ভার কানেকশনে সমস্যা হয়েছে!");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 bg-slate-50 dark:bg-surface-dark min-h-screen">
      <div className="w-full max-w-[1440px] mx-auto space-y-4 sm:space-y-6 font-bornomala text-slate-800 antialiased selection:bg-primary selection:text-white">
        {/* হেডার */}
        <div className="border-b border-slate-100 dark:border-slate-800 pb-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-primary-dark dark:text-emerald-450">
                শ্রেণিভিত্তিক মার্কস ইনপুট ও আপডেট
              </h1>
              {isModelTestMode ? (
                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${isModelTestPublished
                    ? "bg-indigo-50 text-indigo-700 border-indigo-300 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800"
                    : "bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                    }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${isModelTestPublished ? "bg-indigo-500" : "bg-slate-400"
                      }`}
                  ></span>
                  মডেল টেস্ট: {isModelTestPublished ? "প্রকাশিত" : "অপ্রকাশিত"}
                </span>
              ) : (
                <>
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${isPublished
                      ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800"
                      : "bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                      }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${isPublished ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                    ></span>
                    সাময়িক: {isPublished ? "প্রকাশিত" : "অপ্রকাশিত"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${isCTPublished
                      ? "bg-teal-50 text-teal-700 border-teal-300 dark:bg-teal-950/40 dark:text-teal-400 dark:border-teal-800"
                      : "bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                      }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${isCTPublished ? "bg-teal-500" : "bg-slate-400"
                        }`}
                    ></span>
                    সিটি (CT): {isCTPublished ? "প্রকাশিত" : "অপ্রকাশিত"}
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              শ্রেণি ও বিষয় নির্বাচন করুন। পূর্বে ইনপুট করা নম্বর থাকলে তা দেখা
              যাবে, অন্যথায় খালি থাকবে।
            </p>
          </div>

          {user?.email && (
            <div className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-750 self-start sm:self-auto">
              শিক্ষক/ব্যবহারকারী:{" "}
              <span className="font-bold text-slate-700 dark:text-slate-200">
                {user.email}
              </span>
            </div>
          )}
        </div>

        {/* লক স্ট্যাটাস সতর্কতা নোটিশ (নন-অ্যাডমিনের জন্য) */}
        {(isModelTestMode ? isModelTestLocked : isCtLocked || isExamLocked) && (
          <div className="mb-6 p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-xl flex items-start sm:items-center gap-3 text-rose-800 dark:text-rose-300 text-xs sm:text-sm font-semibold shadow-sm">
            <span className="text-2xl">🔒</span>
            <div>
              <p className="font-bold text-rose-900 dark:text-rose-200">
                {isModelTestMode
                  ? "মডেল টেস্ট ফলাফল ইতোমধ্যে প্রকাশিত হয়েছে"
                  : isLocked
                    ? "সিটি ও সাময়িক উভয় ফলাফল ইতোমধ্যে প্রকাশিত হয়েছে"
                    : isCtLocked
                      ? "সিটি (CT) ফলাফল ইতোমধ্যে প্রকাশিত হয়েছে"
                      : "সাময়িক ফলাফল ইতোমধ্যে প্রকাশিত হয়েছে"}
              </p>
              <p className="text-xs text-rose-700 dark:text-rose-400 mt-0.5">
                {isModelTestMode
                  ? "মডেল টেস্ট ফলাফল প্রকাশিত থাকায় ইনপুট ফিল্ড লক করা হয়েছে। শুধুমাত্র অ্যাডমিন এটি সম্পাদনা করতে পারবেন।"
                  : isLocked
                    ? "তথ্যের নিরাপত্তা নিশ্চিত করতে সকল ইনপুট ফিল্ড ও সংরক্ষণ বাটন লক করা হয়েছে। শুধুমাত্র অ্যাডমিন এটি সম্পাদনা করতে পারবেন।"
                    : isCtLocked
                      ? "সিটি (CT) নম্বর ফিল্ড লক করা হয়েছে; তবে আপনি এখনো প্রধান (সাময়িক) পরীক্ষার নম্বর ইনপুট ও সংরক্ষণ করতে পারবেন।"
                      : "প্রধান (সাময়িক) পরীক্ষার নম্বর ফিল্ড লক করা হয়েছে; তবে আপনি এখনো সিটি নম্বর ইনপুট ও সংরক্ষণ করতে পারবেন।"}
              </p>
            </div>
          </div>
        )}

        {/* অ্যাডমিন ওভাররাইড নোটিশ (ফলাফল প্রকাশিত হলে অ্যাডমিনদের জন্য) */}
        {(isModelTestMode
          ? isModelTestPublished
          : isPublished || isCTPublished) &&
          isAdmin && (
          <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl flex items-start sm:items-center gap-3 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-semibold shadow-sm">
            <span className="text-2xl">🛡️</span>
            <div>
              <p className="font-bold text-emerald-900 dark:text-emerald-200">
                অ্যাডমিন এডিট মোড সক্রিয়
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
                ফলাফল ইতোমধ্যে প্রকাশিত হওয়া সত্ত্বেও অ্যাডমিন প্রিভিলেজ থাকায়
                আপনি শিক্ষার্থীদের মার্কস সংশোধন ও আপডেট করতে পারবেন।
              </p>
            </div>
          </div>
        )}

        {/* ফিল্টার বক্স */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-100 dark:border-emerald-900/30 mb-6">
          {/* শ্রেণি সিলেক্ট */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-350 mb-1.5">
              শ্রেণি নির্বাচন করুন *
            </label>
            <select
              value={selectedClass}
              onChange={(e) => {
                if (!confirmDiscardIfNeeded()) return;
                const newClass = e.target.value;
                setSelectedClass(newClass);
                const subs = getOrderedSubjectsForClass(newClass, syllabusMap);
                setSelectedSubject(subs[0] || "");
                resetPageToFirst();
              }}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-750 text-slate-800 dark:text-slate-200 text-xs sm:text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              {Object.keys(syllabusCategories).length > 0 ? (
                Object.entries(syllabusCategories).map(([dept, classes]) => (
                  <optgroup
                    key={dept}
                    label={`-- ${dept} --`}
                    className="dark:bg-slate-900"
                  >
                    {classes.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </optgroup>
                ))
              ) : (
                <>
                  <optgroup label="-- প্রি-হিফজ --" className="dark:bg-slate-900">
                    <option value="কায়দা/আমপারা">কায়দা/আমপারা</option>
                    <option value="নাজেরা">নাজেরা</option>
                  </optgroup>
                  <optgroup label="-- হিফজ --" className="dark:bg-slate-900">
                    <option value="সবক">সবক</option>
                    <option value="শুনানি">শুনানি</option>
                  </optgroup>
                  <optgroup
                    label="-- প্রাক-প্রাথমিক --"
                    className="dark:bg-slate-900"
                  >
                    <option value="প্লে">প্লে</option>
                    <option value="নার্সারি">নার্সারি</option>
                  </optgroup>
                  <optgroup label="-- প্রাথমিক --" className="dark:bg-slate-900">
                    <option value="প্রথম">প্রথম</option>
                    <option value="দ্বিতীয়">দ্বিতীয়</option>
                    <option value="তৃতীয়">তৃতীয়</option>
                    <option value="চতুর্থ">চতুর্থ</option>
                    <option value="পঞ্চম">পঞ্চম</option>
                  </optgroup>
                  <optgroup label="-- মাধ্যমিক --" className="dark:bg-slate-900">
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

          {/* বিষয় সিলেক্ট */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-350 mb-1.5">
              বিষয় নির্বাচন করুন *
            </label>
            <select
              value={activeSubject}
              onChange={(e) => {
                if (!confirmDiscardIfNeeded()) return;
                setSelectedSubject(e.target.value);
                resetPageToFirst();
              }}
              disabled={!availableSubjects.length}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-750 text-slate-800 dark:text-slate-200 text-xs sm:text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-emerald-600 focus:outline-none disabled:bg-slate-100 dark:disabled:bg-slate-800/40"
            >
              {availableSubjects.length === 0 ? (
                <option value="">বিষয় পাওয়া যায়নি</option>
              ) : (
                availableSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* টার্ম/পরীক্ষা সিলেক্ট */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-350 mb-1.5">
              পরীক্ষার ধরন *
            </label>
            <select
              value={examType}
              onChange={(e) => {
                if (!confirmDiscardIfNeeded()) return;
                setExamType(e.target.value);
                resetPageToFirst();
              }}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-750 text-slate-800 dark:text-slate-200 text-xs sm:text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              <option value="term1">প্রথম সাময়িক পরীক্ষা</option>
              <option value="term2">দ্বিতীয় সাময়িক পরীক্ষা</option>
              <option value="annual">বার্ষিক পরীক্ষা</option>
              <option value="modelTest">মডেল টেস্ট (স্বতন্ত্র)</option>
            </select>
          </div>

          {/* শিক্ষাবর্ষ */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-350 mb-1.5">
              শিক্ষাবর্ষ *
            </label>
            <select
              value={normalizedYear}
              onChange={(e) => {
                if (!confirmDiscardIfNeeded()) return;
                setYear(toBengaliDigits(formatAcademicYear(e.target.value)));
                resetPageToFirst();
              }}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-750 text-slate-800 dark:text-slate-200 text-xs sm:text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              {RECENT_SESSION_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* টেবিল লিস্ট */}
        {loading ? (
          <div className="py-12 text-center text-slate-500 dark:text-slate-400 text-sm">
            শিক্ষার্থীদের তথ্য লোড হচ্ছে...
          </div>
        ) : studentsMarksList.length === 0 ? (
          <div className="py-12 text-center bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-sm">
            এই শ্রেণির কোনো অনুমোদিত (Approved) শিক্ষার্থীর তথ্য পাওয়া যায়নি।
          </div>
        ) : (
          <form onSubmit={handleSubmitAllMarks}>
            <div className="mb-6 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead className="hidden sm:table-header-group">
                  <tr className="bg-primary-dark dark:bg-emerald-950 text-amber-300 dark:text-amber-450">
                    <th className="p-3 border border-emerald-800 dark:border-slate-850 font-bold w-16 text-center">
                      রোল
                    </th>
                    <th className="p-3 border border-emerald-800 dark:border-slate-850 font-bold w-28">
                      আইডি
                    </th>
                    <th className="p-3 border border-emerald-800 dark:border-slate-850 font-bold">
                      শিক্ষার্থীর নাম
                    </th>
                    {isModelTestMode ? (
                      <th className="p-3 border border-emerald-800 dark:border-slate-850 font-bold text-center w-44">
                        মডেল টেস্ট নম্বর
                      </th>
                    ) : (
                      <>
                        <th className="p-3 border border-emerald-800 dark:border-slate-850 font-bold text-center w-36">
                          সিটি
                        </th>
                        <th className="p-3 border border-emerald-800 dark:border-slate-850 font-bold text-center w-36">
                          প্রধান পরীক্ষা
                        </th>
                      </>
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-slate-850 bg-white dark:bg-surface-dark-elevated sm:divide-slate-100 dark:sm:divide-slate-800">
                  {studentsMarksList.map((student, idx) => (
                    <tr
                      key={student.studentId || idx}
                      className="flex flex-col p-4 border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors sm:table-row sm:p-0 sm:border-none"
                    >
                      <td className="p-1 sm:p-3 border-none sm:border sm:border-slate-100 dark:sm:border-slate-850 font-bold text-slate-600 dark:text-slate-350 text-left sm:text-center flex justify-between items-center sm:table-cell before:content-['রোল:'] before:font-bold before:text-slate-500 sm:before:content-none">
                        <span>{student.roll}</span>
                      </td>

                      <td className="p-1 sm:p-3 border-none sm:border sm:border-slate-100 dark:sm:border-slate-850 font-mono font-bold text-emerald-800 dark:text-emerald-350 flex justify-between items-center sm:table-cell before:content-['আইডি:'] before:font-bold before:text-slate-500 sm:before:content-none">
                        <span>{student.studentId}</span>
                      </td>

                      <td className="p-1 sm:p-3 border-none sm:border sm:border-slate-100 dark:sm:border-slate-850 font-bold text-slate-800 dark:text-slate-200 flex justify-between items-center sm:table-cell before:content-['শিক্ষার্থীর_নাম:'] before:font-bold before:text-slate-500 sm:before:content-none">
                        <span>{student.studentName}</span>
                      </td>

                      {isModelTestMode ? (
                        <td className="p-1 sm:p-2 border-none sm:border sm:border-slate-100 dark:sm:border-slate-850 text-center flex justify-between items-center sm:table-cell before:content-['মডেল_টেস্ট:'] before:font-bold before:text-slate-500 sm:before:content-none mt-2 sm:mt-0">
                          <input
                            type="text"
                            step="any"
                            min="0"
                            value={student.modelTestMark}
                            onChange={(e) =>
                              handleMarkChange(
                                idx,
                                "modelTestMark",
                                e.target.value,
                              )
                            }
                            placeholder="ফাঁকা"
                            disabled={isModelTestLocked}
                            className="w-28 sm:w-full p-2 text-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-750 text-slate-800 dark:text-slate-200 rounded-md focus:ring-2 focus:ring-emerald-600 focus:outline-none disabled:bg-slate-100 dark:disabled:bg-slate-800/60 disabled:cursor-not-allowed"
                          />
                        </td>
                      ) : (
                        <>
                          <td className="p-1 sm:p-2 border-none sm:border sm:border-slate-100 dark:sm:border-slate-850 text-center flex justify-between items-center sm:table-cell before:content-['সিটি:'] before:font-bold before:text-slate-500 sm:before:content-none mt-2 sm:mt-0">
                            <input
                              type="text"
                              step="any"
                              min="0"
                              value={student.ctMark}
                              onChange={(e) =>
                                handleMarkChange(idx, "ctMark", e.target.value)
                              }
                              placeholder="ফাঁকা"
                              disabled={isCtLocked}
                              className="w-28 sm:w-full p-2 text-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-750 text-slate-800 dark:text-slate-200 rounded-md focus:ring-2 focus:ring-emerald-600 focus:outline-none disabled:bg-slate-100 dark:disabled:bg-slate-800/60 disabled:cursor-not-allowed"
                            />
                          </td>

                          <td className="p-1 sm:p-2 border-none sm:border sm:border-slate-100 dark:sm:border-slate-850 text-center flex justify-between items-center sm:table-cell before:content-['প্রধান_পরীক্ষা:'] before:font-bold before:text-slate-500 sm:before:content-none mt-2 sm:mt-0">
                            <input
                              type="text"
                              step="any"
                              min="0"
                              value={student.examMark}
                              onChange={(e) =>
                                handleMarkChange(
                                  idx,
                                  "examMark",
                                  e.target.value,
                                )
                              }
                              placeholder="ফাঁকা"
                              disabled={isExamLocked}
                              className="w-28 sm:w-full p-2 text-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-750 text-slate-800 dark:text-slate-200 rounded-md focus:ring-2 focus:ring-emerald-600 focus:outline-none disabled:bg-slate-100 dark:disabled:bg-slate-800/60 disabled:cursor-not-allowed"
                            />
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* ৫. পেজিনেশন কন্ট্রোলস */}
            <div className="mt-2 mb-6">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={totalStudents}
                limit={currentLimit}
                limitOptions={[10, 20, 50, 100]}
                onPageChange={(newPage) => {
                  if (!confirmDiscardIfNeeded()) return;
                  updatePaginationParams(newPage, currentLimit);
                }}
                onLimitChange={(newLimit) => {
                  if (!confirmDiscardIfNeeded()) return;
                  updatePaginationParams(1, newLimit);
                }}
                itemName="items"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving || isLocked}
                className="w-full sm:w-auto bg-primary-dark hover:bg-emerald-900 dark:bg-emerald-900 dark:hover:bg-emerald-800 text-amber-400 font-extrabold px-8 py-3 rounded-xl shadow-md transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving
                  ? "সংরক্ষণ হচ্ছে..."
                  : isLocked
                    ? "🔒 ফলাফল প্রকাশিত (লক করা)"
                    : "সকল মার্কস সংরক্ষণ করুন"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function TeacherMarkInput({ initialData = null }) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-slate-500 font-medium">
          লোড হচ্ছে...
        </div>
      }
    >
      <TeacherMarkInputContent initialData={initialData} />
    </Suspense>
  );
}
