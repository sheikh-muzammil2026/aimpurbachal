/**
 * Shared result parsing, absenteeism, and Spoken English helper utilities.
 *
 * Rules implemented:
 * 1. Semester Absent Logic:
 *    - If a student is absent in the Semester exam (explicit absent token OR
 *      missing semester exam mark even when a CT mark exists), the Semester
 *      sheet marks the subject Absent ("অনুপস্থিত") instead of showing only
 *      the CT mark.
 *    - In the CT Result Sheet, a valid numeric CT mark is ALWAYS shown
 *      normally regardless of Semester exam absenteeism.
 * 2. Spoken English Exclusion (1st & 2nd Semesters):
 *    - Spoken English exams were not held in 1st & 2nd Semesters.
 *    - In Combined Annual calculations, 1st & 2nd Semester Spoken English
 *      marks are excluded; only 3rd Semester Spoken English counts.
 *    - In 1st & 2nd Semester single-term sheets, Spoken English rows with no
 *      marks in that term are excluded so 3rd Semester DB entries do not mark
 *      1st/2nd Semester students as absent/incomplete.
 */

import { formatSubjectName } from "@/lib/subjectFormatter";
import { isExcludedSubjectForClass } from "@/lib/subjectConfig";
import { toBengaliDigits } from "@/lib/studentUtils";

const ABSENT_TOKENS = new Set([
  "A",
  "AB",
  "ABS",
  "ABSENT",
  "অনুঃ",
  "অনুপস্থিত",
]);

export function roundMark(val) {
  if (typeof val !== "number" || !Number.isFinite(val)) return 0;
  return Math.round(val * 100) / 100;
}

/**
 * Checks whether a raw cell value represents an explicit absence marker.
 */
export function isAbsentToken(val) {
  if (val === undefined || val === null) return false;
  const trimmed = String(val).trim();
  if (!trimmed) return false;
  return (
    ABSENT_TOKENS.has(trimmed) || ABSENT_TOKENS.has(trimmed.toUpperCase())
  );
}

/**
 * Checks whether a raw mark value is non-empty (not blank / null / "-").
 */
export function hasMarkValue(val) {
  if (val === undefined || val === null) return false;
  const trimmed = String(val).trim();
  return trimmed !== "" && trimmed !== "-";
}

/**
 * Parses a numeric mark value (preserving 0 as valid). Returns null if blank,
 * absent token, or non-numeric.
 */
export function parseNumericMark(val) {
  if (!hasMarkValue(val) || isAbsentToken(val)) return null;
  const num = typeof val === "number" ? val : parseFloat(String(val).trim());
  return Number.isFinite(num) ? num : null;
}

/**
 * Detects whether a subject name or subject-result object is Spoken English.
 */
export function isSpokenEnglishSubject(subjectOrItem) {
  const raw =
    typeof subjectOrItem === "string"
      ? subjectOrItem
      : subjectOrItem?.subject ||
        subjectOrItem?.subjectName ||
        subjectOrItem?.name ||
        "";
  const normalized = String(raw).trim().toLowerCase();
  if (!normalized) return false;
  return (
    normalized.includes("স্পোকেন ইংলিশ") ||
    normalized.includes("স্পোকেন ইংরেজি") ||
    normalized.includes("spoken english")
  );
}

/**
 * Resolves a term data object from a subject mark item.
 */
export function getTermDataForKey(item, termKey) {
  if (!item || typeof item !== "object") return {};
  if (termKey === "term1" || termKey === "১ম সাময়িক পরীক্ষা") {
    return item.term1 || item["১ম সাময়িক পরীক্ষা"] || {};
  }
  if (termKey === "term2" || termKey === "২য় সাময়িক পরীক্ষা") {
    return item.term2 || item["২য় সাময়িক পরীক্ষা"] || {};
  }
  if (
    termKey === "annual" ||
    termKey === "combined" ||
    termKey === "চূড়ান্ত সমন্বিত নম্বরপত্র" ||
    termKey === "বার্ষিক পরীক্ষা" ||
    termKey === "বার্ষিক পরিক্ষা" ||
    termKey === "বার্ষিক" ||
    termKey === "৩য় সাময়িক পরীক্ষা" ||
    termKey === "৩য় সাময়িক"
  ) {
    return item.annual || item["বার্ষিক পরীক্ষা"] || {};
  }
  return item[termKey] || {};
}

/**
 * Evaluates a subject's CT (Class Test) state strictly from the CT mark.
 * A valid numeric CT mark is ALWAYS shown normally even if the student was
 * absent in the Semester exam.
 *
 * @returns {{ status: "present" | "absent" | "empty", mark: number, isAbsent: boolean }}
 */
export function getCTMarkState(termData) {
  if (!termData || typeof termData !== "object") {
    return { status: "empty", mark: 0, isAbsent: false };
  }

  const ctNum = parseNumericMark(termData.ct);
  if (ctNum !== null) {
    return { status: "present", mark: ctNum, isAbsent: false };
  }

  if (isAbsentToken(termData.ct)) {
    return { status: "absent", mark: 0, isAbsent: true };
  }

  // Only treat legacy termData.isAbsent as CT-absent when there is no numeric CT mark
  // and no explicit semester-only absence.
  if (Boolean(termData.isAbsent) && !hasMarkValue(termData.ct)) {
    return { status: "absent", mark: 0, isAbsent: true };
  }

  return { status: "empty", mark: 0, isAbsent: false };
}

