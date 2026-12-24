/* eslint-disable @next/next/no-img-element */
"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { useReactToPrint } from "react-to-print";
import {
  Printer,
  ArrowLeft,
  Loader2,
  Users,
  Eye,
  EyeOff,
  LayoutGrid,
  SlidersHorizontal,
  Globe,
  RotateCcw,
} from "lucide-react";
import { toBengaliDigits, toLocalizedDigits } from "@/lib/studentUtils";
import { formatAcademicYear } from "@/lib/academicYear";
import siteConfig, { getSiteText } from "@/config/siteConfig";
import { useLanguage } from "@/context/LanguageContext";
import { localizeClassName, localizeExamName } from "@/lib/resultCalculations";

const DEFAULT_ACADEMIC_YEAR = toBengaliDigits(
  formatAcademicYear(
    siteConfig.academicSession?.currentBn ||
      siteConfig.academicSession?.currentEn
  ) || siteConfig.academicSession.currentBn
);

const normalizeYearDisplay = (val) => {
  if (!val || typeof val === "object") return "";
  const cleaned = formatAcademicYear(val);
  return cleaned ? toBengaliDigits(cleaned) : "";
};

export const FALLBACK_AVATAR_DATA_URI =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' fill='%2394a3b8'><circle cx='50' cy='36' r='20'/><path d='M20 86c0-16.5 13.5-30 30-30s30 13.5 30 30z'/></svg>";

export const isValidImageUrl = (url) => {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (
    !trimmed ||
    trimmed === "null" ||
    trimmed === "undefined" ||
    trimmed === "[object Object]"
  ) {
    return false;
  }
  return /^(https?:\/\/|\/|data:image\/)/i.test(trimmed);
};

// Bengali to English digit mapping and digit extractor helpers
export const bnToEnDigits = (str) => {
  if (!str && str !== 0) return "";
  const bnDigits = {
    "০": "0",
    "১": "1",
    "২": "2",
    "৩": "3",
    "৪": "4",
    "৫": "5",
    "৬": "6",
    "৭": "7",
    "৮": "8",
    "৯": "9",
  };
  return String(str).replace(/[০-৯]/g, (d) => bnDigits[d] || d);
};

export const parseSeatNumber = (seat) => {
  if (!seat && seat !== 0) return 0;
  const enStr = bnToEnDigits(seat);
  const match = enStr.match(/\d+/);
  return match ? parseInt(match[0], 10) : 0;
};

export const parseHallNumber = (hall) => {
  if (!hall && hall !== 0) return 0;
  const enStr = bnToEnDigits(hall);
  const match = enStr.match(/\d+/);
  return match ? parseInt(match[0], 10) : 0;
};

const clampPositiveInt = (val, fallback = 1, max = 500) => {
  const cleaned = bnToEnDigits(val);
  const parsed = parseInt(cleaned, 10);
  if (isNaN(parsed) || parsed < 1) return fallback;
  return Math.min(max, parsed);
};

const SEATS_PER_TABLE_PRESETS = [2, 3, 4, 5];
const STUDENTS_PER_HALL_PRESETS = [16, 24, 32, 44];

// হলের কনফিগারেশন এবং অবস্থান
export const HALL_CONFIGS = {
  1: {
    hallNo: 1,
    name: "হল নং ১",
    location: "নিচ তলার নার্সারির রুম",
    fullTitle: "হল নং ১ — নিচ তলার নার্সারির রুম",
    shortTitle: "নিচ তলা (নার্সারি)",
    floor: "নিচ তলা",
    capacity: 16,
    deskCount: 8,
    rows: 4,
  },
  2: {
    hallNo: 2,
    name: "হল নং ২",
    location: "২য় তলার থ্রির রুম",
    fullTitle: "হল নং ২ — ২য় তলার থ্রির রুম",
    shortTitle: "২য় তলা (ক্লাস থ্রি)",
    floor: "২য় তলা",
    capacity: 16,
    deskCount: 8,
    rows: 4,
  },
  3: {
    hallNo: 3,
    name: "হল নং ৩",
    location: "২য় তলার ক্লাস টু এর রুম",
    fullTitle: "হল নং ৩ — ২য় তলার ক্লাস টু এর রুম",
    shortTitle: "২য় তলা (ক্লাস টু)",
    floor: "২য় তলা",
    capacity: 16,
    deskCount: 8,
    rows: 4,
  },
  4: {
    hallNo: 4,
    name: "হল নং ৪",
    location: "৩য় তলায় হিফজ বিভাগের ক্লাস রুম",
    fullTitle: "হল নং ৪ — ৩য় তলায় হিফজ বিভাগের ক্লাস রুম",
    shortTitle: "৩য় তলা (হিফজ বিভাগ)",
    floor: "৩য় তলা",
    capacity: 44,
    deskCount: 22,
    rows: 11,
  },
};

const ORDERED_HALL_NUMS = Object.keys(HALL_CONFIGS)
  .map(Number)
  .sort((a, b) => a - b);

const createDefaultHallSettings = () => {
  const initial = {};
  ORDERED_HALL_NUMS.forEach((hNo) => {
    initial[hNo] = {
      seatsPerTable: 2,
      studentsPerHall: HALL_CONFIGS[hNo].capacity,
    };
  });
  return initial;
};

const getLocalizedHallInfo = (hNo, t, language) => {
  const num = Number(hNo);
  const hasPreset = num >= 1 && num <= 4;
  const fullTitle = hasPreset
    ? t(`examResults.seatPlan.hall${num}Full`)
    : `${t("examResults.seatPlan.hallNoPrefix")} ${toLocalizedDigits(hNo, language)}`;
  const parts = String(fullTitle).split("—");
  const name =
    parts[0]?.trim() ||
    `${t("examResults.seatPlan.hallNoPrefix")} ${toLocalizedDigits(hNo, language)}`;
  const location =
    parts[1]?.trim() ||
    (hasPreset ? t(`examResults.seatPlan.hall${num}Short`) : name);
  return { name, location, fullTitle };
};

const getSeatPositionLabel = (index, totalPerTable, t, language) => {
  if (totalPerTable === 1) return t("examResults.seatPlan.singleSeat");
  if (totalPerTable === 2) {
    return index === 0
      ? t("examResults.seatPlan.leftSeat")
      : t("examResults.seatPlan.rightSeat");
  }
  if (totalPerTable === 3) {
    if (index === 0) return t("examResults.seatPlan.leftShort");
    if (index === 1) return t("examResults.seatPlan.middleShort");
    return t("examResults.seatPlan.rightShort");
  }
  return `${t("examResults.seatPlan.slotLabel")} ${toLocalizedDigits(index + 1, language)}`;
};

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000"
).replace(/\/$/, "");

