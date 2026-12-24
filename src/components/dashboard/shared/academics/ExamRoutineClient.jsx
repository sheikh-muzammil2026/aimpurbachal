"use client";
import { serverRequest } from "@/lib/serverActionClient";
import { useState, useEffect } from "react";
import RoutinePreview from "@/components/dashboard/shared/academics/RoutinePreview";
import { toast } from "react-toastify";
import {
  DEFAULT_CLASS_SUBJECTS,
  getOrderedSubjectsForClass,
} from "@/lib/subjectConfig";
import { useLanguage } from "@/context/LanguageContext";
import { toLocalizedDigits } from "@/lib/studentUtils";
import siteConfig from "@/config/siteConfig";

export default function AdminRoutineForm() {
  const { t, language, dir } = useLanguage();
  const ld = (v) => toLocalizedDigits(v, language);
  const [activeTab, setActiveTab] = useState("form");
  const [examTitle, setExamTitle] = useState("প্রথম সাময়িক পরীক্ষা");
  const [hijriYear, setHijriYear] = useState("1447");
  const [gregorianYear, setGregorianYear] = useState(siteConfig.academicSession.currentEn);
  const [note, setNote] = useState(
    "সকল বিভাগের পরীক্ষার সময় সকাল ৯:০০ থেকে ১১:৩০ মিনিট পর্যন্ত",
  );

  const [dates, setDates] = useState([
    {
      id: "col_1",
      hijri: "1447/02/23",
      gregorian: "18/08/2025",
      day: "সোমবার",
    },
    {
      id: "col_2",
      hijri: "1447/02/24",
      gregorian: "19/08/2025",
      day: "মঙ্গলবার",
    },
  ]);

  // ম্যানুয়ালি সকল বিভাগের সকল শ্রেণির নাম ইনিশিয়াল স্টেট হিসেবে সেট করা
  const [classes, setClasses] = useState([
    "প্লে",
    "নার্সারি",
    "প্রথম",
    "দ্বিতীয়",
    "তৃতীয়",
    "চতুর্থ",
    "পঞ্চম",
    "ষষ্ঠ",
    "সপ্তম",
    "অষ্টম",
    "কায়দা/আমপারা",
    "নাজেরা",
    "সবক",
    "শুনানি",
  ]);

  const [routineMatrix, setRoutineMatrix] = useState({});
  const [syllabusMap, setSyllabusMap] = useState(DEFAULT_CLASS_SUBJECTS);
  const [customCells, setCustomCells] = useState({});

  // 🟢 সেন্ট্রাল সিলেবাস কালেকশন (/api/syllabus) থেকে শ্রেণিভিত্তিক বিষয় ডাইনামিকালি লোড ও ক্যাশ করা
  useEffect(() => {
    const fetchSyllabus = async () => {
      try {
        const apiBase =
          process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";
        const res = await serverRequest(`${apiBase}/api/syllabus`);
        const result = await res.json();
        if (result.success && result.classSubjects) {
          setSyllabusMap((prev) => ({
            ...prev,
            ...result.classSubjects,
          }));
        }
      } catch (err) {
        console.warn("Could not load dynamic syllabus, using defaults:", err);
      }
    };

    fetchSyllabus();
  }, []);

  // 🟢 ডাটাবেস থেকে পূর্বের রুটিন চেক ও অটো-ফিল করার লজিক
  useEffect(() => {
    const fetchExistingRoutine = async () => {
      if (!examTitle) return;
      try {
        const res = await serverRequest(
          `${process.env.NEXT_PUBLIC_SERVER_API}/api/admin/routine?examTitle=${encodeURIComponent(examTitle)}&hijriYear=${encodeURIComponent(hijriYear)}&division=all`,
        );
        const data = await res.json();

        if (data.success && data.data) {
          const routine = data.data;

          // ডাটাবেস থেকে পাওয়া তথ্য দিয়ে স্টেট ফিলআপ
          if (routine.dates) setDates(routine.dates);
          if (routine.gregorianYear) setGregorianYear(routine.gregorianYear);
          if (routine.note) setNote(routine.note);

          // routineData 배열 থেকে routineMatrix তৈরি করা
          if (Array.isArray(routine.routineData)) {
            const newMatrix = {};
            const fetchedClasses = [];

            routine.routineData.forEach((item) => {
              if (item.class) {
                fetchedClasses.push(item.class);
                newMatrix[item.class] = item.subjects || {};
              }
            });

            if (fetchedClasses.length > 0) {
              setClasses(fetchedClasses);
            }
            setRoutineMatrix(newMatrix);
          }
          toast.info(t("examResults.routine.loadedExisting"));
        }
      } catch (err) {
        console.log("No previous routine found or fetch error:", err);
      }
    };

    fetchExistingRoutine();
  }, [examTitle, hijriYear, t]);

  // ১. Gregorian Date (YYYY-MM-DD) থেকে Hijri (YYYY/MM/DD) অটো-কনভার্ট করার ফাংশন
  const convertToHijri = (isoDateStr) => {
    if (!isoDateStr) return "";
    try {
      const [year, month, day] = isoDateStr.split("-").map(Number);
      if (!year || !month || !day) return "";

      // UTC Date তৈরি
      const dateObj = new Date(Date.UTC(year, month - 1, day));
      if (isNaN(dateObj.getTime())) return "";

      const formatter = new Intl.DateTimeFormat("en-u-ca-islamic-umaalqura", {
        timeZone: "UTC",
        day: "numeric",
        month: "numeric",
        year: "numeric",
      });

      const parts = formatter.formatToParts(dateObj);
      let hYear = "",
        hMonth = "",
        hDay = "";

      parts.forEach((p) => {
        if (p.type === "year") hYear = p.value;
        if (p.type === "month") hMonth = p.value.padStart(2, "0");
        if (p.type === "day") hDay = p.value.padStart(2, "0");
      });

      return hYear && hMonth && hDay ? `${hYear}/${hMonth}/${hDay}` : "";
    } catch (e) {
      return "";
    }
  };

  // ২. ঈসায়ী তারিখ পরিবর্তনের সাথে সাথে হিজরী ও বারের নাম অটো-সেট করার হ্যান্ডলার
  const handleGregorianChange = (id, rawValue) => {
    if (!rawValue) {
      setDates((prev) =>
        prev.map((d) =>
          d.id === id
            ? { ...d, gregorian: "", gregorianRaw: "", hijri: "" }
            : d,
        ),
      );
      return;
    }

    // YYYY-MM-DD -> DD/MM/YYYY ফরম্যাট
    const parts = rawValue.split("-");
    const formattedGregorian =
      parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : rawValue;

    // অটো হিজরী ক্যালকুলেশন
    const calculatedHijri = convertToHijri(rawValue);

    // অটো বার (Day) ক্যালকুলেশন
    const daysMap = [
      "রবিবার",
      "সোমবার",
      "মঙ্গলবার",
      "বুধবার",
      "বৃহস্পতিবার",
      "শুক্রবার",
      "শনিবার",
    ];
    const dateObj = new Date(rawValue);
    const dayName = !isNaN(dateObj.getTime()) ? daysMap[dateObj.getDay()] : "";

    setDates((prev) =>
      prev.map((d) => {
        if (d.id === id) {
          return {
            ...d,
            gregorianRaw: rawValue,
            gregorian: formattedGregorian,
            hijri: calculatedHijri, // হিজরী অটো আপডেট
            day: dayName || d.day, // বার অটো আপডেট
          };
        }
        return d;
      }),
    );
  };

  const addDateColumn = () => {
    const newId = `col_${Date.now()}`;
    setDates((prev) => [
      ...prev,
      { id: newId, hijri: "", gregorian: "", day: "সোমবার" },
    ]);
  };

  const removeDateColumn = (id) => {
    setDates((prev) => prev.filter((d) => d.id !== id));
    setRoutineMatrix((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((cls) => {
        if (next[cls]) {
          const { [id]: _, ...rest } = next[cls];
          next[cls] = rest;
        }
      });
      return next;
    });
  };

  const updateDate = (id, field, value) => {
    setDates((prev) =>
      prev.map((d) => (d.id === id ? { ...d, [field]: value } : d)),
    );
  };

  const addClassRow = () => {
    setClasses((prev) => [...prev, `নতুন শ্রেণি ${prev.length + 1}`]);
  };

  const removeClassRow = (index) => {
    const targetClass = classes[index];
    setClasses((prev) => prev.filter((_, idx) => idx !== index));

    setRoutineMatrix((prev) => {
      const next = { ...prev };
      delete next[targetClass];
      return next;
    });
  };

  const updateClassName = (index, value) => {
    const oldName = classes[index];

    setClasses((prev) => {
      const updated = [...prev];
      updated[index] = value;
      return updated;
    });

    if (oldName && oldName !== value) {
      setRoutineMatrix((prev) => {
        const next = { ...prev };
        if (next[oldName]) {
          next[value] = next[oldName];
          delete next[oldName];
        }
        return next;
      });
    }
  };

  const handleSubjectChange = (className, dateId, subject) => {
    setRoutineMatrix((prev) => ({
      ...prev,
      [className]: {
        ...(prev[className] || {}),
        [dateId]: subject,
      },
    }));
  };

  const preparePayload = () => {
    const formattedRoutineData = classes.map((c) => ({
      class: c,
      subjects: routineMatrix[c] || {},
    }));

    return {
      examTitle,
      hijriYear,
      gregorianYear,
      note,
      dates,
      routineData: formattedRoutineData,
    };
  };

  const handleSave = async () => {
    const payload = preparePayload();
    try {
      const res = await serverRequest(
        `${process.env.NEXT_PUBLIC_SERVER_API}/api/admin/routine`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (data.success) {
        toast.success(t("examResults.routine.savedSuccess"));
        setActiveTab("preview");
      } else {
        toast.error(
          `${t("examResults.routine.saveError")} ${data.error || data.message}`,
        );
      }
    } catch (err) {
      toast.error(`${t("examResults.common.errorOccurred")} ${err.message}`);
    }
  };

  const currentRoutinePayload = preparePayload();

  return (
    <div dir={dir} className="exam-result-page p-4 sm:p-6 max-w-[1400px] mx-auto bg-slate-50 dark:bg-surface-dark text-slate-800 dark:text-text-body min-h-screen transition-colors">
      <div className="flex gap-3 border-b border-slate-200 dark:border-border-soft mb-6 print:hidden">
        <button
          onClick={() => setActiveTab("form")}
          className={`px-4 py-2 font-bold rounded-t transition-colors cursor-pointer ${
            activeTab === "form"
              ? "bg-primary text-white"
              : "bg-slate-200 dark:bg-surface-card text-slate-700 dark:text-text-muted hover:bg-slate-300 dark:hover:bg-surface-subtle"
          }`}
        >
          📝 {t("examResults.routine.inputTab")}
        </button>
        <button
          onClick={() => setActiveTab("preview")}
          className={`px-4 py-2 font-bold rounded-t transition-colors cursor-pointer ${
            activeTab === "preview"
              ? "bg-primary text-white"
              : "bg-slate-200 dark:bg-surface-card text-slate-700 dark:text-text-muted hover:bg-slate-300 dark:hover:bg-surface-subtle"
          }`}
        >
          👁️ {t("examResults.routine.previewTab")}
        </button>
      </div>

      {activeTab === "form" ? (
        <div className="exam-result-card space-y-6 bg-white dark:bg-surface-card p-6 rounded-xl shadow border border-slate-200 dark:border-border-soft">
          <h2 className="text-xl font-bold border-b border-slate-200 dark:border-border-soft pb-2 text-primary-dark dark:text-accent-soft">
            {t("examResults.routine.metadataTitle")}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700 dark:text-text-body">
                {t("examResults.common.examName")}:
              </label>
              <select
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                className="exam-result-input w-full border border-slate-300 dark:border-border-soft p-2 rounded bg-white dark:bg-surface-subtle text-slate-800 dark:text-text-body"
              >
                <option value="প্রথম সাময়িক পরীক্ষা">
                  {t("examResults.common.firstTerm")}
                </option>
                <option value="দ্বিতীয় সাময়িক পরীক্ষা">
                  {t("examResults.common.secondTerm")}
                </option>
                <option value="বার্ষিক পরীক্ষা">
                  {t("examResults.common.annualExam")}
                </option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700 dark:text-text-body">
                {t("examResults.routine.hijriYear")}:
              </label>
              <input
                type="text"
                value={hijriYear}
                onChange={(e) => setHijriYear(e.target.value)}
                className="exam-result-input w-full border border-slate-300 dark:border-border-soft p-2 rounded bg-white dark:bg-surface-subtle text-slate-800 dark:text-text-body"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-700 dark:text-text-body">
                {t("examResults.routine.gregorianYear")}:
              </label>
              <input
                type="text"
                value={gregorianYear}
                onChange={(e) => setGregorianYear(e.target.value)}
                className="exam-result-input w-full border border-slate-300 dark:border-border-soft p-2 rounded bg-white dark:bg-surface-subtle text-slate-800 dark:text-text-body"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-sm font-semibold mb-1 text-slate-700 dark:text-text-body">
                {t("examResults.routine.specialNote")}:
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="exam-result-input w-full border border-slate-300 dark:border-border-soft p-2 rounded bg-white dark:bg-surface-subtle text-slate-800 dark:text-text-body"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-border-soft pt-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-bold text-slate-800 dark:text-text-body">
                {t("examResults.routine.examDates")}
              </h3>
              <button
                type="button"
                onClick={addDateColumn}
                className="bg-primary dark:bg-accent text-white text-sm px-3 py-1.5 rounded hover:bg-primary-hover dark:hover:bg-accent-hover cursor-pointer"
              >
                + {t("examResults.routine.addDate")}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {dates.map((d, index) => {
                let inputDateValue = "";
                if (d.gregorian) {
                  if (d.gregorian.includes("/")) {
                    const p = d.gregorian.split("/");
                    if (p.length === 3)
                      inputDateValue = `${p[2]}-${p[1]}-${p[0]}`;
                  } else {
                    inputDateValue = d.gregorian;
                  }
                }

                return (
                  <div
                    key={d.id}
                    className="exam-result-panel border border-slate-200 dark:border-border-soft p-3 rounded bg-slate-50 dark:bg-surface-subtle relative"
                  >
                    <span className="text-xs font-bold bg-slate-200 dark:bg-surface-card text-slate-800 dark:text-text-body px-2 py-0.5 rounded">
                      {t("examResults.routine.column")} {ld(index + 1)}
                    </span>
                    {dates.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeDateColumn(d.id)}
                        className="text-rose-600 dark:text-rose-400 font-bold text-xs absolute top-2 end-2 hover:underline cursor-pointer"
                      >
                        {t("examResults.common.delete")}
                      </button>
                    )}
                    <div className="mt-2 space-y-2">
                      <div>
                        <label className="block text-[10px] text-slate-500 dark:text-text-muted font-bold mb-0.5">
                          {t("examResults.routine.gregorianDate")}:
                        </label>
                        <input
                          type="date"
                          value={inputDateValue}
                          onChange={(e) =>
                            handleGregorianChange(d.id, e.target.value)
                          }
                          className="exam-result-input w-full border border-slate-300 dark:border-border-soft p-1 text-sm rounded bg-white dark:bg-surface-card text-slate-800 dark:text-text-body"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between items-center mb-0.5">
                          <label className="block text-[10px] text-slate-500 dark:text-text-muted font-bold">
                            {t("examResults.routine.hijriDate")}:
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              updateDate(
                                d.id,
                                "hijri",
                                convertToHijri(d.gregorian),
                              )
                            }
                            className="text-[10px] text-primary dark:text-accent-soft underline font-semibold cursor-pointer"
                          >
                            Auto Sync
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder={t("examResults.routine.hijriPlaceholder")}
                          value={d.hijri}
                          onChange={(e) =>
                            updateDate(d.id, "hijri", e.target.value)
                          }
                          className="exam-result-input w-full border border-slate-300 dark:border-border-soft p-1 text-sm rounded bg-white dark:bg-surface-card text-slate-800 dark:text-text-body"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 dark:text-text-muted font-bold mb-0.5">
                          {t("examResults.common.day")}:
                        </label>
                        <select
                          value={d.day}
                          onChange={(e) =>
                            updateDate(d.id, "day", e.target.value)
                          }
                          className="exam-result-input w-full border border-slate-300 dark:border-border-soft p-1 text-sm rounded bg-white dark:bg-surface-card text-slate-800 dark:text-text-body"
                        >
                          <option value="শনিবার">শনিবার</option>
                          <option value="রবিবার">রবিবার</option>
                          <option value="সোমবার">সোমবার</option>
                          <option value="মঙ্গলবার">মঙ্গলবার</option>
                          <option value="বুধবার">বুধবার</option>
                          <option value="বৃহস্পতিবার">বৃহস্পতিবার</option>
                          <option value="শুক্রবার">শুক্রবার</option>
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-border-soft pt-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-bold text-slate-800 dark:text-text-body">
                {t("examResults.routine.subjectMatrix")}
              </h3>
              <button
                type="button"
                onClick={addClassRow}
                className="bg-primary dark:bg-accent text-white text-sm px-3 py-1.5 rounded hover:bg-primary-hover cursor-pointer"
              >
                + {t("examResults.routine.addClass")}
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-border-soft rounded">
              <datalist id="routine-syllabus-classes">
                {Object.keys(syllabusMap).map((cName) => (
                  <option key={cName} value={cName} />
                ))}
              </datalist>

              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 dark:bg-surface-subtle border-b border-slate-200 dark:border-border-soft">
                    <th className="p-2 border border-slate-300 dark:border-border-soft w-48 text-start">
                      {t("examResults.common.class")}
                    </th>
                    {dates.map((d, idx) => (
                      <th
                        key={d.id}
                        className="p-2 border border-slate-300 dark:border-border-soft text-center min-w-[135px]"
                      >
                        <div>
                          {t("examResults.routine.column")} {ld(idx + 1)}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-text-muted">
                          {d.gregorian
                            ? ld(d.gregorian)
                            : t("examResults.routine.noDate")}
                        </div>
                      </th>
                    ))}
                    <th className="p-2 border border-slate-300 dark:border-border-soft w-16">
                      {t("examResults.common.action")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map((cls, cIdx) => (
                    <tr key={cIdx} className="hover:bg-slate-50 dark:hover:bg-surface-subtle/60">
                      <td className="p-2 border border-slate-300 dark:border-border-soft">
                        <input
                          type="text"
                          list="routine-syllabus-classes"
                          value={cls}
                          onChange={(e) =>
                            updateClassName(cIdx, e.target.value)
                          }
                          className="exam-result-input w-full border border-slate-300 dark:border-border-soft p-1 font-bold rounded bg-white dark:bg-surface-card text-slate-800 dark:text-text-body text-xs focus:outline-none focus:ring-1 focus:ring-accent"
                          placeholder={t("examResults.routine.className")}
                        />
                      </td>
                      {dates.map((d) => {
                        const cellKey = `${cls}_${d.id}`;
                        const currentVal = routineMatrix[cls]?.[d.id] || "";
                        const availableSubjects = getOrderedSubjectsForClass(
                          cls,
                          syllabusMap,
                        );
                        const isCustom =
                          customCells[cellKey] ||
                          availableSubjects.length === 0;

                        // যদি পূর্বে সেভ করা কোনো বিষয় থাকে যা সিলেবাসে নেই, তাও অপশনে দেখানো
                        const hasCustomExistingVal =
                          currentVal &&
                          !availableSubjects.includes(currentVal) &&
                          currentVal !== "__custom__";

                        return (
                          <td key={d.id} className="p-1 border border-slate-300 dark:border-border-soft">
                            {isCustom ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  placeholder={
                                    availableSubjects.length === 0
                                      ? t("examResults.routine.customSubjectOpt")
                                      : t("examResults.routine.customSubject")
                                  }
                                  value={currentVal}
                                  onChange={(e) =>
                                    handleSubjectChange(
                                      cls,
                                      d.id,
                                      e.target.value,
                                    )
                                  }
                                  className="exam-result-input w-full border border-slate-300 dark:border-border-soft p-1 rounded text-center text-xs bg-white dark:bg-surface-card text-slate-800 dark:text-text-body focus:outline-none focus:ring-1 focus:ring-accent"
                                  autoFocus={customCells[cellKey]}
                                />
                                {availableSubjects.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCustomCells((prev) => {
                                        const next = { ...prev };
                                        delete next[cellKey];
                                        return next;
                                      });
                                    }}
                                    title={t("examResults.routine.backToSyllabus")}
                                    className="text-slate-400 hover:text-accent px-1 text-xs cursor-pointer"
                                  >
                                    ↩
                                  </button>
                                )}
                              </div>
                            ) : (
                              <select
                                value={currentVal}
                                onChange={(e) => {
                                  const selected = e.target.value;
                                  if (selected === "__custom__") {
                                    setCustomCells((prev) => ({
                                      ...prev,
                                      [cellKey]: true,
                                    }));
                                    handleSubjectChange(cls, d.id, "");
                                  } else {
                                    handleSubjectChange(cls, d.id, selected);
                                  }
                                }}
                                className="exam-result-input w-full border border-slate-300 dark:border-border-soft p-1 rounded text-xs bg-white dark:bg-surface-card text-slate-800 dark:text-text-body focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer text-center font-medium"
                              >
                                <option value="">—</option>
                                {availableSubjects.map((sub, sIdx) => (
                                  <option key={sIdx} value={sub}>
                                    {sub}
                                  </option>
                                ))}
                                {hasCustomExistingVal && (
                                  <option value={currentVal}>
                                    {currentVal} ({t("examResults.routine.savedTag")})
                                  </option>
                                )}
                                <option
                                  value="__custom__"
                                  className="text-primary dark:text-accent-soft font-semibold"
                                >
                                  ✏️ {t("examResults.routine.enterCustomSubject")}
                                </option>
                              </select>
                            )}
                          </td>
                        );
                      })}
                      <td className="p-2 border border-slate-300 dark:border-border-soft text-center">
                        <button
                          type="button"
                          onClick={() => removeClassRow(cIdx)}
                          className="text-rose-500 font-bold hover:text-rose-700 cursor-pointer"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-border-soft">
            <button
              type="button"
              onClick={() => setActiveTab("preview")}
              className="px-5 py-2.5 bg-slate-600 dark:bg-surface-subtle text-white font-semibold rounded hover:bg-slate-700 border border-transparent dark:border-border-soft cursor-pointer"
            >
              👁️ {t("examResults.routine.livePreviewBtn")}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2.5 bg-primary dark:bg-accent text-white font-semibold rounded hover:bg-primary-hover dark:hover:bg-accent-hover cursor-pointer"
            >
              💾 {t("examResults.routine.saveToDb")}
            </button>
          </div>
        </div>
      ) : (
        <RoutinePreview routine={currentRoutinePayload} />
      )}
    </div>
  );
}
