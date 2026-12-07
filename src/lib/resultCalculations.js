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

const ABSENT_TOKENS = new Set([
  "A",
  "ABS",
  "ABSENT",
  "অনুঃ",
  "অনুপস্থিত",
]);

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
    total: ctContribution + examNum,
    ct: ctContribution,
    exam: examNum,
    isAbsent: false,
  };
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