export default function ExamHallMapPage() {
  const { t, language, dir } = useLanguage();
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const printAreaRef = useRef(null);
  const requestSeqRef = useRef(0);

  // স্টেটসমূহ
  const [selectedHall, setSelectedHall] = useState(1);
  const [selectedSemester, setSelectedSemester] = useState("বার্ষিক পরীক্ষা");
  const [examList, setExamList] = useState([
    "১ম সাময়িক পরীক্ষা",
    "২য় সাময়িক পরীক্ষা",
    "বার্ষিক পরীক্ষা",
  ]);
  const [examYear, setExamYear] = useState(DEFAULT_ACADEMIC_YEAR);
  const [selectedYear, setSelectedYear] = useState("");
  const [availableYears, setAvailableYears] = useState([DEFAULT_ACADEMIC_YEAR]);
  const [showPhotos, setShowPhotos] = useState(true);

  // ডাইনামিক হল কনফিগারেশন স্টেট (প্রতি হল আলাদা অথবা সব হলে গ্লোবালি প্রয়োগ)
  const [hallSettings, setHallSettings] = useState(createDefaultHallSettings);
  const [applyGlobally, setApplyGlobally] = useState(false);

  const activeSetting = hallSettings[selectedHall] || {
    seatsPerTable: 2,
    studentsPerHall: HALL_CONFIGS[selectedHall]?.capacity || 16,
  };
  const seatsPerTable = Math.max(1, activeSetting.seatsPerTable || 2);
  const studentsPerHall = Math.max(1, activeSetting.studentsPerHall || 16);

  // কাস্টম ইনপুট ড্রাফট স্টেট (যাতে ইউজার সংখ্যা টাইপ বা মুছে লিখতে পারেন)
  const [customSeatsInput, setCustomSeatsInput] = useState(String(seatsPerTable));
  const [customCapacityInput, setCustomCapacityInput] = useState(
    String(studentsPerHall)
  );

  // সক্রিয় শিক্ষার্থীর তালিকা (ব্যাকএন্ড API থেকে লোড)
  const [allStudents, setAllStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isPrinting, setIsPrinting] = useState(false);

  // নির্বাচিত হল বা কনফিগ পরিবর্তনে কাস্টম ইনপুট সিঙ্ক
  const syncInputsForHall = useCallback((hallNo, settingsObj) => {
    const cfg = settingsObj[hallNo] || { seatsPerTable: 2, studentsPerHall: 16 };
    setCustomSeatsInput(String(cfg.seatsPerTable));
    setCustomCapacityInput(String(cfg.studentsPerHall));
  }, []);

  const handleSelectHall = (hallNo) => {
    setSelectedHall(hallNo);
    syncInputsForHall(hallNo, hallSettings);
  };

  // প্রতি টেবিলে আসন আপডেট (একক হল অথবা গ্লোবাল)
  const updateSeatsPerTable = useCallback(
    (nextVal) => {
      const safeVal = clampPositiveInt(nextVal, 2, 12);
      setCustomSeatsInput(String(safeVal));
      setHallSettings((prev) => {
        if (applyGlobally) {
          const updated = {};
          ORDERED_HALL_NUMS.forEach((hNo) => {
            updated[hNo] = { ...prev[hNo], seatsPerTable: safeVal };
          });
          return updated;
        }
        return {
          ...prev,
          [selectedHall]: { ...prev[selectedHall], seatsPerTable: safeVal },
        };
      });
    },
    [applyGlobally, selectedHall]
  );

  // প্রতি হলে শিক্ষার্থী/ধারণক্ষমতা আপডেট (একক হল অথবা গ্লোবাল)
  const updateStudentsPerHall = useCallback(
    (nextVal) => {
      const safeVal = clampPositiveInt(nextVal, 16, 300);
      setCustomCapacityInput(String(safeVal));
      setHallSettings((prev) => {
        if (applyGlobally) {
          const updated = {};
          ORDERED_HALL_NUMS.forEach((hNo) => {
            updated[hNo] = { ...prev[hNo], studentsPerHall: safeVal };
          });
          return updated;
        }
        return {
          ...prev,
          [selectedHall]: { ...prev[selectedHall], studentsPerHall: safeVal },
        };
      });
    },
    [applyGlobally, selectedHall]
  );

  // বর্তমান হলের সেটিংস এক ক্লিকে সব হলে প্রয়োগ করা
  const handleApplyCurrentToAllHalls = () => {
    setHallSettings((prev) => {
      const updated = {};
      ORDERED_HALL_NUMS.forEach((hNo) => {
        updated[hNo] = {
          ...prev[hNo],
          seatsPerTable,
          studentsPerHall,
        };
      });
      return updated;
    });
    toast.success(
      t("examResults.seatPlan.appliedAllHallsToast", {
        seats: toLocalizedDigits(seatsPerTable, language),
        cap: toLocalizedDigits(studentsPerHall, language),
      })
    );
  };

  // ডিফল্ট কনফিগারেশনে রিসেট করা
  const handleResetConfigs = () => {
    const defaults = createDefaultHallSettings();
    setHallSettings(defaults);
    setApplyGlobally(false);
    syncInputsForHall(selectedHall, defaults);
    toast.info(t("examResults.seatPlan.resetConfigToast"));
  };

  // পরীক্ষার তালিকা লাইভ লোড (ব্যাকএন্ড API)
  useEffect(() => {
    let isMounted = true;
    const fetchExams = async () => {
      try {
        const res = await serverRequest(`${API_BASE_URL}/api/admit-cards/exams`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (
          isMounted &&
          data?.success &&
          Array.isArray(data.data) &&
          data.data.length > 0
        ) {
          setExamList(data.data);
          setSelectedSemester((prev) =>
            data.data.includes(prev) ? prev : data.data[0]
          );
        }
      } catch (err) {
        console.warn("Could not fetch exam list, using defaults:", err);
      }
    };
    fetchExams();
    return () => {
      isMounted = false;
    };
  }, []);

  // ব্যাকএন্ড API থেকে নির্দিষ্ট হলের সক্রিয় ও অনুমোদিত শিক্ষার্থী লোড
  const fetchHallData = useCallback(async () => {
    const requestId = ++requestSeqRef.current;
    try {
      setLoading(true);
      setError(null);

      let studentList = [];

      // ১. নির্দিষ্ট হলের সিট প্ল্যান ডাটা লোড
      const currentYearVal = String(selectedYear || examYear || "");
      const queryParams = new URLSearchParams({
        hallNo: String(selectedHall),
        academicYear: currentYearVal,
        examName: String(selectedSemester || ""),
        semester: String(selectedSemester || ""),
        year: currentYearVal,
      });

      const res = await serverRequest(
        `${API_BASE_URL}/api/seat-plan?${queryParams.toString()}`,
        {
          cache: "no-store",
          headers: { "Cache-Control": "no-cache" },
        }
      );

      if (!res.ok) {
        throw new Error(`Server returned ${res.status}`);
      }

      const data = await res.json();
      if (requestId !== requestSeqRef.current) return;

      if (data?.success) {
        const serverYears = Array.isArray(data.years)
          ? Array.from(
              new Set(data.years.map(normalizeYearDisplay).filter(Boolean))
            )
          : [];
        const serverAcademicYear =
          normalizeYearDisplay(data.academicYear) ||
          serverYears[0] ||
          DEFAULT_ACADEMIC_YEAR;

        const mergedYears =
          serverYears.length > 0
            ? serverYears.includes(serverAcademicYear)
              ? serverYears
              : [serverAcademicYear, ...serverYears]
            : [serverAcademicYear];

        setAvailableYears(mergedYears);
        setExamYear(selectedYear || serverAcademicYear);
      } else {
        throw new Error(data?.message || "সিট প্ল্যান ডাটা পাওয়া যায়নি।");
      }

      if (data?.success && Array.isArray(data.data) && data.data.length > 0) {
        studentList = data.data
          .map((s) => ({
            ...s,
            seatNo: parseSeatNumber(s.seatNo),
            hallNo: parseHallNumber(s.hallNo),
          }))
          .filter((s) => s.hallNo === Number(selectedHall) && s.seatNo > 0);
      } else if (!selectedYear) {
        // ফলব্যাক ২: যদি /api/seat-plan খালি থাকে (এবং নির্দিষ্ট বছর ফিল্টার না থাকে), মূল /api/students থেকে ওই হলের একটিভ শিক্ষার্থীদের ফিল্টার
        let fallbackData = null;
        try {
          const fallbackRes = await serverRequest(
            `${API_BASE_URL}/api/students?status=Approved&activity=active&limit=1000`,
            { cache: "no-store" }
          );
          if (fallbackRes.ok) {
            fallbackData = await fallbackRes.json();
          }
        } catch (e) {
          console.warn("External students fallback failed:", e);
        }

        if (requestId !== requestSeqRef.current) return;

        if (fallbackData?.success && Array.isArray(fallbackData.data)) {
          const derivedYears = Array.from(
            new Set(
              fallbackData.data
                .map((s) => normalizeYearDisplay(s.sessionYear))
                .filter(Boolean)
            )
          ).sort((a, b) => Number(bnToEnDigits(b)) - Number(bnToEnDigits(a)));

          if (derivedYears.length > 0) {
            setAvailableYears((prev) =>
              Array.from(new Set([...derivedYears, ...prev]))
            );
            if (!data?.academicYear) {
              setExamYear(derivedYears[0]);
            }
          }

          studentList = fallbackData.data
            .filter((s) => {
              const h = s.seatPlan?.hallNo || s.hallNo;
              const studentHallNo = parseHallNumber(h);
              return studentHallNo === Number(selectedHall);
            })
            .map((s) => {
              const seatNum = parseSeatNumber(s.seatPlan?.seatNo || s.seatNo);
              const className =
                (s.divisionPreHifz?.active && s.divisionPreHifz.class) ||
                (s.divisionHifz?.active && s.divisionHifz.class) ||
                (s.divisionAcademy?.active && s.divisionAcademy.class) ||
                s.officeUse?.recommendedClass ||
                s.class ||
                "N/A";
              const divisionName = s.divisionPreHifz?.active
                ? "প্রি-হিফজ"
                : s.divisionHifz?.active
                  ? "হিফজ"
                  : s.divisionAcademy?.active
                    ? "একাডেমিক"
                    : s.divisionName || "অন্যান্য";
              return {
                _id: s._id?.$oid || s._id || s.studentId,
                hallNo: Number(selectedHall),
                seatNo: seatNum,
                benchNo:
                  s.seatPlan?.benchNo ||
                  s.benchNo ||
                  (seatNum > 0 ? Math.ceil(seatNum / 2) : ""),
                class: className,
                divisionName,
                name: s.studentNameBangla || s.studentNameEnglish || s.name || "",
                studentNameBangla: s.studentNameBangla || "",
                studentNameEnglish: s.studentNameEnglish || "",
                studentId: s.studentId || "",
                roll: s.roll || s.officeUse?.rollNumber || "",
                studentImage:
                  s.studentImage ||
                  s.profilePhoto ||
                  s.photoUrl ||
                  s.profileImage ||
                  s.image ||
                  s.avatar ||
                  "",
              };
            })
            .filter((s) => s.seatNo > 0);
        }
      }

      if (requestId !== requestSeqRef.current) return;
      setAllStudents(studentList);
    } catch (err) {
      if (requestId !== requestSeqRef.current) return;
      console.error("Error loading hall map data:", err);
      setError({ type: "key", value: "examResults.seatPlan.hallMapLoadError" });
      toast.error(tRef.current("examResults.seatPlan.seatPlanLoadFailed"));
    } finally {
      if (requestId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [selectedHall, selectedSemester, selectedYear, examYear]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHallData();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchHallData]);

  // সিট নম্বর অনুযায়ী স্টুডেন্টদের ম্যাপ তৈরি (strictly match BOTH seat.hallNo === selectedHall AND seat.seatNo === slotNumber)
  const studentMapBySeatNo = useMemo(() => {
    const map = {};
    allStudents.forEach((s) => {
      const studentHall = parseHallNumber(s.hallNo);
      const seat = parseSeatNumber(s.seatNo);
      if (
        studentHall === Number(selectedHall) &&
        seat &&
        !isNaN(seat) &&
        seat > 0
      ) {
        map[seat] = s;
      }
    });
    return map;
  }, [allStudents, selectedHall]);

  const activeHallConfig = useMemo(() => {
    const base = HALL_CONFIGS[selectedHall] || HALL_CONFIGS[1];
    const totalTables = Math.max(1, Math.ceil(studentsPerHall / seatsPerTable));
    return {
      ...base,
      seatsPerTable,
      capacity: studentsPerHall,
      deskCount: totalTables,
      rows: seatsPerTable >= 4 ? totalTables : Math.ceil(totalTables / 2),
    };
  }, [selectedHall, seatsPerTable, studentsPerHall]);

  // ডাইনামিক টেবিল চাঙ্কিং (Math.ceil(studentsPerHall / seatsPerTable))
  // এবং বিভাজ্য না হলে শেষ টেবিলে সারিবদ্ধ খালি প্লেসহোল্ডার স্লট যুক্ত করা
  const { tables, deskRows } = useMemo(() => {
    const perTable = Math.max(1, seatsPerTable);
    const hallCap = Math.max(1, studentsPerHall);
    const totalTables = Math.max(1, Math.ceil(hallCap / perTable));

    const builtTables = [];
    for (let tIdx = 0; tIdx < totalTables; tIdx++) {
      const startSeat = tIdx * perTable + 1;
      const actualEndSeat = Math.min(startSeat + perTable - 1, hallCap);
      const seats = [];

      for (let sOffset = 0; sOffset < perTable; sOffset++) {
        const seatNo = startSeat + sOffset;
        const isPlaceholder = seatNo > hallCap;
        seats.push({
          seatNo,
          isPlaceholder,
          positionLabel: getSeatPositionLabel(sOffset, perTable, t, language),
          student: isPlaceholder ? null : studentMapBySeatNo[seatNo] || null,
        });
      }

      builtTables.push({
        benchNo: tIdx + 1,
        label: `${t("examResults.seatPlan.table")} ${toLocalizedDigits(tIdx + 1, language)}`,
        seatRange:
          startSeat === actualEndSeat
            ? `${t("examResults.seatPlan.seat")} ${toLocalizedDigits(startSeat, language)}`
            : `${t("examResults.seatPlan.seat")} ${toLocalizedDigits(startSeat, language)}–${toLocalizedDigits(actualEndSeat, language)}`,
        seats,
      });
    }

    // ২ বা ৩ আসনের জন্য বাম/ডান ২-কলাম রো, ৪+ আসনের জন্য পূর্ণ-প্রস্থ একক-কলাম রো
    const pairedRows = [];
    if (perTable >= 4) {
      builtTables.forEach((desk, idx) => {
        pairedRows.push({
          rowIdx: idx + 1,
          rowLabel: `${t("examResults.seatPlan.rowLabel")} ${toLocalizedDigits(idx + 1, language)}`,
          singleDesk: desk,
        });
      });
    } else {
      for (let i = 0; i < builtTables.length; i += 2) {
        pairedRows.push({
          rowIdx: Math.floor(i / 2) + 1,
          rowLabel: `${t("examResults.seatPlan.rowLabel")} ${toLocalizedDigits(Math.floor(i / 2) + 1, language)}`,
          leftDesk: builtTables[i],
          rightDesk: builtTables[i + 1] || null,
        });
      }
    }

    return { tables: builtTables, deskRows: pairedRows };
  }, [seatsPerTable, studentsPerHall, studentMapBySeatNo, t, language]);

  // হলের পরিসংখ্যান
  const stats = useMemo(() => {
    const capacity = activeHallConfig.capacity;
    let occupied = 0;
    for (let seatNo = 1; seatNo <= studentsPerHall; seatNo++) {
      if (studentMapBySeatNo[seatNo]) {
        occupied++;
      }
    }
    const unassignedAllHalls = Math.max(
      0,
      Object.keys(studentMapBySeatNo).length - occupied
    );
    return {
      capacity,
      occupied,
      vacant: Math.max(0, capacity - occupied),
      totalTables: tables.length,
      seatsPerTable,
      totalActiveAllHalls: allStudents.length,
      unassignedAllHalls,
    };
  }, [
    studentMapBySeatNo,
    studentsPerHall,
    activeHallConfig,
    tables.length,
    seatsPerTable,
    allStudents.length,
  ]);

  // প্রিন্ট হ্যান্ডলার (react-to-print)
  const reactToPrintFn = useReactToPrint({
    contentRef: printAreaRef,
    documentTitle: `Exam-Hall-Map-${activeHallConfig.name}-${seatsPerTable}x${tables.length}-${selectedSemester}-${examYear}`,
    suppressErrors: true,
    onPrintError: (errorLocation, err) => {
      console.warn("Print error suppressed:", errorLocation, err);
      setIsPrinting(false);
    },
    onBeforePrint: async () => {
      setIsPrinting(true);
      if (printAreaRef.current) {
        const images = Array.from(printAreaRef.current.querySelectorAll("img"));
        await Promise.all(
          images.map((img) => {
            if (img.complete && img.naturalWidth > 0) {
              return typeof img.decode === "function"
                ? img.decode().catch(() => {})
                : Promise.resolve();
            }
            return new Promise((resolve) => {
              img.addEventListener("load", resolve, { once: true });
              img.addEventListener("error", resolve, { once: true });
            });
          })
        );
      }
    },
    onAfterPrint: () => {
      setIsPrinting(false);
    },
  });

  const handlePrint = () => {
    if (!printAreaRef.current || isPrinting) return;
    reactToPrintFn();
  };

  const activeHallDisplay = getLocalizedHallInfo(selectedHall, t, language);
  const resolvedError = error
    ? error.type === "key"
      ? t(error.value)
      : error.value
    : null;

  return (
    <div
      dir={dir}
      className="p-3 sm:p-5 lg:p-8 bg-slate-50 exam-result-page dark:bg-surface-dark min-h-screen space-y-5 font-bornomala text-slate-800 dark:text-text-body"
    >
      {/* ----------------- ১. পেজ হেডার ও নেভিগেশন বার ----------------- */}
      <div className="print:hidden bg-white exam-result-card dark:bg-surface-card p-4 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-border-soft shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <Link
              href="/dashboard/shared/academics/exam-results/exam/seat-plan/seat-entry"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 dark:text-accent-soft hover:text-emerald-950 dark:hover:text-white bg-emerald-50 dark:bg-surface-tint px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-border-soft transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
              <span>{t("examResults.seatPlan.navEntry")}</span>
            </Link>
            <span className="text-xs text-slate-400 dark:text-text-muted">•</span>
            <Link
              href="/dashboard/shared/academics/exam-results/exam/seat-plan/seat-stickers"
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-text-muted hover:text-emerald-800 dark:hover:text-accent-soft transition-colors"
            >
              <span>{t("examResults.seatPlan.navStickers")}</span>
            </Link>
            <span className="text-xs text-slate-400 dark:text-text-muted">•</span>
            <Link
              href="/dashboard/shared/academics/exam-results/exam/seat-plan/Hall&Class-wise-summary"
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-text-muted hover:text-emerald-800 dark:hover:text-accent-soft transition-colors"
            >
              <span>{t("examResults.seatPlan.navSummary")}</span>
            </Link>
            <span className="text-xs text-slate-400 dark:text-text-muted">•</span>
            <span className="text-xs font-bold text-slate-500 dark:text-text-muted">
              {t("examResults.seatPlan.navHallMap")}
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-primary-dark dark:text-accent-soft tracking-tight flex flex-wrap items-center gap-2">
            <span>{t("examResults.seatPlan.hallMapTitle")}</span>
            <span className="bg-emerald-100 dark:bg-surface-tint text-primary-dark dark:text-accent-soft text-xs font-black px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-border-soft">
              {t("examResults.seatPlan.dynamicLayout")}
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-text-muted mt-1">
            {t("examResults.seatPlan.hallMapSubtitle", {
              seatsPerTable: toLocalizedDigits(seatsPerTable, language),
              tables: toLocalizedDigits(stats.totalTables, language),
              capacity: toLocalizedDigits(stats.capacity, language),
            })}
          </p>
        </div>

        {/* প্রিন্ট বাটন এবং ছবি টগল */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowPhotos((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              showPhotos
                ? "bg-emerald-50 dark:bg-surface-tint text-emerald-900 dark:text-accent-soft border-emerald-300 dark:border-border-soft shadow-2xs"
                : "bg-slate-100 dark:bg-surface-subtle text-slate-600 dark:text-text-muted border-slate-300 dark:border-border-soft"
            }`}
          >
            {showPhotos ? (
              <>
                <Eye className="w-4 h-4 text-emerald-700 dark:text-accent-soft" />
                <span>{t("examResults.seatPlan.photoVisible")}</span>
              </>
            ) : (
              <>
                <EyeOff className="w-4 h-4 text-slate-500 dark:text-text-muted" />
                <span>{t("examResults.seatPlan.photoHidden")}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            disabled={loading || isPrinting}
            className="inline-flex items-center gap-2 bg-primary-dark hover:bg-primary text-amber-300 hover:text-amber-200 font-black px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isPrinting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t("examResults.common.preparingPrint")}</span>
              </>
            ) : (
              <>
                <Printer className="w-4 h-4" />
                <span>
                  {t("examResults.seatPlan.printHallMap")} (
                  {seatsPerTable >= 3 ? "A4 Landscape" : "A4 Portrait"})
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ----------------- ২. ডাইনামিক কনফিগারেশন ও হল নির্বাচন কন্ট্রোল বার ----------------- */}
      <div className="print:hidden bg-white exam-result-card dark:bg-surface-card p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-border-soft shadow-xs space-y-4">
        {/* ২.১ হল নির্বাচন ট্যাবসমূহ */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label className="text-xs font-black text-slate-600 dark:text-text-muted uppercase tracking-wider">
              {t("examResults.seatPlan.selectHallRoom")}
            </label>
            <span className="text-[11px] font-bold text-slate-500 dark:text-text-muted font-ubuntu">
              {t("examResults.seatPlan.activeTotalStudents")}{" "}
              {toLocalizedDigits(stats.totalActiveAllHalls, language)}{" "}
              {t("examResults.common.personUnit")}
              {stats.unassignedAllHalls > 0 && (
                <span className="ms-2 text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2 py-0.5 rounded">
                  {t("examResults.seatPlan.overflowStudents")}{" "}
                  {toLocalizedDigits(stats.unassignedAllHalls, language)}{" "}
                  {t("examResults.common.personUnit")}
                </span>
              )}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {ORDERED_HALL_NUMS.map((hNo) => {
              const hall = HALL_CONFIGS[hNo];
              const hallDisplay = getLocalizedHallInfo(hNo, t, language);
              const cfg = hallSettings[hNo] || {
                seatsPerTable: 2,
                studentsPerHall: hall.capacity,
              };
              const hallSeatsPerTable = Math.max(1, cfg.seatsPerTable || 2);
              const hallCapacity = Math.max(1, cfg.studentsPerHall || hall.capacity);
              const hallTotalTables = Math.max(
                1,
                Math.ceil(hallCapacity / hallSeatsPerTable)
              );
              const isSelected = selectedHall === hNo;
              return (
                <button
                  key={hNo}
                  type="button"
                  onClick={() => handleSelectHall(hNo)}
                  className={`p-3 rounded-xl border text-start transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between gap-1.5 ${
                    isSelected
                      ? "bg-primary-dark dark:bg-primary text-white border-primary-dark dark:border-accent shadow-sm ring-2 ring-emerald-600/30 dark:ring-accent/40"
                      : "bg-slate-50 dark:bg-surface-subtle hover:bg-emerald-50/50 dark:hover:bg-surface-tint text-slate-700 dark:text-text-body border-slate-200 dark:border-border-soft hover:border-emerald-300 dark:hover:border-accent"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-xs font-black px-2 py-0.5 rounded ${
                        isSelected
                          ? "bg-amber-300 text-slate-900"
                          : "bg-emerald-100 dark:bg-surface-tint text-emerald-900 dark:text-accent-soft"
                      }`}
                    >
                      {hallDisplay.name}
                    </span>
                    <span
                      className={`text-[10px] font-bold font-ubuntu ${
                        isSelected
                          ? "text-amber-200"
                          : "text-emerald-800 dark:text-accent-soft"
                      }`}
                    >
                      {isSelected
                        ? `${toLocalizedDigits(stats.occupied, language)}/${toLocalizedDigits(hallCapacity, language)} ${t("examResults.common.personUnit")}`
                        : `${toLocalizedDigits(hallCapacity, language)} ${t("examResults.seatPlan.seat")}`}
                    </span>
                  </div>
                  <h4
                    className={`text-xs font-bold leading-snug line-clamp-1 ${
                      isSelected ? "text-white" : "text-slate-800 dark:text-text-body"
                    }`}
                  >
                    {hallDisplay.location}
                  </h4>
                  <div
                    className={`text-[10px] font-bold font-ubuntu flex items-center justify-between ${
                      isSelected ? "text-emerald-200" : "text-slate-500 dark:text-text-muted"
                    }`}
                  >
                    <span>
                      {toLocalizedDigits(hallTotalTables, language)}{" "}
                      {t("examResults.seatPlan.table")}
                    </span>
                    <span>•</span>
                    <span>
                      {toLocalizedDigits(hallSeatsPerTable, language)}{" "}
                      {t("examResults.seatPlan.seatsPerTableShort")}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ২.২ ডাইনামিক টেবিল আসন ও হলের ধারণক্ষমতা কন্ট্রোল প্যানেল */}
        <div className="p-3.5 rounded-xl bg-emerald-50/50 exam-result-panel dark:bg-surface-subtle border border-emerald-200/80 dark:border-border-soft space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-emerald-200/60 dark:border-border-soft">
            <div className="flex items-center gap-1.5 text-xs font-black text-primary-dark dark:text-accent-soft">
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700 dark:text-accent-soft" />
              <span>
                {t("examResults.seatPlan.dynamicConfig")} (
                {applyGlobally
                  ? t("examResults.seatPlan.allHalls")
                  : activeHallDisplay.name}
                )
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {/* একক হল বনাম গ্লোবাল মোড টগল */}
              <div
                role="radiogroup"
                aria-label="Configuration Scope"
                className="inline-flex items-center bg-white dark:bg-surface-card p-0.5 rounded-lg border border-slate-300 dark:border-border-soft"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={!applyGlobally}
                  onClick={() => setApplyGlobally(false)}
                  className={`px-2 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                    !applyGlobally
                      ? "bg-primary-dark text-amber-300"
                      : "text-slate-600 dark:text-text-muted hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {t("examResults.seatPlan.thisHallOnly")}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={applyGlobally}
                  onClick={() => setApplyGlobally(true)}
                  className={`px-2 py-1 rounded-md font-bold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                    applyGlobally
                      ? "bg-primary-dark text-amber-300"
                      : "text-slate-600 dark:text-text-muted hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Globe className="w-3 h-3" />
                  <span>{t("examResults.seatPlan.allHallsGlobal")}</span>
                </button>
              </div>

              {!applyGlobally && (
                <button
                  type="button"
                  onClick={handleApplyCurrentToAllHalls}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-surface-card hover:bg-emerald-100 dark:hover:bg-surface-tint text-emerald-900 dark:text-accent-soft border border-emerald-300 dark:border-border-soft font-bold transition-colors cursor-pointer"
                  title={t("examResults.seatPlan.applyAllHallsTitle")}
                >
                  <Globe className="w-3 h-3" />
                  <span>{t("examResults.seatPlan.applyAllHalls")}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleResetConfigs}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-surface-card hover:bg-slate-100 dark:hover:bg-surface-tint text-slate-600 dark:text-text-muted border border-slate-300 dark:border-border-soft font-bold transition-colors cursor-pointer"
                title={t("examResults.seatPlan.resetDefaultTitle")}
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t("examResults.common.reset")}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
            {/* ক) প্রতি টেবিলে আসন (Seats per Table) */}
            <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-surface-card p-2.5 rounded-xl border border-slate-200 dark:border-border-soft">
              <span className="font-black text-slate-700 dark:text-text-body flex items-center gap-1 shrink-0">
                <Users className="w-3.5 h-3.5 text-emerald-700 dark:text-accent-soft" />
                {t("examResults.seatPlan.seatsPerTableLabel")}
              </span>
              <div className="inline-flex items-center bg-slate-100 dark:bg-surface-subtle p-0.5 rounded-lg border border-slate-200 dark:border-border-soft">
                {SEATS_PER_TABLE_PRESETS.map((count) => {
                  const active = seatsPerTable === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => updateSeatsPerTable(count)}
                      className={`px-2.5 py-1 rounded-md font-bold font-ubuntu transition-all cursor-pointer ${
                        active
                          ? "bg-primary-dark text-amber-300 shadow-2xs"
                          : "text-slate-600 dark:text-text-muted hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      {toLocalizedDigits(count, language)}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 ms-auto">
                <label
                  htmlFor="custom-seats-per-table"
                  className="text-[11px] font-bold text-slate-500 dark:text-text-muted"
                >
                  {t("examResults.seatPlan.customLabel")}
                </label>
                <input
                  id="custom-seats-per-table"
                  type="number"
                  min={1}
                  max={12}
                  value={customSeatsInput}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setCustomSeatsInput(raw);
                    const parsed = parseInt(raw, 10);
                    if (!isNaN(parsed) && parsed >= 1) {
                      updateSeatsPerTable(parsed);
                    }
                  }}
                  onBlur={() => {
                    const safe = clampPositiveInt(customSeatsInput, seatsPerTable, 12);
                    updateSeatsPerTable(safe);
                  }}
                  className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-border-soft bg-slate-50 exam-result-input font-bold font-ubuntu text-center text-slate-900 dark:text-text-body focus:outline-emerald-600"
                />
              </div>
            </div>

            {/* খ) প্রতি হলে শিক্ষার্থী / ধারণক্ষমতা (Students per Hall) */}
            <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-surface-card p-2.5 rounded-xl border border-slate-200 dark:border-border-soft">
              <span className="font-black text-slate-700 dark:text-text-body flex items-center gap-1 shrink-0">
                <LayoutGrid className="w-3.5 h-3.5 text-emerald-700 dark:text-accent-soft" />
                {t("examResults.seatPlan.hallCapacity")}
              </span>
              <div className="inline-flex items-center bg-slate-100 dark:bg-surface-subtle p-0.5 rounded-lg border border-slate-200 dark:border-border-soft">
                {STUDENTS_PER_HALL_PRESETS.map((cap) => {
                  const active = studentsPerHall === cap;
                  return (
                    <button
                      key={cap}
                      type="button"
                      onClick={() => updateStudentsPerHall(cap)}
                      className={`px-2.5 py-1 rounded-md font-bold font-ubuntu transition-all cursor-pointer ${
                        active
                          ? "bg-primary-dark text-amber-300 shadow-2xs"
                          : "text-slate-600 dark:text-text-muted hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      {toLocalizedDigits(cap, language)}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 ms-auto">
                <label
                  htmlFor="custom-students-per-hall"
                  className="text-[11px] font-bold text-slate-500 dark:text-text-muted"
                >
                  {t("examResults.seatPlan.customLabel")}
                </label>
                <input
                  id="custom-students-per-hall"
                  type="number"
                  min={1}
                  max={300}
                  value={customCapacityInput}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setCustomCapacityInput(raw);
                    const parsed = parseInt(raw, 10);
                    if (!isNaN(parsed) && parsed >= 1) {
                      updateStudentsPerHall(parsed);
                    }
                  }}
                  onBlur={() => {
                    const safe = clampPositiveInt(
                      customCapacityInput,
                      studentsPerHall,
                      300
                    );
                    updateStudentsPerHall(safe);
                  }}
                  className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-border-soft bg-slate-50 exam-result-input font-bold font-ubuntu text-center text-slate-900 dark:text-text-body focus:outline-emerald-600"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ২.৩ পরীক্ষা, শিক্ষাবর্ষ ও লাইভ সামারি ব্যাজ */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-border-soft text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-600 dark:text-text-muted">
                {t("examResults.common.exam")}:
              </span>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="bg-slate-50 exam-result-input border border-slate-300 dark:border-border-soft rounded-lg px-2.5 py-1 font-bold text-slate-800 dark:text-text-body focus:outline-emerald-600 cursor-pointer"
              >
                {examList.map((exam) => (
                  <option key={exam} value={exam}>
                    {localizeExamName(exam, language)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-600 dark:text-text-muted">
                {t("examResults.common.sessionYear")}:
              </span>
              <select
                value={selectedYear || examYear}
                onChange={(e) => {
                  const nextYear = e.target.value;
                  setSelectedYear(nextYear);
                  setExamYear(nextYear);
                }}
                className="bg-slate-50 exam-result-input border border-slate-300 dark:border-border-soft rounded-lg px-2.5 py-1 font-bold text-slate-800 dark:text-text-body font-ubuntu focus:outline-emerald-600 cursor-pointer"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {toLocalizedDigits(yr, language)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* লাইভ স্ট্যাটাস কাউন্ট */}
          <div className="flex flex-wrap items-center gap-2 font-ubuntu">
            <span className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-lg font-bold">
              {t("examResults.seatPlan.totalStudentsLabel")}{" "}
              <strong className="text-emerald-950 dark:text-white font-black">
                {toLocalizedDigits(stats.occupied, language)}
              </strong>
              /{toLocalizedDigits(stats.capacity, language)}
            </span>
            <span className="bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-200 border border-sky-200 dark:border-sky-800 px-2.5 py-1 rounded-lg font-bold">
              {t("examResults.seatPlan.totalTablesLabel")}{" "}
              <strong className="text-sky-950 dark:text-white font-black">
                {toLocalizedDigits(stats.totalTables, language)}
              </strong>{" "}
              ({toLocalizedDigits(stats.seatsPerTable, language)}{" "}
              {t("examResults.seatPlan.seatsPerTableShort")})
            </span>
            <span className="bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800 px-2.5 py-1 rounded-lg font-bold">
              {t("examResults.seatPlan.emptySeatsLabel")}{" "}
              <strong className="text-amber-950 dark:text-white font-black">
                {toLocalizedDigits(stats.vacant, language)}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* ----------------- ৩. অন-স্ক্রিন ক্লাসরুম ফ্লোর প্ল্যান ভিউ ----------------- */}
      <div className="bg-white exam-result-card dark:bg-surface-card p-4 sm:p-6 lg:p-8 rounded-2xl border border-slate-200 dark:border-border-soft shadow-xs">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500 dark:text-text-muted space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-700 dark:text-accent-soft" />
            <p className="font-bold text-sm">
              {t("examResults.seatPlan.loadingHallMap")}
            </p>
          </div>
        ) : resolvedError ? (
          <div className="p-8 text-center text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl space-y-2">
            <p className="font-bold">{resolvedError}</p>
            <button
              onClick={fetchHallData}
              className="text-xs font-bold underline cursor-pointer text-rose-700 dark:text-rose-300"
            >
              {t("examResults.common.retry")}
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {/* রুম ইনফো টাইটেল ব্যানার */}
            <div className="bg-gradient-to-r from-primary-dark to-primary-dark text-white p-4 rounded-xl shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-start">
              <div>
                <div className="inline-block bg-amber-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider mb-1">
                  {t("examResults.seatPlan.hallMapPrintTitle")}
                </div>
                <h2 className="text-base sm:text-lg lg:text-xl font-black text-amber-200">
                  {activeHallDisplay.fullTitle}
                </h2>
                <p className="text-xs text-emerald-100 mt-0.5">
                  {localizeExamName(selectedSemester, language)} -{" "}
                  {toLocalizedDigits(examYear, language)}{" "}
                  {t("examResults.common.sessionYear")} •{" "}
                  {t("examResults.seatPlan.totalStudentsLabel")}{" "}
                  {toLocalizedDigits(stats.occupied, language)}/
                  {toLocalizedDigits(stats.capacity, language)}{" "}
                  {t("examResults.common.personUnit")}
                </p>
              </div>

              <div className="bg-white/10 px-4 py-2 rounded-lg border border-white/20 text-center shrink-0">
                <span className="text-[10px] text-emerald-200 block font-semibold">
                  {t("examResults.seatPlan.dynamicLayout")} (
                  {toLocalizedDigits(stats.totalTables, language)}{" "}
                  {t("examResults.seatPlan.table")})
                </span>
                <span className="text-sm font-black text-white">
                  {t("examResults.seatPlan.perTableLabel")}{" "}
                  {toLocalizedDigits(seatsPerTable, language)}{" "}
                  {t("examResults.seatPlan.seat")} •{" "}
                  {seatsPerTable >= 4
                    ? t("examResults.seatPlan.fullRows")
                    : t("examResults.seatPlan.twoColAisle")}
                </span>
              </div>
            </div>

            {/* সম্মুখভাগ নির্দেশক (Whiteboard & Invigilator Desk) */}
            <div className="bg-slate-800 dark:bg-surface-dark text-white border-2 border-slate-700 dark:border-border-soft rounded-xl p-3 shadow-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-lg">🪑</span>
                <div>
                  <span className="text-xs font-black text-amber-300 block">
                    {t("examResults.seatPlan.teacherTableDais")}
                  </span>
                  <span className="text-[10px] text-slate-300">
                    Invigilator Desk • {t("examResults.seatPlan.frontSide")}
                  </span>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-600 rounded-lg px-4 py-1 text-center hidden sm:block">
                <span className="text-xs font-black text-emerald-300 tracking-wide">
                  📋 {t("examResults.seatPlan.whiteboardArea")}
                </span>
              </div>

              <div className="text-[10px] font-bold text-slate-400 bg-slate-900/80 px-2.5 py-1 rounded border border-slate-700 shrink-0">
                {t("examResults.seatPlan.entrance")} 🚪
              </div>
            </div>

            {/* ক্লাসরুম গ্রিড */}
            <div className="space-y-4">
              {deskRows.map((row) =>
                row.singleDesk ? (
                  <div key={`row-${row.rowIdx}`} className="w-full">
                    <DeskContainer
                      desk={row.singleDesk}
                      seatsPerTable={seatsPerTable}
                      showPhoto={showPhotos}
                    />
                  </div>
                ) : (
                  <div
                    key={`row-${row.rowIdx}`}
                    className={`grid gap-2.5 sm:gap-3 items-stretch ${
                      seatsPerTable === 3
                        ? "grid-cols-1 xl:grid-cols-[1fr_auto_1fr]"
                        : "grid-cols-1 md:grid-cols-[1fr_auto_1fr]"
                    }`}
                  >
                    {/* বাম পাশের টেবিল */}
                    <DeskContainer
                      desk={row.leftDesk}
                      seatsPerTable={seatsPerTable}
                      showPhoto={showPhotos}
                    />

                    {/* কেন্দ্রীয় হাঁটার পথ (Central Walking Aisle) */}
                    <div
                      className={`${
                        seatsPerTable === 3 ? "hidden xl:flex" : "hidden md:flex"
                      } w-10 sm:w-12 flex-col items-center justify-center border-x-2 border-dashed border-slate-300 dark:border-border-soft bg-slate-100/70 dark:bg-surface-subtle rounded-md select-none py-2 text-center`}
                    >
                      <span className="text-[9px] font-black text-slate-400 dark:text-text-muted tracking-widest uppercase [writing-mode:vertical-lr] rotate-180">
                        {t("examResults.seatPlan.aisle")}
                      </span>
                    </div>

                    {/* ডান পাশের টেবিল (বিজোড় সংখ্যক টেবিল হলে সারিবদ্ধ খালি স্পেসার) */}
                    {row.rightDesk ? (
                      <DeskContainer
                        desk={row.rightDesk}
                        seatsPerTable={seatsPerTable}
                        showPhoto={showPhotos}
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="hidden md:flex items-center justify-center rounded-xl border-2 border-dashed border-slate-200/70 dark:border-border-soft/60 bg-slate-50/40 dark:bg-surface-subtle/40 text-[11px] font-bold text-slate-300 dark:text-text-muted"
                      >
                        {t("examResults.seatPlan.emptySpace")}
                      </div>
                    )}
                  </div>
                )
              )}
            </div>

            {/* ক্লাসরুম পেছনের সীমানা নির্দেশক */}
            <div className="text-center py-2 border-t-2 border-dashed border-slate-300 dark:border-border-soft text-xs font-bold text-slate-400 dark:text-text-muted">
              {t("examResults.seatPlan.backOfClass")}
            </div>
          </div>
        )}
      </div>

      {/* ----------------- ৪. অফ-স্ক্রিন প্রিন্ট এলিমেন্ট (A4 Print View via react-to-print) ----------------- */}
      <div
        aria-hidden="true"
        className="fixed -left-[9999px] -top-[9999px] w-0 h-0 overflow-hidden pointer-events-none"
      >
        <div
          ref={printAreaRef}
          style={{ width: seatsPerTable >= 3 ? "297mm" : "210mm" }}
        >
          <HallMapPrintTemplate
            hallConfig={activeHallConfig}
            hallDisplay={activeHallDisplay}
            semester={selectedSemester}
            year={examYear}
            deskRows={deskRows}
            stats={stats}
            seatsPerTable={seatsPerTable}
            showPhoto={showPhotos}
          />
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// ডাইনামিক টেবিল/বেঞ্চ কন্টেইনার কম্পোনেন্ট (Desk Container)
// -------------------------------------------------------------
function DeskContainer({ desk, seatsPerTable = 2, showPhoto = true, isPrint = false }) {
  const isDense = seatsPerTable >= 3;
  const isUltraDense = seatsPerTable >= 5;

  // অন-স্ক্রিন রেসপন্সিভ গ্রিড (যাতে ২, ৩, ৪, ৫ বা কাস্টম N আসন কখনো ওভারফ্লো না করে)
  const getScreenGridClass = () => {
    if (seatsPerTable === 1) return "grid-cols-1";
    if (seatsPerTable === 2) return "grid-cols-1 sm:grid-cols-2";
    if (seatsPerTable === 3) return "grid-cols-1 sm:grid-cols-3";
    if (seatsPerTable === 4) return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";
    if (seatsPerTable === 5) return "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5";
    return "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4";
  };

  const useCustomInlineCols = isPrint || seatsPerTable > 5;
  const inlineGridStyle = useCustomInlineCols
    ? {
        gridTemplateColumns: `repeat(${seatsPerTable}, minmax(${
          isPrint ? "0" : "150px"
        }, 1fr))`,
      }
    : undefined;

  return (
    <div
      className={`rounded-xl shadow-2xs flex flex-col justify-between min-w-0 border-2 ${
        isPrint
          ? isDense
            ? "bg-white border-slate-300 print-desk-box p-1.5"
            : "bg-white border-slate-300 print-desk-box p-2"
          : "bg-white dark:bg-surface-subtle border-slate-300 dark:border-border-soft p-2 sm:p-2.5"
      }`}
    >
      {/* টেবিলের পরিচিতি হেডার */}
      <div
        className={`flex items-center justify-between gap-1 border-b pb-1 mb-1.5 text-[9px] sm:text-[10px] font-bold ${
          isPrint
            ? "border-slate-200 text-slate-600"
            : "border-slate-200 dark:border-border-soft text-slate-600 dark:text-text-muted"
        }`}
      >
        <span
          className={`px-2 py-0.5 rounded font-ubuntu font-bold border shrink-0 ${
            isPrint
              ? "bg-slate-100 text-slate-800 border-slate-200"
              : "bg-slate-100 dark:bg-surface-card text-slate-800 dark:text-text-body border-slate-200 dark:border-border-soft"
          }`}
        >
          {desk.label}
        </span>
        <span
          className={`font-ubuntu truncate ${
            isPrint ? "text-slate-500" : "text-slate-500 dark:text-text-muted"
          }`}
        >
          {desk.seatRange}
        </span>
      </div>

      {/* ডাইনামিক আসন গ্রিড */}
      <div className={!isPrint && seatsPerTable > 5 ? "overflow-x-auto pb-1" : ""}>
        <div
          style={inlineGridStyle}
          className={`grid items-stretch flex-1 ${
            isPrint
              ? isUltraDense
                ? "gap-1"
                : "gap-1.5"
              : useCustomInlineCols
                ? "gap-1.5"
                : `${getScreenGridClass()} gap-1.5 sm:gap-2`
          }`}
        >
          {(desk.seats || []).map((slot) => (
            <StudentSeatCard
              key={slot.seatNo}
              slot={slot}
              positionLabel={slot.positionLabel}
              seatsPerTable={seatsPerTable}
              showPhoto={showPhoto}
              isPrint={isPrint}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// একক শিক্ষার্থীর আসন কার্ড কম্পোনেন্ট (Student Seat Card)
// -------------------------------------------------------------
function StudentSeatCard({
  slot,
  positionLabel,
  seatsPerTable = 2,
  showPhoto = true,
  isPrint = false,
}) {
  const { t, language } = useLanguage();
  const { seatNo, student, isPlaceholder } = slot;
  const isOccupied = Boolean(student);
  const isDense = seatsPerTable >= 3;
  const isUltraDense = seatsPerTable >= 5;

  // বিভাজ্য না হলে শেষ টেবিলের সারিবদ্ধতা রক্ষার জন্য অতিরিক্ত প্লেসহোল্ডার স্লট
  if (isPlaceholder) {
    return (
      <div
        className={`border border-dashed rounded-lg flex flex-col items-center justify-center text-center min-w-0 ${
          isPrint
            ? "border-slate-200 bg-slate-50/30 text-slate-300"
            : "border-slate-200 dark:border-border-soft/60 bg-slate-50/30 dark:bg-surface-card/40 text-slate-300 dark:text-text-muted"
        } ${
          isPrint
            ? isUltraDense
              ? "h-[22mm] p-1"
              : isDense
                ? "h-[24mm] p-1"
                : "h-[34mm] p-2"
            : isDense
              ? "min-h-[80px] p-1.5"
              : "min-h-[85px] p-2"
        }`}
      >
        <span className="text-[8px] font-bold">
          {t("examResults.seatPlan.emptySlot")}
        </span>
      </div>
    );
  }

  if (!isOccupied) {
    return (
      <div
        className={`border-2 border-dashed rounded-lg flex flex-col items-center justify-between text-center min-w-0 ${
          isPrint
            ? "border-slate-300 bg-slate-50/50 text-slate-400"
            : "border-slate-300 dark:border-border-soft bg-slate-50/50 dark:bg-surface-card/60 text-slate-400 dark:text-text-muted"
        } ${
          isPrint
            ? isUltraDense
              ? "h-[22mm] p-1"
              : isDense
                ? "h-[24mm] p-1"
                : "h-[34mm] p-2"
            : isDense
              ? "min-h-[80px] p-1.5"
              : "min-h-[85px] p-2"
        }`}
      >
        <div className="flex items-center justify-between w-full gap-0.5">
          <span
            className={`font-bold text-[8.5px] px-1 py-0.2 rounded font-ubuntu shrink-0 ${
              isPrint
                ? "bg-slate-200 text-slate-600"
                : "bg-slate-200 dark:bg-surface-tint text-slate-600 dark:text-text-muted"
            }`}
          >
            {t("examResults.seatPlan.seat")} {toLocalizedDigits(seatNo, language)}
          </span>
          <span className="text-[7.5px] text-slate-400 dark:text-text-muted truncate">
            {positionLabel}
          </span>
        </div>
        <div className="my-auto">
          <span
            className={`${
              isDense && isPrint ? "text-xs" : "text-sm"
            } block opacity-40`}
          >
            🪑
          </span>
          <span
            className={`${
              isDense ? "text-[8.5px]" : "text-[9.5px]"
            } font-bold text-slate-400 dark:text-text-muted`}
          >
            {t("examResults.seatPlan.emptySeat")}
          </span>
        </div>
        <span className="text-[7px] text-slate-400 dark:text-text-muted">
          {t("examResults.seatPlan.unassigned")}
        </span>
      </div>
    );
  }

  const studentClass = student.class
    ? localizeClassName(student.class, language)
    : t("examResults.common.na");
  const studentDisplayName =
    language === "en"
      ? student.studentNameEnglish ||
        student.name ||
        t("examResults.common.noName")
      : student.name ||
        student.studentNameEnglish ||
        t("examResults.common.noName");
  const rollDisplay = student.roll ? toLocalizedDigits(student.roll, language) : "—";
  const idDisplay = student.studentId
    ? toLocalizedDigits(student.studentId, language)
    : "—";

  return (
    <div
      className={`border rounded-lg flex flex-col justify-between transition-all relative overflow-hidden shadow-2xs min-w-0 ${
        isPrint
          ? "bg-white border-slate-300"
          : "bg-white dark:bg-surface-card border-slate-300 dark:border-border-soft"
      } ${
        isPrint
          ? isUltraDense
            ? "h-[22mm] p-1"
            : isDense
              ? "h-[24mm] p-1"
              : "h-[34mm] p-1.5"
          : isDense
            ? "min-h-[80px] p-1.5"
            : "min-h-[85px] p-1.5 sm:p-2"
      }`}
    >
      {/* ১. টপ বার: হাই-কন্ট্রাস্ট আসন ব্যাজ ও শ্রেণি */}
      <div className="flex items-center justify-between gap-1 mb-0.5">
        <span
          className={`bg-primary-dark text-amber-300 font-black px-1.5 py-0.2 rounded font-ubuntu leading-tight shrink-0 shadow-2xs ${
            isUltraDense
              ? "text-[8px]"
              : isDense
                ? "text-[9px]"
                : "text-[10px] sm:text-[10.5px]"
          }`}
        >
          {t("examResults.seatPlan.seat")} {toLocalizedDigits(seatNo, language)}
        </span>
        <span
          className={`border font-bold px-1 py-0.2 rounded truncate ${
            isPrint
              ? "bg-emerald-50 text-emerald-900 border-emerald-200"
              : "bg-emerald-50 dark:bg-surface-tint text-emerald-900 dark:text-accent-soft border-emerald-200 dark:border-border-soft"
          } ${
            isUltraDense
              ? "text-[7.5px] max-w-[52px]"
              : isDense
                ? "text-[8px] max-w-[65px]"
                : "text-[8.5px] sm:text-[9px] max-w-[85px]"
          }`}
        >
          {studentClass}
        </span>
      </div>

      {/* ২. মূল বডি: ছবি + নাম ও রোল */}
      <div
        className={`flex items-center my-auto min-w-0 ${
          isDense ? "gap-1" : "gap-1.5 sm:gap-2"
        }`}
      >
        {showPhoto && (
          <div
            className={`rounded-full border overflow-hidden relative flex items-center justify-center shrink-0 shadow-2xs ${
              isPrint
                ? "border-slate-300 bg-slate-100"
                : "border-slate-300 dark:border-border-soft bg-slate-100 dark:bg-surface-subtle"
            } ${
              isUltraDense
                ? isPrint
                  ? "w-5 h-5"
                  : "w-6 h-6"
                : isDense
                  ? isPrint
                    ? "w-6 h-6"
                    : "w-7 h-7"
                  : "w-8 h-8 sm:w-9 sm:h-9"
            }`}
          >
            {isValidImageUrl(student.studentImage) ? (
              <img
                src={student.studentImage.trim()}
                alt={studentDisplayName}
                loading="eager"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_AVATAR_DATA_URI;
                }}
              />
            ) : (
              <span className="text-[10px] sm:text-xs text-slate-400">👤</span>
            )}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <h4
            className={`font-black leading-tight truncate ${
              isPrint ? "text-slate-900" : "text-slate-900 dark:text-text-body"
            } ${
              isUltraDense
                ? isPrint
                  ? "text-[8.5px]"
                  : "text-[9.5px]"
                : isDense
                  ? isPrint
                    ? "text-[9px]"
                    : "text-[10.5px]"
                  : "text-[11px] sm:text-[11.5px]"
            }`}
          >
            {studentDisplayName}
          </h4>
          <div
            className={`font-ubuntu font-bold flex items-center gap-1 mt-0.5 truncate ${
              isPrint ? "text-slate-600" : "text-slate-600 dark:text-text-muted"
            } ${
              isUltraDense
                ? isPrint
                  ? "text-[6.5px]"
                  : "text-[7.5px]"
                : isDense
                  ? isPrint
                    ? "text-[7px]"
                    : "text-[8px]"
                  : "text-[8.5px] sm:text-[9px]"
            }`}
          >
            <span>
              {t("examResults.common.roll")}: {rollDisplay}
            </span>
            <span>•</span>
            <span
              className={`truncate ${
                isPrint ? "text-slate-500" : "text-slate-500 dark:text-text-muted"
              }`}
            >
              {t("examResults.common.id")}: {idDisplay}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// A4 ডাইনামিক প্রিন্ট টেমপ্লেট কম্পোনেন্ট (react-to-print)
// -------------------------------------------------------------
function HallMapPrintTemplate({
  hallDisplay,
  semester,
  year,
  deskRows,
  stats,
  seatsPerTable = 2,
  showPhoto = true,
}) {
  const { t, language, dir } = useLanguage();
  const isLandscape = seatsPerTable >= 3;
  const isSingleColumn = seatsPerTable >= 4;
  const rowsPerPage = seatsPerTable >= 5 ? 5 : isSingleColumn ? 4 : isLandscape ? 4 : 6;
  const printFontFamily =
    language === "ar"
      ? "var(--font-family-ar)"
      : language === "en"
        ? "var(--font-family-en)"
        : "var(--font-family-bn)";
  const dateLocale =
    language === "ar" ? "ar-EG" : language === "en" ? "en-GB" : "bn-BD";

  const pages = [];
  for (let i = 0; i < deskRows.length; i += rowsPerPage) {
    pages.push(deskRows.slice(i, i + rowsPerPage));
  }
  if (pages.length === 0) {
    pages.push([]);
  }
  const isMultiPage = pages.length > 1;

  return (
    <div dir={dir} className="print-paper-sheet font-bornomala text-slate-900 bg-white">
      {/* প্রিন্ট স্টাইল ইনজেকশন */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @page {
              size: A4 ${isLandscape ? "landscape" : "portrait"};
              margin: 8mm;
            }
            @media print {
              html, body {
                width: 100% !important;
                height: auto !important;
                margin: 0 !important;
                padding: 0 !important;
                background: #ffffff !important;
                color: #0f172a !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
                font-family: ${printFontFamily} !important;
              }
              .no-print {
                display: none !important;
              }
              .hall-print-sheet {
                width: ${isLandscape ? "281mm" : "194mm"} !important;
                min-height: ${isLandscape ? "190mm" : "275mm"} !important;
                max-height: ${isLandscape ? "194mm" : "281mm"} !important;
                margin: 0 auto !important;
                padding: 0 !important;
                box-sizing: border-box !important;
                page-break-after: always !important;
                break-after: page !important;
                page-break-inside: avoid !important;
                break-inside: avoid !important;
                display: flex !important;
                flex-direction: column !important;
                justify-content: space-between !important;
                overflow: hidden !important;
                background: #ffffff !important;
                color: #0f172a !important;
              }
              .hall-print-sheet:last-child {
                page-break-after: auto !important;
                break-after: auto !important;
              }
              .print-desk-box {
                box-sizing: border-box !important;
                border: 1.5px solid #475569 !important;
                background-color: #ffffff !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
            }
          `,
        }}
      />

      {pages.map((pageRows, pageIdx) => (
        <div
          key={`page-${pageIdx}`}
          className={`hall-print-sheet ${
            isLandscape ? "w-[281mm] h-[192mm]" : "w-[194mm] h-[278mm]"
          } mx-auto p-0 flex flex-col justify-between overflow-hidden bg-white`}
        >
          {/* ১. প্রাতিষ্ঠানিক প্রিন্ট হেডার */}
          <div className="border-b-2 border-primary-dark pb-1.5 flex-shrink-0">
            <div className="flex items-center justify-between gap-2">
              {/* লোগো */}
              <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center bg-white border border-emerald-900/30">
                <img
                  src={siteConfig.assets.logo}
                  alt={`${siteConfig.name.short} Logo`}
                  width={48}
                  height={48}
                  loading="eager"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-[1.05]"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = FALLBACK_AVATAR_DATA_URI;
                  }}
                />
              </div>

              {/* মাদ্রাসার নাম ও হলের টাইটেল */}
              <div className="flex-1 text-center min-w-0">
                <h2 className="text-lg font-black text-primary-dark tracking-tight leading-tight">
                  {getSiteText(siteConfig.name, language)}
                </h2>
                <p className="text-[9.5px] text-slate-600 font-bold">
                  {getSiteText(siteConfig.address, language)}
                </p>
                <div className="inline-block bg-primary-dark text-amber-300 font-black text-[11px] px-3 py-0.5 rounded-full mt-0.5 font-ubuntu shadow-2xs">
                  {hallDisplay.fullTitle} •{" "}
                  {toLocalizedDigits(stats.totalTables, language)}{" "}
                  {t("examResults.seatPlan.table")} ×{" "}
                  {toLocalizedDigits(seatsPerTable, language)}{" "}
                  {t("examResults.seatPlan.seat")}
                </div>
              </div>

              {/* পরীক্ষার তথ্য ও পৃষ্ঠা নম্বর */}
              <div className="text-end shrink-0 space-y-0.5 text-[9px] text-slate-700">
                <div className="bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-bold text-emerald-950">
                  {localizeExamName(semester, language)}
                </div>
                <div className="font-ubuntu font-bold">
                  {t("examResults.common.sessionYear")}:{" "}
                  {toLocalizedDigits(year, language)}
                </div>
                {isMultiPage && (
                  <div className="text-[8px] text-slate-500 font-bold">
                    {t("examResults.common.page")}{" "}
                    {toLocalizedDigits(pageIdx + 1, language)}/
                    {toLocalizedDigits(pages.length, language)}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ২. সম্মুখভাগ নির্দেশক (Whiteboard & Front Indicator) */}
          <div className="bg-slate-900 text-white rounded-lg px-3 py-1 flex items-center justify-between text-[10px] font-bold my-1 flex-shrink-0 border border-slate-700">
            <span className="text-amber-300">
              🪑 {t("examResults.seatPlan.frontDaisPrint")}
            </span>
            <span className="bg-slate-800 px-3 py-0.5 rounded text-emerald-300 border border-slate-600">
              📋 {t("examResults.seatPlan.whiteboardShort")}
            </span>
            <span className="text-slate-300">
              {t("examResults.seatPlan.entranceShort")} 🚪
            </span>
          </div>

          {/* ৩. মূল ক্লাসরুম টেবিল গ্রিড */}
          <div className="flex-1 flex flex-col justify-around py-0.5">
            {pageRows.map((row) =>
              row.singleDesk ? (
                <div key={`print-row-${row.rowIdx}`} className="w-full my-0.5">
                  <DeskContainer
                    desk={row.singleDesk}
                    seatsPerTable={seatsPerTable}
                    showPhoto={showPhoto}
                    isPrint={true}
                  />
                </div>
              ) : (
                <div
                  key={`print-row-${row.rowIdx}`}
                  className={`grid gap-x-1 items-stretch my-0.5 ${
                    isLandscape
                      ? "grid-cols-[134mm_11mm_134mm]"
                      : "grid-cols-[89mm_12mm_89mm]"
                  }`}
                >
                  {/* বাম পাশের টেবিল */}
                  <DeskContainer
                    desk={row.leftDesk}
                    seatsPerTable={seatsPerTable}
                    showPhoto={showPhoto}
                    isPrint={true}
                  />

                  {/* হাঁটার পথ (Central Aisle) */}
                  <div className="flex flex-col items-center justify-around border-x border-dashed border-slate-300 bg-slate-50 rounded select-none py-1 text-center">
                    <span className="text-[7px] font-black text-slate-400 tracking-wider uppercase [writing-mode:vertical-lr] rotate-180">
                      {t("examResults.seatPlan.aisleShort")}
                    </span>
                    <div className="w-1 h-1 rounded-full bg-slate-300"></div>
                    <span className="text-[7px] font-black text-slate-400 tracking-wider uppercase [writing-mode:vertical-lr] rotate-180">
                      {t("examResults.seatPlan.aisleShort")}
                    </span>
                  </div>

                  {/* ডান পাশের টেবিল */}
                  {row.rightDesk ? (
                    <DeskContainer
                      desk={row.rightDesk}
                      seatsPerTable={seatsPerTable}
                      showPhoto={showPhoto}
                      isPrint={true}
                    />
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/40" />
                  )}
                </div>
              )
            )}
          </div>

          {/* ৪. প্রিন্ট ফুটার (স্বাক্ষর ও পরিসংখ্যান) */}
          <div className="border-t border-slate-300 pt-1.5 flex items-end justify-between text-[9px] text-slate-600 flex-shrink-0">
            <div className="font-ubuntu space-y-0.5">
              <div>
                {t("examResults.seatPlan.capacityLabel")}{" "}
                <strong>{toLocalizedDigits(stats.capacity, language)}</strong>{" "}
                {t("examResults.common.personUnit")} |{" "}
                {t("examResults.seatPlan.totalTablesLabel")}{" "}
                <strong>{toLocalizedDigits(stats.totalTables, language)}</strong>{" "}
                {t("examResults.common.itemUnit")} |{" "}
                {t("examResults.seatPlan.perTableLabel")}{" "}
                <strong>{toLocalizedDigits(seatsPerTable, language)}</strong>{" "}
                {t("examResults.seatPlan.seat")} |{" "}
                {t("examResults.seatPlan.presentStudentsLabel")}{" "}
                <strong>{toLocalizedDigits(stats.occupied, language)}</strong>{" "}
                {t("examResults.common.personUnit")}
              </div>
              <div className="text-[7.5px] text-slate-400">
                {t("examResults.seatPlan.printDateLabel")}{" "}
                {toLocalizedDigits(new Date().toLocaleDateString(dateLocale), language)}
              </div>
            </div>

            <div className="flex items-center gap-8 text-center">
              <div>
                <div className="w-24 border-b border-dashed border-slate-400 mb-0.5"></div>
                <span className="text-[8px] font-bold text-slate-700">
                  {t("examResults.common.invigilatorSign")}
                </span>
              </div>
              <div>
                <div className="w-24 border-b border-dashed border-slate-400 mb-0.5"></div>
                <span className="text-[8px] font-bold text-slate-700">
                  {t("examResults.common.controllerOrPrincipal")}
                </span>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