/**
 * Evaluates a subject's Semester exam state.
 * - If the student was absent in the Semester exam (explicit absent token on
 *   `exam`, OR `exam` is blank/null while a CT mark exists, OR legacy
 *   `termData.isAbsent` without a numeric `exam` mark), returns status "absent"
 *   so the Semester sheet NEVER displays only the CT mark (e.g. 15/100).
 * - If `exam` has a valid numeric mark, returns status "present" with
 *   `total = (numeric CT or 0) + exam`.
 *
 * @returns {{ status: "present" | "absent" | "empty", total: number, ct: number, exam: number, isAbsent: boolean }}
 */
export function getSemesterMarkState(termData) {
  if (!termData || typeof termData !== "object" || Object.keys(termData).length === 0) {
    return { status: "empty", total: 0, ct: 0, exam: 0, isAbsent: false };
  }

  const ctNum = parseNumericMark(termData.ct);
  const examNum = parseNumericMark(termData.exam);
  const examExplicitAbsent = isAbsentToken(termData.exam);
  const hasAnyCt = hasMarkValue(termData.ct);

  // Absent in the Semester exam (even if they have a CT mark)
  if (
    examExplicitAbsent ||
    (Boolean(termData.isAbsent) && examNum === null) ||
    (examNum === null && hasAnyCt)
  ) {
    return {
      status: "absent",
      total: 0,
      ct: ctNum ?? 0,
      exam: 0,
      isAbsent: true,
    };
  }

  // Neither CT nor Semester exam entered
  if (examNum === null) {
    return { status: "empty", total: 0, ct: 0, exam: 0, isAbsent: false };
  }

  const ctContribution = ctNum ?? 0;
  return {
    status: "present",
    total: roundMark(ctContribution + examNum),
    ct: ctContribution,
    exam: examNum,
    isAbsent: false,
  };
}

/**
 * Standard full marks for Model Test exams.
 */
export const MODEL_TEST_FULL_MARKS = 20;

/**
 * Calculates one-fourth (1/4) of obtained marks for Model Test ("অর্জিত নম্বর"),
 * rounded to at most 2 decimal places to avoid floating-point artifacts.
 * Returns null if the input is not a valid finite number.
 */
export function calculateModelTestEarnedMark(obtainedMarks) {
  const num =
    typeof obtainedMarks === "number"
      ? obtainedMarks
      : parseNumericMark(obtainedMarks);
  if (num === null || !Number.isFinite(num)) return null;
  return Math.round((num / 4) * 100) / 100;
}

/**
 * Formats a number with up to `maxDecimals` decimal places while stripping
 * trailing zeroes and decimal point (e.g. 4.00 -> "4", 3.50 -> "3.5", 3.75 -> "3.75").
 */
export function formatCleanDecimal(val, maxDecimals = 2) {
  if (val === null || val === undefined || val === "") return "";
  const num = typeof val === "number" ? val : parseFloat(String(val));
  if (!Number.isFinite(num)) return "";
  return Number(num.toFixed(maxDecimals)).toString();
}

/**
 * Evaluates a standalone Model Test mark strictly from `modelTestData.mark`.
 * Completely isolated from CT, Semester, and Combined Annual results.
 *
 * @returns {{ status: "present" | "absent" | "empty", mark: number, isAbsent: boolean }}
 */
export function getModelTestMarkState(modelTestData) {
  if (!modelTestData || typeof modelTestData !== "object") {
    return { status: "empty", mark: 0, isAbsent: false };
  }
  const rawVal =
    modelTestData.mark !== undefined ? modelTestData.mark : modelTestData.ct;
  const num = parseNumericMark(rawVal);
  if (num !== null) {
    return { status: "present", mark: num, isAbsent: false };
  }
  if (isAbsentToken(rawVal)) {
    return { status: "absent", mark: 0, isAbsent: true };
  }
  if (Boolean(modelTestData.isAbsent) && !hasMarkValue(rawVal)) {
    return { status: "absent", mark: 0, isAbsent: true };
  }
  return { status: "empty", mark: 0, isAbsent: false };
}

/**
 * Returns true if a subject mark document ONLY holds Model Test data and has
 * zero CT/Semester marks across term1, term2, and annual. Used to ensure
 * Model Test records NEVER leak into Semester, CT, or Combined Annual sheets.
 */
export function isModelTestOnlyRecord(item) {
  if (!item || typeof item !== "object") return false;
  const hasAnyTermData = ["term1", "term2", "annual"].some((k) => {
    const td = item[k];
    if (!td || typeof td !== "object") return false;
    return (
      hasMarkValue(td.ct) ||
      hasMarkValue(td.exam) ||
      isAbsentToken(td.ct) ||
      isAbsentToken(td.exam) ||
      Boolean(td.isAbsent)
    );
  });
  if (hasAnyTermData) return false;
  const mt = item.modelTest;
  if (!mt || typeof mt !== "object") return false;
  const rawVal = mt.mark !== undefined ? mt.mark : mt.ct;
  return hasMarkValue(rawVal) || isAbsentToken(rawVal) || Boolean(mt.isAbsent);
}

/**
 * Checks whether a Spoken English subject should be excluded for a single
 * 1st or 2nd Semester view (since Spoken English was not held in 1st & 2nd
 * Semesters; a Spoken English DB document may exist only because 3rd Semester
 * marks were entered).
 */
export function shouldExcludeSpokenEnglishForTerm(item, examType) {
  if (!isSpokenEnglishSubject(item)) return false;
  const isFirstOrSecond =
    examType === "term1" ||
    examType === "term2" ||
    examType === "১ম সাময়িক পরীক্ষা" ||
    examType === "২য় সাময়িক পরীক্ষা";
  if (!isFirstOrSecond) return false;

  const termData = getTermDataForKey(item, examType);
  const hasCt = hasMarkValue(termData?.ct);
  const hasExam = hasMarkValue(termData?.exam);
  return !hasCt && !hasExam;
}

