import { formatSubjectName } from "@/lib/subjectFormatter";
import { toEnglishDigits } from "@/lib/studentUtils";

/**
 * Centralized fallback subject sequence per class.
 * Canonical order matches Result Input (input/ClientPage.jsx) and backend DEFAULT_SYLLABUS.
 * Primary dynamic source is always `/api/syllabus` (MongoDB `syllabus` collection).
 */
export const DEFAULT_CLASS_SUBJECTS = {
  প্লে: ["আরবি-০১", "ইংরেজি", "বাংলা", "গণিত"],
  নার্সারি: ["আরবি-০২", "ইংরেজি", "বাংলা", "গণিত"],
  প্রথম: [
    "কুরআন ও তাজভীদ-০১",
    "আরবি",
    "তাওহীদ ও ফিকহ-১",
    "ইংরেজি",
    "স্পোকেন ইংলিশ",
    "বাংলা",
    "গণিত",
    "সাধারণ জ্ঞান",
  ],
  দ্বিতীয়: [
    "কুরআন ও তাজভীদ-০২",
    "আরবি",
    "তাওহীদ ও ফিকহ-২",
    "ইংরেজি",
    "স্পোকেন ইংলিশ",
    "বাংলা",
    "গণিত",
    "সাধারণ জ্ঞান",
  ],
  তৃতীয়: [
    "কুরআন ও তাজভীদ-০৩",
    "আরবি",
    "আদব ও দোয়া",
    "তাওহীদ ও ফিকহ-৩",
    "ইংরেজি",
    "স্পোকেন ইংলিশ",
    "বাংলা",
    "গণিত",
    "বাংলাদেশ ও বিশ্বপরিচয়",
    "বিজ্ঞান",
    "হাতের লেখা",
  ],
  চতুর্থ: [
    "কুরআন ও তাজভীদ-০৪",
    "এসো আরবি শিখি",
    "এসো তামরিন শিখি",
    "আদাব ও দোয়া",
    "তাওহীদ ও ফিকহ-৪",
    "ইংরেজি",
    "স্পোকেন ইংলিশ",
    "বাংলা",
    "গণিত",
    "বিজ্ঞান",
  ],
  পঞ্চম: [
    "কুরআন ও তাজভীদ-০৫",
    "এসো আরবি শিখি",
    "এসো তামরিন শিখি",
    "সরফ",
    "তাওহীদ ও ফিকহ-৫",
    "ইংরেজি",
    "স্পোকেন ইংলিশ",
    "বাংলা",
    "গণিত",
    "বিজ্ঞান",
  ],
  ষষ্ঠ: [
    "হিফজুল কুরআন ও তাজভীদ-০১",
    "কুরআন অনুবাদ-০১",
    "হাদিস আরবাঈন",
    "আরবি",
    "সরফ",
    "নাহু",
    "তাওহীদ ও ফিকহ-৫",
    "ইংরেজি ১ম ও ২য়",
    "স্পোকেন ইংলিশ",
    "বাংলা ১ম ও ২য়",
    "গণিত",
    "বিজ্ঞান",
  ],
  সপ্তম: [
    "হিফজুল কুরআন ও তাজভীদ-০২",
    "কুরআন অনুবাদ-০২",
    "হাদিস",
    "আরবি",
    "সরফ",
    "নাহু",
    "তাওহীদ",
    "ফিকহ",
    "ইংরেজি ১ম ও ২য়",
    "স্পোকেন ইংলিশ",
    "বাংলা ১ম ও ২য়",
    "গণিত",
    "বিজ্ঞান",
  ],
  অষ্টম: [
    "হিফজুল কুরআন ও তাজভীদ-০৩",
    "কুরআন অনুবাদ-০৩",
    "হাদিস",
    "উসুলুল হাদিস",
    "আরবি",
    "সরফ",
    "নাহু",
    "তাওহীদ",
    "ফিকহ",
    "ইংরেজি ১ম ও ২য়",
    "স্পোকেন ইংলিশ",
    "বাংলা ১ম ও ২য়",
    "গণিত",
    "বিজ্ঞান",
  ],
  নবম: [
    "বাংলা ১ম ও ২য়",
    "ইংরেজি ১ম ও ২য়",
    "গণিত",
    "বিজ্ঞান",
    "বাংলাদেশ ও বিশ্বপরিচয়",
    "ইসলাম ও নৈতিক শিক্ষা",
    "আরবি",
    "ফিকহ",
  ],
  দশম: [
    "বাংলা ১ম ও ২য়",
    "ইংরেজি ১ম ও ২য়",
    "গণিত",
    "বিজ্ঞান",
    "বাংলাদেশ ও বিশ্বপরিচয়",
    "ইসলাম ও নৈতিক শিক্ষা",
    "আরবি",
    "ফিকহ",
  ],
  "কায়দা/আমপারা": [
    "কুরআন",
    "তাজভীদ ও দোয়া",
    "আরবি",
    "ইংরেজি",
    "বাংলা",
    "গণিত",
  ],
  নাজেরা: ["কুরআন", "তাজভীদ ও দোয়া", "আরবি", "ইংরেজি", "বাংলা", "গণিত"],
  সবক: ["কুরআন", "তাজভীদ ও দোয়া"],
  শুনানি: ["কুরআন", "তাজভীদ ও দোয়া"],
};

/**
 * Extracts a clean subject name string from either a string or subject object.
 */
