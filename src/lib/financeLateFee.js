/**
 * Shared finance formatting, soft terminology sanitization, and automated
 * Late Fee (`বিলম্ব ফি`) calculation rules used across Income Entry,
 * Income Voucher, and Due Voucher (`বকেয়া ভাউচার`).
 */

export const LATE_FEE_LABEL = "বিলম্ব ফি";

export function sanitizeFeeHeadLabel(label = "") {
  const clean = String(label || "").trim();
  if (!clean) return clean;
  return clean.replace(/জরিমানা/g, LATE_FEE_LABEL);
}

export function formatBanglaNumber(num) {
  if (num === null || num === undefined) return "";
  const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(num).replace(/[0-9]/g, (d) => bnDigits[Number(d)] ?? d);
}

export function formatBanglaCurrency(amount) {
  const numeric = Number(amount) || 0;
  return formatBanglaNumber(numeric.toLocaleString("en-IN"));
}

const BN_MONTHS = {
  "01": "জানুয়ারি",
  "02": "ফেব্রুয়ারি",
  "03": "মার্চ",
  "04": "এপ্রিল",
  "05": "মে",
  "06": "জুন",
  "07": "জুলাই",
  "08": "আগস্ট",
  "09": "সেপ্টেম্বর",
  "10": "অক্টোবর",
  "11": "নভেম্বর",
  "12": "ডিসেম্বর",
};

export function formatMonthBn(ym = "") {
  const match = String(ym).match(/^(\d{4})-(\d{2})$/);
  if (!match) return String(ym || "");
  const [, yr, mo] = match;
  return `${BN_MONTHS[mo] || mo} ${formatBanglaNumber(yr)}`;
}

export function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Exact Institutional Late Fee (`বিলম্ব ফি`) Rule:
 * - 0 months due => 0 BDT
 * - 1 month due:
 *     - Paid on or before the 15th => 0 BDT
 *     - Paid after the 15th (16th+) => 150 BDT
 * - 2 or more months due => 200 BDT
 */
export function calculateLateFee(dueMonthsCount, referenceDateStr) {
  const months = Math.max(0, parseInt(dueMonthsCount, 10) || 0);
  if (months <= 0) return 0;
  if (months >= 2) return 200;

  const cleanDate =
    typeof referenceDateStr === "string" && /^\d{4}-\d{2}-\d{2}/.test(referenceDateStr)
      ? referenceDateStr
      : getTodayIsoDate();
  const day = parseInt(cleanDate.slice(8, 10), 10) || 1;
  return day <= 15 ? 0 : 150;
}

export function getLateFeeRuleHint(dueMonthsCount, referenceDateStr) {
  const months = Math.max(0, parseInt(dueMonthsCount, 10) || 0);
  if (months <= 0) {
    return "কোনো মাসিক বকেয়া নেই — বিলম্ব ফি ০ টাকা";
  }
  if (months >= 2) {
    return `${formatBanglaNumber(months)} মাসের বকেয়া — স্বয়ংক্রিয় বিলম্ব ফি ২০০ টাকা`;
  }
  const cleanDate =
    typeof referenceDateStr === "string" && /^\d{4}-\d{2}-\d{2}/.test(referenceDateStr)
      ? referenceDateStr
      : getTodayIsoDate();
  const day = parseInt(cleanDate.slice(8, 10), 10) || 1;
  if (day <= 15) {
    return `১ মাসের বকেয়া ও ১৫ তারিখের মধ্যে (${formatBanglaNumber(day)} তারিখ) — বিলম্ব ফি ০ টাকা`;
  }
  return `১ মাসের বকেয়া ও ১৫ তারিখের পর (${formatBanglaNumber(day)} তারিখ) — বিলম্ব ফি ১৫০ টাকা`;
}

const BN_NUMBERS_0_99 = [
  "শূন্য", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়",
  "দশ", "এগারো", "বারো", "তেরো", "চৌদ্দ", "পনেরো", "ষোলো", "সতেরো", "আঠারো", "উনিশ",
  "বিশ", "একুশ", "বাইশ", "তেইশ", "চব্বিশ", "পঁচিশ", "ছাব্বিশ", "সাতাশ", "আটাশ", "ঊনত্রিশ",
  "ত্রিশ", "একত্রিশ", "বত্রিশ", "তেত্রিশ", "চৌত্রিশ", "পঁয়ত্রিশ", "ছত্রিশ", "সাঁইত্রিশ", "আটত্রিশ", "ঊনচল্লিশ",
  "চল্লিশ", "একচল্লিশ", "বিয়াল্লিশ", "তেতাল্লিশ", "চুয়াল্লিশ", "পঁয়তাল্লিশ", "ছেচল্লিশ", "সাতচল্লিশ", "আটচল্লিশ", "ঊনপঞ্চাশ",
  "পঞ্চাশ", "একান্ন", "বায়ান্ন", "তিপ্পান্ন", "চুয়ান্ন", "পঞ্চান্ন", "ছাপ্পান্ন", "সাতান্ন", "আটান্ন", "ঊনষাট",
  "ষাট", "একষট্টি", "বাষট্টি", "তেষট্টি", "চৌষট্টি", "পঁয়ষট্টি", "ছেষট্টি", "সাতষট্টি", "আটষট্টি", "ঊনসত্তর",
  "সত্তর", "একাত্তর", "বাহাত্তর", "তিয়াত্তর", "চুয়াত্তর", "পঁচাত্তর", "ছিয়াত্তর", "সাতাত্তর", "আটাত্তর", "ঊনআশি",
  "আশি", "একাশি", "বিরাশি", "তিরাশি", "চুরাশি", "পঁচাশি", "ছিয়াশি", "সাতাশি", "আটাশি", "ঊননব্বই",
  "নব্বই", "একানব্বই", "বিরানব্বই", "তিরানব্বই", "চুরানব্বই", "পঁচানব্বই", "ছিয়ানব্বই", "সাতানব্বই", "আটানব্বই", "নিরানব্বই",
];

function integerToBanglaWords(num) {
  let n = Math.floor(Math.abs(Number(num) || 0));
  if (n === 0) return BN_NUMBERS_0_99[0];

  const parts = [];
  if (n >= 10000000) {
    const crore = Math.floor(n / 10000000);
    parts.push(`${integerToBanglaWords(crore)} কোটি`);
    n %= 10000000;
  }
  if (n >= 100000) {
    const lakh = Math.floor(n / 100000);
    parts.push(`${BN_NUMBERS_0_99[lakh]} লক্ষ`);
    n %= 100000;
  }
  if (n >= 1000) {
    const thousand = Math.floor(n / 1000);
    parts.push(`${BN_NUMBERS_0_99[thousand]} হাজার`);
    n %= 1000;
  }
  if (n >= 100) {
    const hundred = Math.floor(n / 100);
    parts.push(`${BN_NUMBERS_0_99[hundred]} শত`);
    n %= 100;
  }
  if (n > 0) {
    parts.push(BN_NUMBERS_0_99[n]);
  }
  return parts.join(" ");
}

export function amountToBanglaWords(amount) {
  const numeric = Number(amount) || 0;
  const whole = Math.floor(Math.abs(numeric));
  const poisha = Math.round((Math.abs(numeric) - whole) * 100);
  const wholeText = integerToBanglaWords(whole);
  if (poisha > 0 && poisha < 100) {
    return `${wholeText} টাকা ${BN_NUMBERS_0_99[poisha]} পয়সা মাত্র`;
  }
  return `${wholeText} টাকা মাত্র`;
}