const BN_DIGIT_MAP = {
  0: "০",
  1: "১",
  2: "২",
  3: "৩",
  4: "৪",
  5: "৫",
  6: "৬",
  7: "৭",
  8: "৮",
  9: "৯",
};

const AR_DIGIT_MAP = {
  0: "٠",
  1: "١",
  2: "٢",
  3: "٣",
  4: "٤",
  5: "٥",
  6: "٦",
  7: "٧",
  8: "٨",
  9: "٩",
};

const ANY_TO_EN_DIGIT = {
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
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

function normalizeDigitsToAscii(val) {
  return String(val ?? "").replace(/[০-৯٠-٩]/g, (d) => ANY_TO_EN_DIGIT[d] ?? d);
}

const BN_ORDINALS_1_TO_10 = {
  1: "১ম",
  2: "২য়",
  3: "৩য়",
  4: "৪র্থ",
  5: "৫ম",
  6: "৬ষ্ঠ",
  7: "৭ম",
  8: "৮ম",
  9: "৯ম",
  10: "১০ম",
};

const AR_ORDINALS_1_TO_19 = {
  1: "الأول",
  2: "الثاني",
  3: "الثالث",
  4: "الرابع",
  5: "الخامس",
  6: "السادس",
  7: "السابع",
  8: "الثامن",
  9: "التاسع",
  10: "العاشر",
  11: "الحادي عشر",
  12: "الثاني عشر",
  13: "الثالث عشر",
  14: "الرابع عشر",
  15: "الخامس عشر",
  16: "السادس عشر",
  17: "السابع عشر",
  18: "الثامن عشر",
  19: "التاسع عشر",
};

const AR_TENS = {
  20: "العشرون",
  30: "الثلاثون",
  40: "الأربعون",
  50: "الخمسون",
  60: "الستون",
  70: "السبعون",
  80: "الثمانون",
  90: "التسعون",
};

const AR_UNITS_COMPOUND = {
  1: "الحادي",
  2: "الثاني",
  3: "الثالث",
  4: "الرابع",
  5: "الخامس",
  6: "السادس",
  7: "السابع",
  8: "الثامن",
  9: "التاسع",
};

/**
 * Formats a positive integer merit rank as a localized ordinal:
 * - bn: ১ম, ২য়, ৩য়, ৪র্থ, ৫ম, ৬ষ্ঠ, ৭ম, ৮ম, ৯ম, ১০ম, ১১তম, ১২তম...
 * - en: 1st, 2nd, 3rd, 4th...
 * - ar: الأول، الثاني، الثالث...
 * Returns "" for empty/invalid/non-positive ranks.
 */
export function formatOrdinalRank(rank, lang = "bn") {
  if (rank === null || rank === undefined || rank === "" || rank === "-" || rank === "—") {
    return "";
  }
  const normalized = normalizeDigitsToAscii(rank).trim();
  const match = normalized.match(/^\d+/);
  if (!match) return "";
  const n = parseInt(match[0], 10);
  if (!Number.isFinite(n) || n <= 0) return "";

  if (lang === "en") {
    const mod100 = n % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
    const mod10 = n % 10;
    if (mod10 === 1) return `${n}st`;
    if (mod10 === 2) return `${n}nd`;
    if (mod10 === 3) return `${n}rd`;
    return `${n}th`;
  }

  if (lang === "ar") {
    if (AR_ORDINALS_1_TO_19[n]) return AR_ORDINALS_1_TO_19[n];
    if (n === 100) return "المئة";
    if (n < 100) {
      const tens = Math.floor(n / 10) * 10;
      const units = n % 10;
      if (units === 0 && AR_TENS[tens]) return AR_TENS[tens];
      if (AR_UNITS_COMPOUND[units] && AR_TENS[tens]) {
        return `${AR_UNITS_COMPOUND[units]} و${AR_TENS[tens]}`;
      }
    }
    const arNum = String(n).replace(/[0-9]/g, (d) => AR_DIGIT_MAP[d] ?? d);
    return `المركز ${arNum}`;
  }

  // Default: Bengali (bn)
  if (BN_ORDINALS_1_TO_10[n]) return BN_ORDINALS_1_TO_10[n];
  const bnNum = String(n).replace(/[0-9]/g, (d) => BN_DIGIT_MAP[d] ?? d);
  return `${bnNum}তম`;
}

/**
 * Checks whether a student has an absence ("অনুপস্থিত") in ANY semester/term exam.
 * Used to enforce the merit disqualification rule: if absent in any single
 * semester/term exam, the student is disqualified from receiving a merit rank.
 *
 * @param {Array} resultsList - Student's subject mark records
 * @param {string} currentExamType - Active exam type (term1/term2/annual or Bengali label)
 * @returns {boolean}
 */
export function hasAnySemesterAbsence(resultsList = [], currentExamType = "term1") {
  if (!Array.isArray(resultsList) || resultsList.length === 0) return true;

  const relevantSubjects = resultsList.filter(
    (item) =>
      !isModelTestOnlyRecord(item) &&
      !shouldExcludeSpokenEnglishForTerm(item, currentExamType),
  );
  if (relevantSubjects.length === 0) return true;

  const normalizedExam = String(currentExamType || "").replace(/\s+/g, " ").trim();
  const isAnnual =
    normalizedExam === "বার্ষিক পরীক্ষা" ||
    normalizedExam === "বার্ষিক পরিক্ষা" ||
    normalizedExam === "বার্ষিক" ||
    normalizedExam === "৩য় সাময়িক পরীক্ষা" ||
    normalizedExam === "৩য় সাময়িক" ||
    normalizedExam === "চূড়ান্ত সমন্বিত নম্বরপত্র" ||
    normalizedExam.toLowerCase() === "annual" ||
    normalizedExam.toLowerCase() === "combined";

  // Check if any subject is absent/empty in the active term
  for (const item of relevantSubjects) {
    const activeState = getSemesterMarkState(getTermDataForKey(item, currentExamType));
    if (activeState.status === "absent" || activeState.status === "empty") {
      return true;
    }
  }

  // In Combined Annual mode (or whenever term1/term2 data exist), any explicit
  // absence in 1st or 2nd semester also disqualifies merit position.
  if (isAnnual) {
    const nonSpokenSubjects = relevantSubjects.filter((item) => !isSpokenEnglishSubject(item));
    const hasAnyTerm1Data = nonSpokenSubjects.some((item) => {
      const st = getSemesterMarkState(getTermDataForKey(item, "term1"));
      return st.status === "present" || st.status === "absent";
    });
    const hasAnyTerm2Data = nonSpokenSubjects.some((item) => {
      const st = getSemesterMarkState(getTermDataForKey(item, "term2"));
      return st.status === "present" || st.status === "absent";
    });

    for (const item of nonSpokenSubjects) {
      const t1State = getSemesterMarkState(getTermDataForKey(item, "term1"));
      const t2State = getSemesterMarkState(getTermDataForKey(item, "term2"));
      if (t1State.status === "absent" || t2State.status === "absent") {
        return true;
      }
      if (hasAnyTerm1Data && t1State.status === "empty") {
        return true;
      }
      if (hasAnyTerm2Data && t2State.status === "empty") {
        return true;
      }
    }
  }

  return false;
}

const CLASS_NAME_MAP = {
  "প্লে": { bn: "প্লে", en: "Play", ar: "تمهيدي" },
  "নার্সারি": { bn: "নার্সারি", en: "Nursery", ar: "روضة" },
  "প্রথম": { bn: "প্রথম", en: "Class 1", ar: "الصف الأول" },
  "দ্বিতীয়": { bn: "দ্বিতীয়", en: "Class 2", ar: "الصف الثاني" },
  "তৃতীয়": { bn: "তৃতীয়", en: "Class 3", ar: "الصف الثالث" },
  "চতুর্থ": { bn: "চতুর্থ", en: "Class 4", ar: "الصف الرابع" },
  "পঞ্চম": { bn: "পঞ্চম", en: "Class 5", ar: "الصف الخامس" },
  "ষষ্ঠ": { bn: "ষষ্ঠ", en: "Class 6", ar: "الصف السادس" },
  "সপ্তম": { bn: "সপ্তম", en: "Class 7", ar: "الصف السابع" },
  "অষ্টম": { bn: "অষ্টম", en: "Class 8", ar: "الصف الثامن" },
  "নবম": { bn: "নবম", en: "Class 9", ar: "الصف التاسع" },
  "দশম": { bn: "দশম", en: "Class 10", ar: "الصف العاشر" },
  "১১শ শ্রেণি": { bn: "১১শ শ্রেণি", en: "Class 11", ar: "الصف الحادي عشر" },
  "১২শ শ্রেণি": { bn: "১২শ শ্রেণি", en: "Class 12", ar: "الصف الثاني عشر" },
  "কায়দা/আমপারা": { bn: "কায়দা/আমপারা", en: "Qaida / Ampara", ar: "القاعدة / عمّ بارة" },
  "নাজেরা": { bn: "নাজেরা", en: "Nazera", ar: "الناظرة" },
  "সবক": { bn: "সবক", en: "Sabaq", ar: "السبق" },
  "শুনানি": { bn: "শুনানি", en: "Shunani (Revision)", ar: "التسميع" },
  "হিফজ": { bn: "হিফজ", en: "Hifz", ar: "تحفيظ القرآن" },
};

const DEPT_NAME_MAP = {
  "প্রি-হিফজ": { bn: "প্রি-হিফজ", en: "Pre-Hifz", ar: "ما قبل التحفيظ" },
  "হিফজ": { bn: "হিফজ", en: "Hifz", ar: "التحفيظ" },
  "প্রাক-প্রাথমিক": { bn: "প্রাক-প্রাথমিক", en: "Pre-Primary", ar: "ما قبل الابتدائي" },
  "প্রাথমিক": { bn: "প্রাথমিক", en: "Primary", ar: "الابتدائي" },
  "মাধ্যমিক": { bn: "মাধ্যমিক", en: "Secondary", ar: "الثانوي" },
  "উচ্চমাধ্যমিক": { bn: "উচ্চমাধ্যমিক", en: "Higher Secondary", ar: "الثانوي العالي" },
  "একাডেমিক": { bn: "একাডেমিক", en: "Academic", ar: "الأكاديمي" },
  preHifz: { bn: "প্রি-হিফজ", en: "Pre-Hifz", ar: "ما قبل التحفيظ" },
  hifz: { bn: "হিফজ", en: "Hifz", ar: "التحفيظ" },
  prePrimary: { bn: "প্রাক-প্রাথমিক", en: "Pre-Primary", ar: "ما قبل الابتدائي" },
  primary: { bn: "প্রাথমিক", en: "Primary", ar: "الابتدائي" },
  secondary: { bn: "মাধ্যমিক", en: "Secondary", ar: "الثانوي" },
  academy: { bn: "একাডেমিক", en: "Academic", ar: "الأكاديمي" },
};

export function localizeClassName(cls, lang = "bn") {
  if (!cls) return "";
  const key = String(cls).trim();
  const hit = CLASS_NAME_MAP[key];
  return hit ? hit[lang] || hit.bn : key;
}

export function localizeDeptName(dept, lang = "bn") {
  if (!dept) return "";
  const key = String(dept).trim();
  const hit = DEPT_NAME_MAP[key];
  return hit ? hit[lang] || hit.bn : key;
}

export function localizeExamName(exam, lang = "bn", { short = false } = {}) {
  const norm = String(exam || "").replace(/\s+/g, " ").trim();
  if (norm === "term1" || norm === "১ম সাময়িক পরীক্ষা" || norm === "প্রথম সাময়িক" || norm === "প্রথম সাময়িক পরীক্ষা") {
    if (lang === "en") return short ? "1st Term" : "1st Semester Exam";
    if (lang === "ar") return short ? "الفصل الأول" : "امتحان الفصل الأول";
    return short ? "১ম সাময়িক" : "১ম সাময়িক পরীক্ষা";
  }
  if (norm === "term2" || norm === "২য় সাময়িক পরীক্ষা" || norm === "দ্বিতীয় সাময়িক" || norm === "দ্বিতীয় সাময়িক" || norm === "দ্বিতীয় সাময়িক পরীক্ষা") {
    if (lang === "en") return short ? "2nd Term" : "2nd Semester Exam";
    if (lang === "ar") return short ? "الفصل الثاني" : "امتحان الفصل الثاني";
    return short ? "২য় সাময়িক" : "২য় সাময়িক পরীক্ষা";
  }
  if (
    norm === "annual" ||
    norm === "বার্ষিক পরীক্ষা" ||
    norm === "বার্ষিক পরিক্ষা" ||
    norm === "বার্ষিক" ||
    norm === "৩য় সাময়িক পরীক্ষা" ||
    norm === "৩য় সাময়িক"
  ) {
    if (lang === "en") return short ? "3rd Term" : "3rd Semester Exam";
    if (lang === "ar") return short ? "الفصل الثالث" : "امتحان الفصل الثالث";
    return short ? "৩য় সাময়িক" : "৩য় সাময়িক পরীক্ষা";
  }
  if (norm === "combined" || norm === "চূড়ান্ত সমন্বিত নম্বরপত্র") {
    if (lang === "en") return "Final Combined Marksheet";
    if (lang === "ar") return "كشف الدرجات النهائي الموحّد";
    return "চূড়ান্ত সমন্বিত নম্বরপত্র";
  }
  if (norm === "modelTest" || norm === "মডেল টেস্ট") {
    if (lang === "en") return "Model Test";
    if (lang === "ar") return "الاختبار النموذجي";
    return "মডেল টেস্ট";
  }
  return norm;
}

export function localizeGradeRemark(grade, lang = "bn") {
  const g = String(grade || "").trim().toUpperCase();
  const map = {
    "A+": { bn: "মুমতাজ", en: "Mumtaz (Excellent)", ar: "ممتاز" },
    A: { bn: "জায়্যিদ জিদ্দান", en: "Jayyid Jiddan (Very Good)", ar: "جيد جداً" },
    "A-": { bn: "জায়্যিদ", en: "Jayyid (Good)", ar: "جيد" },
    B: { bn: "মাকবুল প্লাস", en: "Maqbul Plus (Satisfactory)", ar: "مقبول بلس" },
    C: { bn: "মাকবুল", en: "Maqbul (Pass)", ar: "مقبول" },
    F: { bn: "রাসেব", en: "Rasib (Fail)", ar: "راسب" },
  };
  return map[g] ? map[g][lang] || map[g].bn : "";
}

export function localizeStatusCode(status, lang = "bn") {
  const s = String(status || "").trim();
  const map = {
    "অনুপস্থিত": { bn: "অনুপস্থিত", en: "Absent", ar: "غائب" },
    "অনুঃ": { bn: "অনুঃ", en: "Abs", ar: "غ" },
    "অসম্পূর্ণ": { bn: "অসম্পূর্ণ", en: "Incomplete", ar: "غير مكتمل" },
    "উত্তীর্ণ": { bn: "উত্তীর্ণ", en: "Passed", ar: "ناجح" },
    "অকৃতকার্য": { bn: "অকৃতকার্য", en: "Failed", ar: "راسب" },
    "ফেইল": { bn: "ফেইল", en: "Fail", ar: "راسب" },
  };
  return map[s] ? map[s][lang] || map[s].bn : s;
}

/* ============================================================================
 * Shared Semester & 3-Term Combined Annual Grading / Summary Calculations
 * Single source of truth used by both IndividualResult and ClassWiseResult
 * ============================================================================ */

/**
 * Grade to remark conversion utility based on institutional academic standards.
 */
export function getGradeRemark(grade, fallback = "") {
  if (!grade || typeof grade !== "string") return fallback;
  const normalizedGrade = grade.trim().toUpperCase();
  switch (normalizedGrade) {
    case "A+":
      return "মুমতাজ";
    case "A":
      return "জায়্যিদ জিদ্দান";
    case "A-":
      return "জায়্যিদ";
    case "B":
      return "মাকবুল প্লাস";
    case "C":
      return "মাকবুল";
    case "F":
      return "রাসেব";
    default:
      return fallback;
  }
}

/**
 * Subject-level grade and grade point on the institutional 100-mark scale.
 */
export function calculateSubjectGrade(mark) {
  if (isAbsentToken(mark)) {
    return { grade: "অনুঃ", gpa: "-", point: 0.0, isAbsent: true };
  }
  const num = typeof mark === "number" ? mark : parseFloat(mark);
  if (isNaN(num)) return { grade: "-", gpa: "-", point: 0.0, isAbsent: false };
  if (num >= 80) return { grade: "A+", gpa: "৫.০০", point: 5.0 };
  if (num >= 70) return { grade: "A", gpa: "৪.০০", point: 4.0 };
  if (num >= 60) return { grade: "A-", gpa: "৩.০০", point: 3.0 };
  if (num >= 50) return { grade: "B", gpa: "২.০০", point: 2.0 };
  if (num >= 40) return { grade: "C", gpa: "১.০০", point: 1.0 };
  return { grade: "F", gpa: "০.০০", point: 0.0 };
}

/**
 * Maps GPA grade point to letter grade.
 */
export function getGradeFromPoint(point) {
  const num = parseFloat(point) || 0;
  if (num >= 5.0) return "A+";
  if (num >= 4.0) return "A";
  if (num >= 3.0) return "A-";
  if (num >= 2.0) return "B";
  if (num >= 1.0) return "C";
  return "F";
}

export function getOverallGradeFromGPA(gpaVal) {
  return getGradeFromPoint(gpaVal);
}

/**
 * Extracts a semester mark total (CT + Exam) or returns "অনুপস্থিত" / "-".
 */
export function parseExamData(examObj) {
  const state = getSemesterMarkState(examObj);
  if (state.status === "absent") return "অনুপস্থিত";
  if (state.status === "empty") return "-";
  return state.total;
}

export function isCombinedExamType(examName) {
  if (!examName || typeof examName !== "string") return false;
  const normalized = examName.replace(/\s+/g, " ").trim();
  return (
    normalized.toLowerCase() === "combined" ||
    normalized === "চূড়ান্ত সমন্বিত নম্বরপত্র"
  );
}

export function isAnnualExamType(examName) {
  if (!examName || typeof examName !== "string") return false;
  const normalized = examName.replace(/\s+/g, " ").trim();
  return (
    normalized === "বার্ষিক পরীক্ষা" ||
    normalized === "বার্ষিক পরিক্ষা" ||
    normalized === "বার্ষিক" ||
    normalized === "৩য় সাময়িক পরীক্ষা" ||
    normalized === "৩য় সাময়িক" ||
    normalized.toLowerCase() === "annual"
  );
}

export function isCombinedAnnualMode(examName) {
  return isAnnualExamType(examName) || isCombinedExamType(examName);
}

export function formatExamDisplayLabel(examName, { short = false } = {}) {
  if (!examName || typeof examName !== "string") return examName || "";
  if (isCombinedExamType(examName)) {
    return "চূড়ান্ত সমন্বিত নম্বরপত্র";
  }
  if (isAnnualExamType(examName)) {
    return short ? "৩য় সাময়িক" : "৩য় সাময়িক পরীক্ষা";
  }
  return examName.trim();
}

export function getTermFullMark(item, termKey) {
  const termData =
    termKey === "term1"
      ? item?.term1 || item?.["১ম সাময়িক পরীক্ষা"] || {}
      : termKey === "term2"
        ? item?.term2 || item?.["২য় সাময়িক পরীক্ষা"] || {}
        : item?.annual || item?.["বার্ষিক পরীক্ষা"] || {};

  const candidates = [
    termData?.fullMarks,
    termData?.fullMark,
    termData?.totalMarks,
    item?.fullMarks,
    item?.fullMark,
    item?.totalMarks,
  ];
  for (const val of candidates) {
    const parsed = typeof val === "number" ? val : parseFloat(val);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 100;
}

export function getSubjectTotalFullMarks(item, currentExamType) {
  if (isCombinedAnnualMode(currentExamType)) {
    if (isSpokenEnglishSubject(item)) {
      return getTermFullMark(item, "annual");
    }
    return (
      getTermFullMark(item, "term1") +
      getTermFullMark(item, "term2") +
      getTermFullMark(item, "annual")
    );
  }
  if (currentExamType === "term1" || currentExamType === "১ম সাময়িক পরীক্ষা") {
    return getTermFullMark(item, "term1");
  }
  if (currentExamType === "term2" || currentExamType === "২য় সাময়িক পরীক্ষা") {
    return getTermFullMark(item, "term2");
  }
  return getTermFullMark(item, "term1");
}

/**
 * Returns a subject's mark for the given exam type.
 * In combined/annual mode, sums 1st + 2nd + 3rd term (or 3rd term only for Spoken English),
 * while returning "অনুপস্থিত" if absent/missing in 3rd term.
 */
export function getMarkForExamType(item, currentExamType) {
  const term1Data = item.term1 || item["১ম সাময়িক পরীক্ষা"] || {};
  const term2Data = item.term2 || item["২য় সাময়িক পরীক্ষা"] || {};
  const annualData = item.annual || item["বার্ষিক পরীক্ষা"] || {};

  const t1 = parseExamData(term1Data);
  const t2 = parseExamData(term2Data);
  const ann = parseExamData(annualData);

  if (currentExamType === "term1" || currentExamType === "১ম সাময়িক পরীক্ষা") {
    return t1;
  } else if (
    currentExamType === "term2" ||
    currentExamType === "২য় সাময়িক পরীক্ষা"
  ) {
    return t2;
  } else if (isCombinedAnnualMode(currentExamType)) {
    // স্পোকেন ইংলিশ ১ম ও ২য় সাময়িকে অনুষ্ঠিত হয়নি—শুধু ৩য় সাময়িক হিসাব হবে
    if (isSpokenEnglishSubject(item)) {
      return ann;
    }

    // ৩য় সাময়িকে অনুপস্থিত থাকলে অনুপস্থিত দেখাবে
    if (isAbsentToken(ann)) return "অনুপস্থিত";
    if (t1 === "-" && t2 === "-" && ann === "-") return "-";
    if (ann === "-") return "অনুপস্থিত";

    const num1 = typeof t1 === "number" ? t1 : 0;
    const num2 = typeof t2 === "number" ? t2 : 0;
    const numAnn = typeof ann === "number" ? ann : 0;

    return roundMark(num1 + num2 + numAnn);
  }
  return "-";
}

/**
 * Computes a subject's final combined grade & grade point across all 3 terms:
 * - Pass/Fail strictly depends on 3rd term (annual).
 * - Failing or missing 1st/2nd term does NOT fail the subject if passed in 3rd term.
 * - Grade point averages (g1.point + g2.point + gAnn.point) / 3 (Spoken English uses gAnn only).
 * - Letter grade floors at "C" if passed in 3rd term.
 */
export function getFinalSubjectGradeForAnnual(item) {
  const term1Data = item.term1 || item["১ম সাময়িক পরীক্ষা"] || {};
  const term2Data = item.term2 || item["২য় সাময়িক পরীক্ষা"] || {};
  const annualData = item.annual || item["বার্ষিক পরীক্ষা"] || {};

  const isSpoken = isSpokenEnglishSubject(item);
  const ann = parseExamData(annualData);

  if (isAbsentToken(ann)) {
    return {
      grade: "অনুঃ",
      gpa: "-",
      point: 0.0,
      failed3rd: false,
      isAbsent3rd: true,
    };
  }
  if (ann === "-") {
    return {
      grade: "-",
      gpa: "-",
      point: 0.0,
      failed3rd: false,
      isAbsent3rd: true,
    };
  }

  const gAnn = calculateSubjectGrade(ann);

  // ৩য় সাময়িকে ফেল হলে সমন্বিত ফলাফলেও ফেল
  if (gAnn.point === 0) {
    return {
      grade: "F",
      gpa: "০.০০",
      point: 0.0,
      failed3rd: true,
      isAbsent3rd: false,
    };
  }

  // স্পোকেন ইংলিশে শুধু ৩য় সাময়িক গ্রেড ও পয়েন্ট প্রযোজ্য
  if (isSpoken) {
    return {
      ...gAnn,
      failed3rd: false,
      isAbsent3rd: false,
    };
  }

  const t1 = parseExamData(term1Data);
  const t2 = parseExamData(term2Data);
  const g1 =
    typeof t1 === "number" ? calculateSubjectGrade(t1) : { point: 0.0 };
  const g2 =
    typeof t2 === "number" ? calculateSubjectGrade(t2) : { point: 0.0 };

  const avgPoint = (g1.point + g2.point + gAnn.point) / 3;
  const rawGrade = getGradeFromPoint(avgPoint);
  // ৩য় সাময়িকে উত্তীর্ণ হলে এই বিষয়ে 'F' দেখানো হবে না
  const finalGrade = rawGrade === "F" ? "C" : rawGrade;

  return {
    grade: finalGrade,
    gpa: toBengaliDigits(avgPoint.toFixed(2)),
    point: avgPoint,
    failed3rd: false,
    isAbsent3rd: false,
  };
}

export function getNormalizedMarkForGrade(item, currentExamType) {
  const mark = getMarkForExamType(item, currentExamType);
  if (isAbsentToken(mark) || mark === "-") return mark;
  if (isCombinedAnnualMode(currentExamType)) {
    if (isSpokenEnglishSubject(item)) {
      return mark;
    }
    return mark / 3;
  }
  return mark;
}

export function isSubjectAbsent(item, currentExamType) {
  const termData = getTermDataForKey(item, currentExamType);
  const state = getSemesterMarkState(termData);
  return state.status === "absent" || state.status === "empty";
}

export function deduplicateSubjects(resultsList = []) {
  if (!Array.isArray(resultsList) || resultsList.length === 0) return [];
  return Array.from(
    new Map(
      resultsList.map((item, idx) => [
        String(
          item?.subjectCode ||
            item?.subjectId ||
            item?.subjectName ||
            formatSubjectName(item?.subject) ||
            item?.subject ||
            `subject-${idx}`,
        ).trim(),
        item,
      ]),
    ).values(),
  );
}

/**
 * Core single-source-of-truth semester / 3-term combined evaluator returning
 * canonical numeric & ASCII-digit summary values. Used directly by ClassWiseResult
 * (in combined mode) and wrapped by `calculateSummary` for IndividualResult.
 */
export function evaluateSemesterSummary(
  resultsList = [],
  currentExamType,
  className = "",
) {
  const uniqueResults = deduplicateSubjects(resultsList).filter(
    (item) =>
      !isModelTestOnlyRecord(item) &&
      !shouldExcludeSpokenEnglishForTerm(item, currentExamType) &&
      !isExcludedSubjectForClass(item, className || item?.class),
  );

  if (!uniqueResults || uniqueResults.length === 0) {
    return {
      totalFullMarks: 0,
      totalMarks: 0,
      average: "-",
      totalGradePoints: "-",
      gpa: "-",
      grade: "অনুঃ",
      status: "অনুপস্থিত",
      remark: "",
      hasFailed: false,
      isAbsentAll: true,
      isPartialAbsent: false,
      hasSemesterAbsence: true,
      totalSubjects: 0,
      validCount: 0,
      absentCount: 0,
    };
  }

  const totalSubjects = uniqueResults.length;
  const isAnnual = isCombinedAnnualMode(currentExamType);
  let absentCount = 0;
  let totalFullMarks = 0;
  let totalObtained = 0;
  let validCount = 0;
  let hasFailedCompulsory = false;
  let totalGradePoints = 0;
  let totalNormalizedMarks = 0;

  uniqueResults.forEach((item) => {
    totalFullMarks += getSubjectTotalFullMarks(item, currentExamType);
    const isAbsent = isSubjectAbsent(item, currentExamType);
    if (isAbsent) {
      absentCount++;
    } else {
      const mark = getMarkForExamType(item, currentExamType);
      if (typeof mark === "number") {
        totalObtained += mark;
        validCount++;
      }

      let subGrade;
      if (isAnnual) {
        subGrade = getFinalSubjectGradeForAnnual(item);
        const normMark = getNormalizedMarkForGrade(item, currentExamType);
        if (typeof normMark === "number") {
          totalNormalizedMarks += normMark;
        }
        // সমন্বিত ফলাফলে পাস/ফেল strictly ৩য় সাময়িক ফলাফলের ওপর নির্ভরশীল
        if (subGrade.failed3rd) {
          hasFailedCompulsory = true;
        }
      } else {
        const normalizedMark = getNormalizedMarkForGrade(
          item,
          currentExamType,
        );
        subGrade = calculateSubjectGrade(normalizedMark);
        if (subGrade.grade === "F" || subGrade.point === 0) {
          hasFailedCompulsory = true;
        }
      }

      totalGradePoints += subGrade.point;
    }
  });

  const hasSemesterAbsence = hasAnySemesterAbsence(
    uniqueResults,
    currentExamType,
  );

  if (absentCount === totalSubjects) {
    return {
      totalFullMarks,
      totalMarks: 0,
      average: "-",
      totalGradePoints: "-",
      gpa: "-",
      grade: "অনুঃ",
      status: "অনুপস্থিত",
      remark: "",
      hasFailed: false,
      isAbsentAll: true,
      isPartialAbsent: false,
      hasSemesterAbsence: true,
      totalSubjects,
      validCount,
      absentCount,
    };
  }

  totalObtained = roundMark(totalObtained);

  const avgMarks =
    validCount > 0
      ? ((isAnnual ? totalNormalizedMarks : totalObtained) / validCount).toFixed(
          2,
        )
      : "-";

  if (hasFailedCompulsory) {
    return {
      totalFullMarks,
      totalMarks: totalObtained,
      average: avgMarks,
      totalGradePoints: totalGradePoints.toFixed(2),
      gpa: "0.00",
      grade: "F",
      status: "অকৃতকার্য",
      remark: getGradeRemark("F"),
      hasFailed: true,
      isAbsentAll: false,
      isPartialAbsent: absentCount > 0,
      hasSemesterAbsence,
      totalSubjects,
      validCount,
      absentCount,
    };
  }

  if (absentCount > 0) {
    return {
      totalFullMarks,
      totalMarks: totalObtained,
      average: avgMarks,
      totalGradePoints: totalGradePoints.toFixed(2),
      gpa: "-",
      grade: "অসম্পূর্ণ",
      status: "অসম্পূর্ণ",
      remark: "",
      hasFailed: false,
      isAbsentAll: false,
      isPartialAbsent: true,
      hasSemesterAbsence: true,
      totalSubjects,
      validCount,
      absentCount,
    };
  }

  const rawGPA = Math.min(5.0, totalGradePoints / totalSubjects);
  const calculatedGPA = rawGPA.toFixed(2);
  const rawOverallGrade = getOverallGradeFromGPA(rawGPA);
  // ৩য় সাময়িকে সকল বিষয়ে উত্তীর্ণ হলে সমন্বিত গ্রেড কখনো 'F' হবে না
  const overallGrade =
    isAnnual && rawOverallGrade === "F" ? "C" : rawOverallGrade;

  return {
    totalFullMarks,
    totalMarks: totalObtained,
    average: avgMarks,
    totalGradePoints: totalGradePoints.toFixed(2),
    gpa: calculatedGPA,
    grade: overallGrade,
    status: "উত্তীর্ণ",
    remark: getGradeRemark(overallGrade),
    hasFailed: false,
    isAbsentAll: false,
    isPartialAbsent: false,
    hasSemesterAbsence,
    totalSubjects,
    validCount,
    absentCount,
  };
}

/**
 * Bengali-formatted summary wrapper used by IndividualResult marksheets.
 */
export function calculateSummary(
  resultsList = [],
  currentExamType,
  className = "",
) {
  const evalRes = evaluateSemesterSummary(
    resultsList,
    currentExamType,
    className,
  );

  if (evalRes.totalSubjects === 0) {
    return {
      totalFullMarks: "০",
      totalObtained: "অনুপস্থিত",
      average: "-",
      grade: "অনুঃ",
      gpa: "-",
      status: "অনুপস্থিত",
      remark: "",
    };
  }

  if (evalRes.isAbsentAll) {
    return {
      totalFullMarks: toBengaliDigits(evalRes.totalFullMarks),
      totalObtained: "অনুপস্থিত",
      average: "-",
      grade: "অনুঃ",
      gpa: "-",
      status: "অনুপস্থিত",
      remark: "",
    };
  }

  return {
    totalFullMarks: toBengaliDigits(evalRes.totalFullMarks),
    totalObtained: toBengaliDigits(evalRes.totalMarks),
    average: toBengaliDigits(evalRes.average),
    grade: evalRes.grade,
    gpa: evalRes.gpa === "-" ? "-" : toBengaliDigits(evalRes.gpa),
    status: evalRes.status,
    remark: evalRes.remark,
  };
}
