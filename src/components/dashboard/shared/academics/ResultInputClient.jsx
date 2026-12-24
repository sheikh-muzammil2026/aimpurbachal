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
  toLocalizedDigits,
} from "@/lib/studentUtils";
import {
  localizeClassName,
  localizeDeptName,
} from "@/lib/resultCalculations";
import { useLanguage } from "@/context/LanguageContext";
import Pagination from "@/components/common/Pagination";
import useUrlPagination from "@/hooks/useUrlPagination";
import { getOrderedSubjectsForClass } from "@/lib/subjectConfig";
import siteConfig from "@/config/siteConfig";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000"
).replace(/\/$/, "");

const normalizeMarkValue = (val) => {
  if (val === undefined || val === null) return "";
  const str = toEnglishDigits(String(val)).trim();
  if (!str) return "";
  if (/^(a|ab|abs|absent|অনুঃ|অনুপস্থিত)$/i.test(str)) return "A";
  const num = Number(str);
  return Number.isFinite(num) && num >= 0 ? num : NaN;
};

function TeacherMarkInputContent({ initialData = null }) {
  const { t, language, dir } = useLanguage();
  const ld = (v) => toLocalizedDigits(v, language);
  const { currentPage, currentLimit, updatePaginationParams, resetPageToFirst } =
    useUrlPagination();

  const { data: session } = authClient.useSession();
  const user = session?.user;
  const isAdmin =
    user?.role?.toLowerCase() === "admin" ||
    user?.role?.toLowerCase() === "superadmin" ||
    user?.role?.toLowerCase() === "super_admin";

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const [selectedClass, setSelectedClass] = useState("প্রথম");
  const [selectedSubject, setSelectedSubject] = useState("কুরআন ও তাজভীদ-০১");
  const [examType, setExamType] = useState("annual");
  const [year, setYear] = useState(siteConfig.academicSession.currentBn);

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
    return toBengaliDigits(formatAcademicYear(year)) || siteConfig.academicSession.currentBn;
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
    const confirmed = window.confirm(t("examResults.results.unsavedConfirm"));
    if (confirmed) {
      setIsDirty(false);
    }
    return confirmed;
  }, [isDirty, t]);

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
      toast.error(t("examResults.results.studentsFetchError"));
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
    t,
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
      toast.error(t("examResults.results.lockedSubmitToast"));
      return;
    }

    if (!selectedClass || !activeSubject) {
      toast.error(t("examResults.results.selectClassSubjectToast"));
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
            t("examResults.results.invalidMarkToast", {
              name: st.studentName,
              roll: ld(st.roll),
              id: ld(st.studentId),
            }),
          );
          return;
        }
        if (typeof normMt === "number" && (normMt < 0 || normMt > 20)) {
          toast.error(
            `${st.studentName} (আইডি: ${ld(st.studentId)}): মডেল টেস্ট নম্বর ০ থেকে ২০-এর মধ্যে হতে হবে (পাওয়া গেছে: ${ld(normMt)})।`,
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
            t("examResults.results.invalidMarkToast", {
              name: st.studentName,
              roll: ld(st.roll),
              id: ld(st.studentId),
            }),
          );
          return;
        }
        if (!isCtLocked && typeof normCt === "number" && (normCt < 0 || normCt > 20)) {
          toast.error(
            `${st.studentName} (আইডি: ${ld(st.studentId)}): সিটি (CT) নম্বর ০ থেকে ২০-এর মধ্যে হতে হবে (পাওয়া গেছে: ${ld(normCt)})।`,
          );
          return;
        }
        if (!isExamLocked && typeof normExam === "number" && (normExam < 0 || normExam > 100)) {
          toast.error(
            `${st.studentName} (আইডি: ${ld(st.studentId)}): মূল পরীক্ষার নম্বর ০ থেকে ১০০-এর মধ্যে হতে হবে (পাওয়া গেছে: ${ld(normExam)})।`,
          );
          return;
        }
        if (
          !isCtLocked &&
          !isExamLocked &&
          typeof normCt === "number" &&
          typeof normExam === "number" &&
          Math.round((normCt + normExam) * 100) / 100 > 100
        ) {
          toast.error(
            `${st.studentName} (আইডি: ${ld(st.studentId)}): সিটি (${ld(normCt)}) + মূল পরীক্ষা (${ld(normExam)}) সর্বোচ্চ ১০০-এর বেশি হতে পারবে না।`,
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
            t("examResults.results.saveFailedToast", { status: response.status }),
        );
        return;
      }

      // ডেটাবেজে সঠিকভাবে সংরক্ষিত হয়েছে কিনা তা নিশ্চিত করতে পুনরায় ডাটা ফেচ করা
      await fetchClassData();
      setIsDirty(false);
      toast.success(result.message || t("examResults.results.marksSavedToast"));
    } catch (error) {
      console.error("Submit error:", error);
      toast.error(t("examResults.common.serverConnectionError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div dir={dir} className="exam-result-page p-4 sm:p-6 bg-slate-50 dark:bg-surface-dark min-h-screen transition-colors">
      <div className="w-full max-w-[1440px] mx-auto space-y-4 sm:space-y-6 font-bornomala text-slate-800 dark:text-text-body antialiased selection:bg-primary selection:text-white">
        {/* হেডার */}
        <div className="border-b border-slate-200 dark:border-border-soft pb-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-primary-dark dark:text-accent-soft">
                {t("examResults.results.inputTitle")}
              </h1>
              {isModelTestMode ? (
                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${isModelTestPublished
                    ? "bg-mt-surface text-mt-primary border-mt-border-soft dark:text-amber-200"
                    : "bg-slate-100 text-slate-600 border-slate-300 dark:bg-surface-card dark:text-text-muted dark:border-border-soft"
                    }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${isModelTestPublished ? "bg-mt-primary dark:bg-amber-300" : "bg-slate-400"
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
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${isPublished
                      ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800"
                      : "bg-slate-100 text-slate-600 border-slate-300 dark:bg-surface-card dark:text-text-muted dark:border-border-soft"
                      }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${isPublished ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                    ></span>
                    {t("examResults.results.statusSemesterLabel")}{" "}
                    {isPublished
                      ? t("examResults.common.published")
                      : t("examResults.common.unpublished")}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${isCTPublished
                      ? "bg-surface-tint text-primary border-border-soft dark:text-accent-soft"
                      : "bg-slate-100 text-slate-600 border-slate-300 dark:bg-surface-card dark:text-text-muted dark:border-border-soft"
                      }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${isCTPublished ? "bg-accent" : "bg-slate-400"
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
              {t("examResults.results.inputSubtitle")}
            </p>
          </div>

          {user?.email && (
            <div className="text-xs text-slate-500 dark:text-text-muted bg-slate-100 dark:bg-surface-card px-3 py-1.5 rounded-lg border border-slate-200 dark:border-border-soft self-start sm:self-auto">
              {t("examResults.results.teacherUser")}{" "}
              <span className="font-bold text-slate-700 dark:text-text-body">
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
                  ? t("examResults.results.lockedMTTitle")
                  : isLocked
                    ? t("examResults.results.lockedBothTitle")
                    : isCtLocked
                      ? t("examResults.results.lockedCTTitle")
                      : t("examResults.results.lockedExamTitle")}
              </p>
              <p className="text-xs text-rose-700 dark:text-rose-400 mt-0.5">
                {isModelTestMode
                  ? t("examResults.results.lockedMTDesc")
                  : isLocked
                    ? t("examResults.results.lockedBothDesc")
                    : isCtLocked
                      ? t("examResults.results.lockedCTDesc")
                      : t("examResults.results.lockedExamDesc")}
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
                {t("examResults.results.adminEditTitle")}
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
                {t("examResults.results.adminEditDesc")}
              </p>
            </div>
          </div>
        )}

        {/* ফিল্টার বক্স */}
        <div className="exam-result-panel grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 bg-surface-tint/60 dark:bg-surface-card p-4 rounded-xl border border-border-soft mb-6">
          {/* শ্রেণি সিলেক্ট */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-text-body mb-1.5">
              {t("examResults.results.selectClassRequired")}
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
              className="exam-result-input w-full bg-white dark:bg-surface-subtle border border-slate-300 dark:border-border-soft text-slate-800 dark:text-text-body text-xs sm:text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-accent focus:outline-none"
            >
              {Object.keys(syllabusCategories).length > 0 ? (
                Object.entries(syllabusCategories).map(([dept, classes]) => (
                  <optgroup
                    key={dept}
                    label={`-- ${localizeDeptName(dept, language)} --`}
                    className="dark:bg-surface-card"
                  >
                    {classes.map((cls) => (
                      <option key={cls} value={cls}>
                        {localizeClassName(cls, language)}
                      </option>
                    ))}
                  </optgroup>
                ))
              ) : (
                <>
                  <optgroup label={`-- ${localizeDeptName("প্রি-হিফজ", language)} --`} className="dark:bg-surface-card">
                    <option value="কায়দা/আমপারা">{localizeClassName("কায়দা/আমপারা", language)}</option>
                    <option value="নাজেরা">{localizeClassName("নাজেরা", language)}</option>
                  </optgroup>
                  <optgroup label={`-- ${localizeDeptName("হিফজ", language)} --`} className="dark:bg-surface-card">
                    <option value="সবক">{localizeClassName("সবক", language)}</option>
                    <option value="শুনানি">{localizeClassName("শুনানি", language)}</option>
                  </optgroup>
                  <optgroup label={`-- ${localizeDeptName("প্রাক-প্রাথমিক", language)} --`} className="dark:bg-surface-card">
                    <option value="প্লে">{localizeClassName("প্লে", language)}</option>
                    <option value="নার্সারি">{localizeClassName("নার্সারি", language)}</option>
                  </optgroup>
                  <optgroup label={`-- ${localizeDeptName("প্রাথমিক", language)} --`} className="dark:bg-surface-card">
                    <option value="প্রথম">{localizeClassName("প্রথম", language)}</option>
                    <option value="দ্বিতীয়">{localizeClassName("দ্বিতীয়", language)}</option>
                    <option value="তৃতীয়">{localizeClassName("তৃতীয়", language)}</option>
                    <option value="চতুর্থ">{localizeClassName("চতুর্থ", language)}</option>
                    <option value="পঞ্চম">{localizeClassName("পঞ্চম", language)}</option>
                  </optgroup>
                  <optgroup label={`-- ${localizeDeptName("মাধ্যমিক", language)} --`} className="dark:bg-surface-card">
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

          {/* বিষয় সিলেক্ট */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-text-body mb-1.5">
              {t("examResults.results.selectSubjectRequired")}
            </label>
            <select
              value={activeSubject}
              onChange={(e) => {
                if (!confirmDiscardIfNeeded()) return;
                setSelectedSubject(e.target.value);
                resetPageToFirst();
              }}
              disabled={!availableSubjects.length}
              className="exam-result-input w-full bg-white dark:bg-surface-subtle border border-slate-300 dark:border-border-soft text-slate-800 dark:text-text-body text-xs sm:text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-accent focus:outline-none disabled:bg-slate-100 dark:disabled:bg-surface-dark/60"
            >
              {availableSubjects.length === 0 ? (
                <option value="">{t("examResults.results.noSubjectFound")}</option>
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
            <label className="block text-xs font-bold text-slate-700 dark:text-text-body mb-1.5">
              {t("examResults.results.selectExamRequired")}
            </label>
            <select
              value={examType}
              onChange={(e) => {
                if (!confirmDiscardIfNeeded()) return;
                setExamType(e.target.value);
                resetPageToFirst();
              }}
              className="exam-result-input w-full bg-white dark:bg-surface-subtle border border-slate-300 dark:border-border-soft text-slate-800 dark:text-text-body text-xs sm:text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-accent focus:outline-none"
            >
              <option value="term1">{t("examResults.common.firstTerm")}</option>
              <option value="term2">{t("examResults.common.secondTerm")}</option>
              <option value="annual">{t("examResults.common.thirdTerm")}</option>
              <option value="modelTest">{t("examResults.common.modelTestStandalone")}</option>
            </select>
          </div>

          {/* শিক্ষাবর্ষ */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-text-body mb-1.5">
              {t("examResults.results.selectYearRequired")}
            </label>
            <select
              value={normalizedYear}
              onChange={(e) => {
                if (!confirmDiscardIfNeeded()) return;
                setYear(toBengaliDigits(formatAcademicYear(e.target.value)));
                resetPageToFirst();
              }}
              className="exam-result-input w-full bg-white dark:bg-surface-subtle border border-slate-300 dark:border-border-soft text-slate-800 dark:text-text-body text-xs sm:text-sm rounded-lg p-2.5 focus:ring-2 focus:ring-accent focus:outline-none"
            >
              {RECENT_SESSION_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {ld(yr)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* টেবিল লিস্ট */}
        {loading ? (
          <div className="py-12 text-center text-slate-500 dark:text-text-muted text-sm">
            {t("examResults.results.loadingStudents")}
          </div>
        ) : studentsMarksList.length === 0 ? (
          <div className="py-12 text-center bg-slate-50 dark:bg-surface-card rounded-xl border border-dashed border-slate-200 dark:border-border-soft text-slate-500 dark:text-text-muted text-sm">
            {t("examResults.results.noApprovedStudents")}
          </div>
        ) : (
          <form onSubmit={handleSubmitAllMarks}>
            <div className="mb-6 rounded-xl border border-slate-200 dark:border-border-soft overflow-hidden shadow-sm">
              <table className="w-full text-start border-collapse text-xs sm:text-sm">
                <thead className="hidden sm:table-header-group">
                  <tr
                    className={
                      isModelTestMode
                        ? "bg-mt-primary text-mt-badge-text"
                        : "bg-primary-dark text-amber-300"
                    }
                  >
                    <th className="p-3 border border-primary/40 dark:border-border-soft font-bold w-16 text-center">
                      {t("examResults.common.roll")}
                    </th>
                    <th className="p-3 border border-primary/40 dark:border-border-soft font-bold w-28 text-start">
                      {t("examResults.common.id")}
                    </th>
                    <th className="p-3 border border-primary/40 dark:border-border-soft font-bold text-start">
                      {t("examResults.common.studentName")}
                    </th>
                    {isModelTestMode ? (
                      <th className="p-3 border border-primary/40 dark:border-border-soft font-bold text-center w-44">
                        {t("examResults.results.mtMarkCol")}
                      </th>
                    ) : (
                      <>
                        <th className="p-3 border border-primary/40 dark:border-border-soft font-bold text-center w-36">
                          {t("examResults.results.ctCol")}
                        </th>
                        <th className="p-3 border border-primary/40 dark:border-border-soft font-bold text-center w-36">
                          {t("examResults.results.mainExamCol")}
                        </th>
                      </>
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-border-soft bg-white dark:bg-surface-card sm:divide-slate-100">
                  {studentsMarksList.map((student, idx) => (
                    <tr
                      key={student.studentId || idx}
                      className="flex flex-col p-4 border-b border-slate-200 dark:border-border-soft hover:bg-slate-50 dark:hover:bg-surface-tint/30 transition-colors sm:table-row sm:p-0 sm:border-none"
                    >
                      <td className="p-1 sm:p-3 border-none sm:border sm:border-slate-100 dark:sm:border-border-soft/60 font-bold text-slate-600 dark:text-text-body text-start sm:text-center flex justify-between items-center sm:table-cell">
                        <span className="sm:hidden font-bold text-slate-500 dark:text-text-muted">
                          {t("examResults.common.roll")}:
                        </span>
                        <span>{ld(student.roll)}</span>
                      </td>

                      <td className="p-1 sm:p-3 border-none sm:border sm:border-slate-100 dark:sm:border-border-soft/60 font-mono font-bold text-primary dark:text-accent-soft flex justify-between items-center sm:table-cell">
                        <span className="sm:hidden font-bold text-slate-500 dark:text-text-muted font-sans">
                          {t("examResults.common.id")}:
                        </span>
                        <span>{ld(student.studentId)}</span>
                      </td>

                      <td className="p-1 sm:p-3 border-none sm:border sm:border-slate-100 dark:sm:border-border-soft/60 font-bold text-slate-800 dark:text-text-body flex justify-between items-center sm:table-cell">
                        <span className="sm:hidden font-bold text-slate-500 dark:text-text-muted">
                          {t("examResults.common.studentName")}:
                        </span>
                        <span>{student.studentName}</span>
                      </td>

                      {isModelTestMode ? (
                        <td className="p-1 sm:p-2 border-none sm:border sm:border-slate-100 dark:sm:border-border-soft/60 text-center flex justify-between items-center sm:table-cell mt-2 sm:mt-0">
                          <span className="sm:hidden font-bold text-slate-500 dark:text-text-muted">
                            {t("examResults.common.modelTest")}:
                          </span>
                          <input
                            type="text"
                            inputMode="decimal"
                            autoComplete="off"
                            step="any"
                            min="0"
                            max="20"
                            value={student.modelTestMark}
                            onChange={(e) =>
                              handleMarkChange(
                                idx,
                                "modelTestMark",
                                e.target.value,
                              )
                            }
                            placeholder={t("examResults.results.emptyPlaceholder")}
                            disabled={isModelTestLocked}
                            className="exam-result-input w-28 sm:w-full p-2 text-center bg-white dark:bg-surface-subtle border border-slate-300 dark:border-border-soft text-slate-800 dark:text-text-body rounded-md focus:ring-2 focus:ring-accent focus:outline-none disabled:bg-slate-100 dark:disabled:bg-surface-dark/60 disabled:cursor-not-allowed"
                          />
                        </td>
                      ) : (
                        <>
                          <td className="p-1 sm:p-2 border-none sm:border sm:border-slate-100 dark:sm:border-border-soft/60 text-center flex justify-between items-center sm:table-cell mt-2 sm:mt-0">
                            <span className="sm:hidden font-bold text-slate-500 dark:text-text-muted">
                              {t("examResults.results.ctCol")}:
                            </span>
                            <input
                              type="text"
                              inputMode="decimal"
                              autoComplete="off"
                              step="any"
                              min="0"
                              max="20"
                              value={student.ctMark}
                              onChange={(e) =>
                                handleMarkChange(idx, "ctMark", e.target.value)
                              }
                              placeholder={t("examResults.results.emptyPlaceholder")}
                              disabled={isCtLocked}
                              className="exam-result-input w-28 sm:w-full p-2 text-center bg-white dark:bg-surface-subtle border border-slate-300 dark:border-border-soft text-slate-800 dark:text-text-body rounded-md focus:ring-2 focus:ring-accent focus:outline-none disabled:bg-slate-100 dark:disabled:bg-surface-dark/60 disabled:cursor-not-allowed"
                            />
                          </td>

                          <td className="p-1 sm:p-2 border-none sm:border sm:border-slate-100 dark:sm:border-border-soft/60 text-center flex justify-between items-center sm:table-cell mt-2 sm:mt-0">
                            <span className="sm:hidden font-bold text-slate-500 dark:text-text-muted">
                              {t("examResults.results.mainExamCol")}:
                            </span>
                            <input
                              type="text"
                              inputMode="decimal"
                              autoComplete="off"
                              step="any"
                              min="0"
                              max="100"
                              value={student.examMark}
                              onChange={(e) =>
                                handleMarkChange(
                                  idx,
                                  "examMark",
                                  e.target.value,
                                )
                              }
                              placeholder={t("examResults.results.emptyPlaceholder")}
                              disabled={isExamLocked}
                              className="exam-result-input w-28 sm:w-full p-2 text-center bg-white dark:bg-surface-subtle border border-slate-300 dark:border-border-soft text-slate-800 dark:text-text-body rounded-md focus:ring-2 focus:ring-accent focus:outline-none disabled:bg-slate-100 dark:disabled:bg-surface-dark/60 disabled:cursor-not-allowed"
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
                className="w-full sm:w-auto bg-primary hover:bg-primary-hover dark:bg-accent dark:hover:bg-accent-hover text-white font-extrabold px-8 py-3 rounded-xl shadow-md transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {saving
                  ? t("examResults.results.savingMarks")
                  : isLocked
                    ? `🔒 ${t("examResults.common.published")}`
                    : t("examResults.results.saveAllMarks")}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function TeacherMarkInput({ initialData = null }) {
  const { t } = useLanguage();
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-slate-500 dark:text-text-muted font-medium">
          {t("examResults.common.loading")}
        </div>
      }
    >
      <TeacherMarkInputContent initialData={initialData} />
    </Suspense>
  );
}