export function extractSubjectName(entry) {
  if (typeof entry === "string") return entry.trim();
  if (entry && typeof entry === "object") {
    return String(
      entry.subject || entry.subjectName || entry.name || "",
    ).trim();
  }
  return "";
}

/**
 * Normalizes a subject name for resilient comparison across minor spacing,
 * dash, or Bengali/English digit variations.
 */
export function normalizeSubjectKey(name) {
  if (!name || typeof name !== "string") return "";
  return toEnglishDigits(name)
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\s\-–—_]+/g, "")
    .toLowerCase()
    .trim();
}

export const CLASS_FOUR_EXCLUDED_BGS_NAMES = [
  "বাংলাদেশ ও বিশ্বপরিচয়",
  "বাংলাদেশ ও বিশ্ব পরিচয়",
  "বাউবি",
];

export function isClassFour(className) {
  if (!className) return false;
  const norm = toEnglishDigits(String(className))
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .toLowerCase();
  return (
    norm === "চতুর্থ" ||
    norm === "৪র্থ" ||
    norm === "4" ||
    norm === "four" ||
    norm === "class 4" ||
    norm === "class four" ||
    norm === "grade 4" ||
    norm === "grade four" ||
    norm === "4th"
  );
}

export function isBgsSubject(subjectOrItem) {
  const raw = extractSubjectName(subjectOrItem);
  if (!raw) return false;
  const trimmed = raw
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return (
    trimmed === "বাউবি" ||
    trimmed === "বাংলাদেশ ও বিশ্বপরিচয়" ||
    trimmed === "বাংলাদেশ ও বিশ্ব পরিচয়" ||
    /^বাংলাদেশ\s*ও\s*বিশ্ব\s*পরিচয়$/u.test(trimmed)
  );
}

export function isExcludedSubjectForClass(subjectOrItem, className) {
  return isClassFour(className) && isBgsSubject(subjectOrItem);
}

/**
 * Resolves the canonical ordered subject list for a given class.
 * Prefers dynamic `/api/syllabus` data (`syllabusMap[className]`) and falls back
 * to `DEFAULT_CLASS_SUBJECTS[className]`.
 *
 * @param {string} className
 * @param {Record<string, Array<string|object>>} [syllabusMap]
 * @returns {string[]}
 */
export function getOrderedSubjectsForClass(className, syllabusMap = null) {
  const key = typeof className === "string" ? className.trim() : "";
  if (!key) return [];

  const dynamicList =
    syllabusMap && Array.isArray(syllabusMap[key]) && syllabusMap[key].length > 0
      ? syllabusMap[key]
      : null;

  const sourceList = dynamicList || DEFAULT_CLASS_SUBJECTS[key] || [];
  return sourceList
    .map(extractSubjectName)
    .filter((subj) => Boolean(subj) && !isExcludedSubjectForClass(subj, key));
}

/**
 * Stably sorts an array of subject names or subject-result objects according to
 * the canonical class subject sequence. Unrecognized/legacy subjects are kept at
 * the end in their original relative order.
 *
 * @template T
 * @param {T[]} items
 * @param {string} className
 * @param {Record<string, Array<string|object>>} [syllabusMap]
 * @param {(item: T) => string} [getSubjectName]
 * @returns {T[]}
 */
export function sortSubjectsByClassOrder(
  items = [],
  className = "",
  syllabusMap = null,
  getSubjectName = (item) => extractSubjectName(item),
) {
  if (!Array.isArray(items)) return [];

  const filteredItems = className
    ? items.filter((item) => !isExcludedSubjectForClass(getSubjectName(item), className))
    : [...items];

  if (filteredItems.length <= 1) {
    return filteredItems;
  }

  const orderedSubjects = getOrderedSubjectsForClass(className, syllabusMap);
  if (orderedSubjects.length === 0) {
    return filteredItems;
  }

  const exactIndexMap = new Map();
  const normalizedIndexMap = new Map();
  const formattedIndexMap = new Map();

  orderedSubjects.forEach((subj, idx) => {
    const trimmed = subj.trim();
    if (!exactIndexMap.has(trimmed)) exactIndexMap.set(trimmed, idx);

    const norm = normalizeSubjectKey(trimmed);
    if (norm && !normalizedIndexMap.has(norm)) {
      normalizedIndexMap.set(norm, idx);
    }

    const formatted = normalizeSubjectKey(formatSubjectName(trimmed));
    if (formatted && !formattedIndexMap.has(formatted)) {
      formattedIndexMap.set(formatted, idx);
    }
  });

  const getRank = (item) => {
    const rawName = String(getSubjectName(item) || "").trim();
    if (!rawName) return Number.MAX_SAFE_INTEGER;

    if (exactIndexMap.has(rawName)) {
      return exactIndexMap.get(rawName);
    }

    const norm = normalizeSubjectKey(rawName);
    if (norm && normalizedIndexMap.has(norm)) {
      return normalizedIndexMap.get(norm);
    }

    const formatted = normalizeSubjectKey(formatSubjectName(rawName));
    if (formatted && formattedIndexMap.has(formatted)) {
      return formattedIndexMap.get(formatted);
    }

    return Number.MAX_SAFE_INTEGER;
  };

  return filteredItems
    .map((item, originalIndex) => ({
      item,
      rank: getRank(item),
      originalIndex,
    }))
    .sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return a.originalIndex - b.originalIndex;
    })
    .map((entry) => entry.item);
}
