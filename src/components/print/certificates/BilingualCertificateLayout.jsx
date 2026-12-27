"use client";

import React from "react";
import Image from "next/image";
import { QRCodeSVG } from "qrcode.react";
import siteConfig from "@/config/siteConfig";
import {
  toArabicDigits as toArDigits,
  toEnglishDigits as toEnDigits,
} from "@/lib/studentUtils";
import { buildVerifyUrl } from "@/lib/verifyUrl";

const ENGLISH_SERIF_STACK =
  '"Cinzel Decorative", "Cinzel", "Georgia", "Times New Roman", serif';
const ENGLISH_BODY_STACK =
  '"Epilogue", "Georgia", "Times New Roman", "Ubuntu Sans", serif';
const ARABIC_SERIF_STACK =
  '"Amiri", "Noto Naskh Arabic", "Cairo", "Noto Sans Arabic", "Traditional Arabic", "Tahoma", serif';
const ARABIC_BODY_STACK =
  '"Noto Naskh Arabic", "Amiri", "Cairo", "Noto Sans Arabic", "Traditional Arabic", "Tahoma", serif';

/**
 * Strips all parentheses `(` and `)` from certificate text and normalizes spaces.
 */
function stripParens(val) {
  return String(val ?? "")
    .replace(/[()]/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Ensures the institution short code is appended after the institution name
 * WITH parentheses, e.g., "Institution Name (CODE)".
 */
function appendInstitutionShort(baseName, shortCode) {
  const cleanName = stripParens(baseName);
  const cleanShort = stripParens(shortCode || siteConfig.name?.initials || "");
  if (!cleanName) return cleanShort ? `(${cleanShort})` : "";
  if (!cleanShort) return cleanName;
  const escaped = cleanShort.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (new RegExp(`\\b${escaped}\\b`, "i").test(cleanName)) {
    return cleanName;
  }
  return `${cleanName} (${cleanShort})`;
}

/**
 * Picks "an" vs "a" naturally for English grade letters and words
 * (e.g., "an A+ grade", "an F grade", "a B grade", "a Mumtaz grade").
 */
function getGradeArticle(gradeStr) {
  const clean = stripParens(gradeStr);
  if (!clean) return "a";
  // Single-letter grades pronounced with an initial vowel sound: A, E, F, H, I, L, M, N, O, R, S, X
  if (/^[AEFHILMNORSX](?:[+\-\d]|$)/i.test(clean)) {
    return "an";
  }
  if (/^[aeiou]/i.test(clean)) {
    return "an";
  }
  return "a";
}

/**
 * Parses GPA / Score string dynamically without hardcoding values.
 * Converts decimal `.` to Arabic decimal separator `٫` for Arabic numerals.
 */
function parseGpaScore(rawScore) {
  const clean = stripParens(rawScore);
  if (!clean) return null;

  const withoutPrefix = toEnDigits(clean)
    .replace(/^gpa\s*[:\-]?\s*/i, "")
    .replace(/\s*out\s*of\s*5(?:\.0+)?\s*$/i, "")
    .trim();

  if (!withoutPrefix) return null;

  const isPercent = withoutPrefix.includes("%");
  const arFormatted = toArDigits(withoutPrefix).replace(/\./g, "٫");
  return {
    isPercent,
    en: withoutPrefix,
    ar: arFormatted,
  };
}

// Intricate traditional floral / arabesque corner flourish SVG (mirrored across all 4 corners)
function CornerFlourish({ className = "", style = {} }) {
  return (
    <svg
      viewBox="0 0 110 110"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Outer L-bracket with stepped gold framing */}
      <path
        d="M4 104V14C4 8.5 8.5 4 14 4H104"
        stroke="#B8860B"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M11 94V19C11 14.5 14.5 11 19 11H94"
        stroke="#C59B27"
        strokeWidth="1.2"
      />
      {/* Corner rosette medallion */}
      <circle cx="23" cy="23" r="8.5" stroke="#B8860B" strokeWidth="1.4" fill="#FBF3DE" />
      <circle cx="23" cy="23" r="4" fill="#B8860B" />
      <path
        d="M23 11L25.5 18.5L33 17L27.5 23L33 29L25.5 27.5L23 35L20.5 27.5L13 29L18.5 23L13 17L20.5 18.5L23 11Z"
        stroke="#B8860B"
        strokeWidth="0.9"
        fill="#C59B27"
        fillOpacity="0.22"
      />
      {/* Arabesque vine scrolls extending along top & left */}
      <path
        d="M34 15C46 12 56 22 68 16C76 12 84 13 92 17"
        stroke="#B8860B"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M37 22C47 26 57 18 67 24C74 28 80 26 86 22"
        stroke="#C59B27"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M15 34C12 46 22 56 16 68C12 76 13 84 17 92"
        stroke="#B8860B"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M22 37C26 47 18 57 24 67C28 74 26 80 22 86"
        stroke="#C59B27"
        strokeWidth="1"
        strokeLinecap="round"
      />
      {/* Delicate floral accents */}
      <circle cx="52" cy="18" r="2.2" fill="#B8860B" />
      <circle cx="76" cy="16" r="1.8" fill="#C59B27" />
      <circle cx="18" cy="52" r="2.2" fill="#B8860B" />
      <circle cx="16" cy="76" r="1.8" fill="#C59B27" />
      <path
        d="M32 32C40 32 45 37 45 45C37 45 32 40 32 32Z"
        fill="#C59B27"
        fillOpacity="0.25"
        stroke="#B8860B"
        strokeWidth="1"
      />
    </svg>
  );
}

// Subtle vertical architectural minaret / geometric divider column at 50% midpoint
function CenterArchitecturalDivider() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none flex flex-col items-center justify-between h-full py-1"
    >
      <svg
        viewBox="0 0 36 280"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-7 h-full max-h-[240px]"
      >
        {/* Top minaret dome finial */}
        <path
          d="M18 4C18 4 24 14 24 22C24 26 21 29 18 31C15 29 12 26 12 22C12 14 18 4 18 4Z"
          stroke="#B8860B"
          strokeWidth="1.2"
          fill="#C59B27"
          fillOpacity="0.18"
        />
        <circle cx="18" cy="21" r="2.5" fill="#B8860B" />
        {/* Vertical double hairline shaft */}
        <line x1="16" y1="33" x2="16" y2="247" stroke="#C59B27" strokeWidth="0.9" strokeOpacity="0.65" />
        <line x1="20" y1="33" x2="20" y2="247" stroke="#C59B27" strokeWidth="0.9" strokeOpacity="0.65" />
        {/* Center geometric diamond rosette */}
        <path
          d="M18 118L28 140L18 162L8 140L18 118Z"
          fill="#FDF9F0"
          stroke="#B8860B"
          strokeWidth="1.2"
        />
        <path
          d="M18 126L24 140L18 154L12 140L18 126Z"
          fill="#C59B27"
          fillOpacity="0.22"
          stroke="#B8860B"
          strokeWidth="0.9"
        />
        <circle cx="18" cy="140" r="2.8" fill="#B8860B" />
        {/* Upper & lower small diamond knots */}
        <path d="M18 74L22 80L18 86L14 80L18 74Z" fill="#B8860B" fillOpacity="0.7" />
        <path d="M18 194L22 200L18 206L14 200L18 194Z" fill="#B8860B" fillOpacity="0.7" />
        {/* Bottom finial */}
        <path
          d="M18 276C18 276 24 266 24 258C24 254 21 251 18 249C15 251 12 254 12 258C12 266 18 276 18 276Z"
          stroke="#B8860B"
          strokeWidth="1.2"
          fill="#C59B27"
          fillOpacity="0.18"
        />
        <circle cx="18" cy="259" r="2.5" fill="#B8860B" />
      </svg>
    </div>
  );
}

// Circular double-ring official institutional seal graphic (English & Arabic)
function OfficialSealGraphic({ institutionShort, institutionEn, establishedEn }) {
  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: "66px", height: "66px" }}
      aria-label="Official Institutional Seal"
    >
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <defs>
          <path
            id="certSealTopArc"
            d="M 20,60 A 40,40 0 1,1 100,60"
          />
          <path
            id="certSealBottomArc"
            d="M 100,60 A 40,40 0 1,1 20,60"
          />
        </defs>
        <circle
          cx="60"
          cy="60"
          r="55"
          fill="#FDF9F0"
          fillOpacity="0.85"
          stroke="#B8860B"
          strokeWidth="2.4"
        />
        <circle
          cx="60"
          cy="60"
          r="49"
          fill="none"
          stroke="#B8860B"
          strokeWidth="1"
          strokeDasharray="3 2"
        />
        <circle
          cx="60"
          cy="60"
          r="31"
          fill="#FBF3DE"
          fillOpacity="0.65"
          stroke="#B8860B"
          strokeWidth="1.3"
        />
        <text
          fill="#8A6208"
          fontSize="7.2"
          fontWeight="bold"
          letterSpacing="1"
        >
          <textPath href="#certSealTopArc" startOffset="50%" textAnchor="middle">
            {stripParens(institutionEn || "").toUpperCase().slice(0, 28)}
          </textPath>
        </text>
        <text
          fill="#8A6208"
          fontSize="7.2"
          fontWeight="bold"
          letterSpacing="1"
        >
          <textPath href="#certSealBottomArc" startOffset="50%" textAnchor="middle">
            {`OFFICIAL SEAL • EST. ${stripParens(establishedEn || siteConfig.establishedYear?.en || "")}`}
          </textPath>
        </text>
        <text
          x="60"
          y="57"
          textAnchor="middle"
          fill="#991B1B"
          fontSize="14"
          fontWeight="900"
          style={{ fontFamily: ENGLISH_SERIF_STACK }}
        >
          {stripParens(institutionShort || siteConfig.name?.initials || "")}
        </text>
        <text
          x="60"
          y="71"
          textAnchor="middle"
          fill="#8A6208"
          fontSize="8.5"
          fontWeight="bold"
          style={{ fontFamily: ARABIC_SERIF_STACK }}
        >
          ختم رسمي
        </text>
      </svg>
    </div>
  );
}

export default function BilingualCertificateLayout({
  student,
  classDetails = {},
  certConfig = {},
  certificateCode = "",
  refNumber = "",
  issueDate = "",
  grade = "",
  score = "",
  courseEn = "",
  courseAr = "",
  customRemarksEn = "",
  customRemarksAr = "",
  programModeAr = "شهادة رسمية",
  programModeEn = "Official Certificate",
}) {
  if (!student) return null;

  const shortCode =
    stripParens(siteConfig.name?.initials || siteConfig.name?.short || "");

  const institutionNameEn = appendInstitutionShort(siteConfig.name?.en, shortCode);
  const institutionUpperEn = appendInstitutionShort(
    siteConfig.name?.upperEn || siteConfig.name?.en,
    shortCode,
  ).toUpperCase();
  const institutionNameAr = appendInstitutionShort(siteConfig.name?.ar, shortCode);
  const shortArAddress = stripParens(siteConfig.address?.shortAr || "");
  const institutionHeaderAr = shortArAddress
    ? `${institutionNameAr}، ${shortArAddress}`
    : institutionNameAr;

  const principalConfig =
    siteConfig.prospectus?.principalMessage?.principal ||
    siteConfig.principalMessage?.principal ||
    {};
  const principalNameEn = stripParens(principalConfig?.name?.en || "");
  const principalNameAr = stripParens(principalConfig?.name?.ar || "");
  const principalTitleEn = stripParens(
    principalConfig?.designation?.en || siteConfig.roles?.principalEn || "Principal",
  );
  const principalTitleAr = stripParens(
    principalConfig?.designation?.ar || "مدير المدرسة",
  );

  // Student identity fields (strictly dynamic, blank fallback only)
  const studentNameEn = stripParens(student.studentNameEnglish || "");
  const studentNameAr = stripParens(
    student.studentNameArabic || student.studentNameEnglish || "",
  );
  const studentIdEn = stripParens(toEnDigits(student.studentId || ""));
  const studentIdAr = toArDigits(studentIdEn);

  const sessionYearRaw = student.sessionYear || "";
  const sessionYearEn = stripParens(
    toEnDigits(String(sessionYearRaw).split(/[-–/]/)[0] || ""),
  );
  const sessionYearAr = toArDigits(sessionYearEn);

  // Dynamic class & section (no hardcoding, no duplicate "الصف" / "القسم", no parentheses)
  const rawClassEn = stripParens(courseEn || classDetails.classEn || "");
  const displayClassEn = rawClassEn;
  const displaySectionEn = stripParens(
    classDetails.sectionEn ||
      (classDetails.divisionEn ? `${classDetails.divisionEn} Section` : ""),
  );

  const rawClassAr = stripParens(
    courseAr || classDetails.classOrdinalAr || classDetails.classAr || "",
  )
    .replace(/^بالصف\s+/, "")
    .replace(/^الصف\s+/, "")
    .trim();
  const displayClassAr = rawClassAr;

  const rawSectionAr = stripParens(
    classDetails.sectionAr || classDetails.divisionAr || "",
  )
    .replace(/^في\s+القسم\s+/, "")
    .replace(/^القسم\s+/, "")
    .trim();
  const displaySectionAr = rawSectionAr;

  const titleEn = stripParens(certConfig.titleEn || "");
  const subtitleEnParts = [displaySectionEn, displayClassEn].filter(Boolean);
  const subtitleEn = stripParens(
    certConfig.subtitleEn || subtitleEnParts.join(" • "),
  ).toUpperCase();
  const titleAr = stripParens(certConfig.titleAr || "");
  const subtitleArParts = [
    displaySectionAr ? `القسم ${displaySectionAr}` : "",
    displayClassAr ? `الصف ${displayClassAr}` : "",
  ].filter(Boolean);
  const subtitleAr = stripParens(
    certConfig.subtitleAr || subtitleArParts.join(" • "),
  );

  const establishedYearEn = stripParens(
    toEnDigits(siteConfig.establishedYear?.en || ""),
  );
  const establishedYearAr = toArDigits(establishedYearEn);

  const formattedRefNo = stripParens(refNumber || "");

  const cleanCertificateCode = stripParens(certificateCode);

  const formatDateEn = (dateStr) => {
    if (!dateStr) return "";
    try {
      return stripParens(
        new Intl.DateTimeFormat("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          timeZone: siteConfig.campus.timezone,
        }).format(new Date(dateStr)),
      );
    } catch {
      return stripParens(toEnDigits(dateStr));
    }
  };

  const formatDateAr = (dateStr) => {
    if (!dateStr) return "";
    try {
      return stripParens(
        new Intl.DateTimeFormat("ar-EG", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: siteConfig.campus.timezone,
        }).format(new Date(dateStr)),
      );
    } catch {
      return stripParens(toArDigits(dateStr));
    }
  };

  const verifyCode = cleanCertificateCode || formattedRefNo || studentIdEn;
  const verifyUrl = buildVerifyUrl("certificate", verifyCode);

  const cleanGrade = stripParens(grade);
  const parsedScore = parseGpaScore(score);
  const hasGrade = Boolean(cleanGrade);
  const hasScore = Boolean(parsedScore);
  const gradeArticle = getGradeArticle(cleanGrade);

  const cleanRemarksEn = stripParens(customRemarksEn || "");
  const cleanRemarksAr = stripParens(customRemarksAr || "");

  return (
    <div
      className="bilingual-certificate-a4-landscape relative mx-auto box-border overflow-hidden select-text"
      style={{
        width: "297mm",
        maxWidth: "297mm",
        height: "210mm",
        maxHeight: "210mm",
        backgroundColor: "#FDF9F0",
        color: "#1E293B",
        padding: "7mm",
        fontFamily: ENGLISH_BODY_STACK,
      }}
    >
      {/* Subtle Guilloche / Radial Geometric Wave Parchment Background Pattern (0.06 opacity) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full z-0"
        style={{ opacity: 0.06 }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="certGuillochePattern"
            width="64"
            height="64"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="32" cy="32" r="28" fill="none" stroke="#B8860B" strokeWidth="0.9" />
            <circle cx="32" cy="32" r="18" fill="none" stroke="#C59B27" strokeWidth="0.7" />
            <circle cx="0" cy="0" r="28" fill="none" stroke="#B8860B" strokeWidth="0.8" />
            <circle cx="64" cy="0" r="28" fill="none" stroke="#B8860B" strokeWidth="0.8" />
            <circle cx="0" cy="64" r="28" fill="none" stroke="#B8860B" strokeWidth="0.8" />
            <circle cx="64" cy="64" r="28" fill="none" stroke="#B8860B" strokeWidth="0.8" />
            <path
              d="M0 32 Q16 16 32 32 T64 32 M32 0 Q48 16 32 32 T32 64"
              fill="none"
              stroke="#B8860B"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#certGuillochePattern)" />
      </svg>

      {/* Outer Ornamental Gold Frame */}
      <div
        className="relative z-10 w-full h-full box-border flex flex-col"
        style={{
          border: "3px solid #B8860B",
          padding: "3.5px",
          backgroundColor: "rgba(253, 249, 240, 0.82)",
        }}
      >
        {/* Crisp Thin Inner Gold Rule */}
        <div
          className="relative flex-1 w-full h-full box-border flex flex-col justify-between overflow-hidden"
          style={{
            border: "1.5px solid #B8860B",
            padding: "5.5mm 9mm 5mm 9mm",
          }}
        >
          {/* Intricate Traditional Arabesque Corner Flourishes in All 4 Corners */}
          <CornerFlourish
            className="pointer-events-none absolute top-1 left-1 w-[70px] h-[70px] z-20"
          />
          <CornerFlourish
            className="pointer-events-none absolute top-1 right-1 w-[70px] h-[70px] z-20"
            style={{ transform: "scaleX(-1)" }}
          />
          <CornerFlourish
            className="pointer-events-none absolute bottom-1 left-1 w-[70px] h-[70px] z-20"
            style={{ transform: "scaleY(-1)" }}
          />
          <CornerFlourish
            className="pointer-events-none absolute bottom-1 right-1 w-[70px] h-[70px] z-20"
            style={{ transform: "scale(-1, -1)" }}
          />

          {/* Centered Institutional Logo Background Watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 z-0 flex items-center justify-center"
          >
            <Image
              src={siteConfig.assets.logo}
              alt=""
              aria-hidden="true"
              width={320}
              height={228}
              unoptimized
              className="h-[190px] w-auto object-contain opacity-[0.06] mix-blend-multiply"
            />
          </div>

          {/* ================================================================
              1. TOP INSTITUTIONAL HEADER + FULL-WIDTH OFFICIAL CERTIFICATE BAND
             ================================================================ */}
          <header className="relative z-10 w-full space-y-1.5">
            {/* Institutional Identity Row */}
            <div className="grid grid-cols-12 items-center gap-2">
              {/* Top-Left: English Institutional Hierarchy */}
              <div
                dir="ltr"
                lang="en"
                className="col-span-5 text-center px-2"
                style={{ fontFamily: ENGLISH_SERIF_STACK }}
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-900 leading-snug">
                  {institutionUpperEn}
                </p>
                <p
                  className="text-[9px] font-bold uppercase tracking-wide text-slate-700 mt-0.5 leading-snug"
                  style={{ fontFamily: ENGLISH_BODY_STACK }}
                >
                  ACADEMIC &amp; ISLAMIC STUDIES ADMINISTRATION
                </p>
                <p
                  className="text-[8.2px] font-semibold text-slate-600 mt-0.5 leading-tight"
                  style={{ fontFamily: ENGLISH_BODY_STACK }}
                >
                  {stripParens(siteConfig.address.en)}
                </p>
                <p className="text-[8px] font-semibold text-slate-500 mt-0.5 tracking-wide">
                  Founded -{establishedYearEn}
                </p>
              </div>

              {/* Top-Center: Institutional Crest */}
              <div className="col-span-2 flex flex-col items-center justify-center">
                <div
                  className="bg-white rounded-xl px-2 py-1 flex items-center justify-center shadow-xs"
                  style={{
                    border: "1.5px solid #B8860B",
                    boxShadow: "0 0 0 2px #FDF9F0, 0 0 0 3px #C59B27",
                  }}
                >
                  <Image
                    src={siteConfig.assets.logo}
                    alt={`${shortCode} Crest`}
                    width={180}
                    height={128}
                    unoptimized
                    priority
                    className="h-12 w-auto object-contain"
                  />
                </div>
              </div>

              {/* Top-Right: Arabic Institutional Hierarchy (RTL) */}
              <div
                dir="rtl"
                lang="ar"
                className="col-span-5 text-center px-2"
                style={{ fontFamily: ARABIC_SERIF_STACK }}
              >
                <p className="text-[13.5px] font-bold text-slate-900 leading-snug">
                  {institutionHeaderAr}
                </p>
                <p
                  className="text-[10px] font-bold text-slate-700 mt-0.5 leading-snug"
                  style={{ fontFamily: ARABIC_BODY_STACK }}
                >
                  إدارة الشؤون الأكاديمية والدراسات الإسلامية
                </p>
                <p
                  className="text-[9px] font-semibold text-slate-600 mt-0.5 leading-tight"
                  style={{ fontFamily: ARABIC_BODY_STACK }}
                >
                  {stripParens(siteConfig.address.ar)}
                </p>
                <p
                  className="text-[8.2px] font-semibold text-slate-500 mt-0.5"
                  style={{ fontFamily: ARABIC_BODY_STACK }}
                >
                  تأسست عام {establishedYearAr}م
                </p>
              </div>
            </div>

            <div className="relative mt-1 flex items-center justify-center w-full">
              <div
                className="px-4 py-1 rounded-sm relative text-center"
                style={{
                  backgroundColor: "#FBF3DE",
                  border: "1.5px solid #B8860B",
                  boxShadow: "inset 0 0 0 1px rgba(197, 155, 39, 0.45)",
                }}
              >
                <p
                  dir="rtl"
                  lang="ar"
                  className="text-[24px] font-bold leading-tight text-slate-900"
                  style={{ fontFamily: ARABIC_SERIF_STACK }}
                >
                  {programModeAr}
                </p>
                <p
                  dir="ltr"
                  lang="en"
                  className="text-[12px] font-bold uppercase tracking-[0.12em] mt-0.5 leading-tight"
                  style={{
                    color: "#8A6208",
                    fontFamily: ENGLISH_SERIF_STACK,
                  }}
                >
                  {programModeEn}
                </p>
              </div>
            </div>

            {/* Subtle Gold Horizontal Rule below Official Certificate Header */}
            <div
              className="w-full"
              style={{
                height: "1.25px",
                background:
                  "linear-gradient(90deg, transparent 0%, #C59B27 15%, #B8860B 50%, #C59B27 85%, transparent 100%)",
              }}
            />

            {/* Generated Certificate Code directly below horizontal rule, aligned LEFT */}
            <div
              dir="ltr"
              className="w-full flex items-center justify-start pt-0.5 min-h-[16px]"
            >
              {cleanCertificateCode ? (
                <span className="text-[10px] font-mono font-bold tracking-[0.12em] text-slate-900">
                  {" "}
                  <strong style={{ color: "#8A6208" }}>
                    {cleanCertificateCode}
                  </strong>
                </span>
              ) : (
                <span className="print:hidden text-[9px] font-mono font-semibold tracking-wide text-amber-700/80">
                  Certificate Code: Pending Save &amp; Issue
                </span>
              )}
            </div>
          </header>

          {/* ================================================================
              2. BILINGUAL CERTIFICATE BODY (LEFT ENGLISH LTR | CENTER PILLAR | RIGHT ARABIC RTL)
             ================================================================ */}
          <main className="relative z-10 flex-1 grid grid-cols-11 items-center gap-1 min-h-0 py-0.5">
            {/* LEFT COLUMN: ENGLISH SECTION (LTR) */}
            <section
              dir="ltr"
              lang="en"
              className="col-span-5 text-left pr-2 flex flex-col justify-center h-full"
              style={{ fontFamily: ENGLISH_BODY_STACK }}
            >
              <div className="mb-2">
                <h2
                  className="text-[19px] font-bold leading-tight tracking-wide"
                  style={{
                    color: "#B8860B",
                    fontFamily: ENGLISH_SERIF_STACK,
                  }}
                >
                  {titleEn}
                </h2>
                <p
                  className="text-[9.5px] font-bold uppercase tracking-[0.14em] mt-0.5"
                  style={{
                    color: "#9A6B16",
                    fontFamily: ENGLISH_SERIF_STACK,
                  }}
                >
                  {subtitleEn || "\u00A0"}
                </p>
              </div>

              <div className="space-y-1.5 text-[12px] leading-[1.64] text-slate-800">
                <span>
                  The Academic Administration of{" "}
                  <strong className="font-bold text-slate-900">
                    {institutionNameEn}
                  </strong>{" "}
                  here by certifies that
                </span>

                <span>
                  {" "} Student /{" "}
                  <strong
                    className="font-bold text-[14px] tracking-wide"
                    style={{
                      color: "#991B1B",
                      fontFamily: ENGLISH_SERIF_STACK,
                    }}
                  >
                    {studentNameEn || "\u00A0"}
                  </strong>{" "}
                  <span className="text-[11px] font-semibold text-slate-700">
                    — ID:{" "}
                    <span className="font-mono font-bold text-slate-900">
                      {studentIdEn || "\u00A0"}
                    </span>
                    ,
                  </span>
                </span>

                <p>
                  has successfully fulfilled all academic requirements for{" "}
                  <strong className="font-bold text-slate-900">
                    {displayClassEn || "\u00A0"}
                  </strong>{" "}
                  in the{" "}
                  <strong className="font-bold text-slate-900">
                    {displaySectionEn || "\u00A0"}
                  </strong>{" "}
                  during the academic year{" "}
                  <strong className="font-bold text-slate-900">
                    {sessionYearEn || "\u00A0"}
                  </strong>
                  {hasGrade && hasScore ? (
                    parsedScore.isPercent ? (
                      <>
                        , earning {gradeArticle}{" "}
                        <strong className="font-bold text-slate-900">
                          {cleanGrade}
                        </strong>{" "}
                        grade with a cumulative score of{" "}
                        <strong className="font-bold text-slate-900">
                          {parsedScore.en}
                        </strong>
                        .
                      </>
                    ) : (
                      <>
                        , earning {gradeArticle}{" "}
                        <strong className="font-bold text-slate-900">
                          {cleanGrade}
                        </strong>{" "}
                        grade with a cumulative Grade Point Average GPA of{" "}
                        <strong className="font-bold text-slate-900">
                          {parsedScore.en}
                        </strong>{" "}
                        out of 5.00.
                      </>
                    )
                  ) : hasGrade ? (
                    <>
                      , earning {gradeArticle}{" "}
                      <strong className="font-bold text-slate-900">
                        {cleanGrade}
                      </strong>{" "}
                      grade.
                    </>
                  ) : hasScore ? (
                    parsedScore.isPercent ? (
                      <>
                        , achieving a cumulative score of{" "}
                        <strong className="font-bold text-slate-900">
                          {parsedScore.en}
                        </strong>
                        .
                      </>
                    ) : (
                      <>
                        , achieving a cumulative Grade Point Average GPA of{" "}
                        <strong className="font-bold text-slate-900">
                          {parsedScore.en}
                        </strong>{" "}
                        out of 5.00.
                      </>
                    )
                  ) : (
                    "."
                  )}
                </p>

                {cleanRemarksEn && (
                  <p className="text-[11.5px] text-slate-700">{cleanRemarksEn}</p>
                )}
              </div>
            </section>

            {/* CENTER VERTICAL ARCHITECTURAL DIVIDER */}
            <div className="col-span-1 flex items-center justify-center h-full">
              <CenterArchitecturalDivider />
            </div>

            {/* RIGHT COLUMN: ARABIC SECTION (RTL) */}
            <section
              dir="rtl"
              lang="ar"
              className="col-span-5 text-right pl-2 flex flex-col justify-center h-full"
              style={{ fontFamily: ARABIC_BODY_STACK }}
            >
              <div className="mb-2">
                <h2
                  className="text-[21px] font-bold leading-tight"
                  style={{
                    color: "#B8860B",
                    fontFamily: ARABIC_SERIF_STACK,
                  }}
                >
                  {titleAr}
                </h2>
                <p
                  className="text-[11px] font-bold mt-0.5"
                  style={{
                    color: "#9A6B16",
                    fontFamily: ARABIC_SERIF_STACK,
                  }}
                >
                  {subtitleAr || "\u00A0"}
                </p>
              </div>

              <div className="space-y-1.5 text-[13.5px] leading-[1.74] text-slate-800">
                <p>
                  تشهد إدارة الشؤون الأكاديمية في{" "}
                  <strong className="font-bold text-slate-900">
                    {institutionNameAr}
                  </strong>{" "}
                  بأن
                </p>

                <p>
                  الطالب /{" "}
                  <strong
                    className="font-bold text-[15.5px]"
                    style={{
                      color: "#991B1B",
                      fontFamily: ARABIC_SERIF_STACK,
                    }}
                  >
                    <bdi>{studentNameAr || "\u00A0"}</bdi>
                  </strong>{" "}
                  <span className="text-[11.5px] font-semibold text-slate-700">
                    — رقم الطالب:{" "}
                    <span className="font-bold text-slate-900">
                      {studentIdAr || "\u00A0"}
                    </span>
                  </span>
                </p>

                <p>
                  قد أتمّ بنجاح متطلبات الدراسة بالصف{" "}
                  <strong className="font-bold text-slate-900">
                    {displayClassAr || "\u00A0"}
                  </strong>{" "}
                  في القسم{" "}
                  <strong className="font-bold text-slate-900">
                    {displaySectionAr || "\u00A0"}
                  </strong>{" "}
                  للعام الدراسي{" "}
                  <strong className="font-bold text-slate-900">
                    {sessionYearAr ? `${sessionYearAr}م` : "\u00A0"}
                  </strong>
                  {hasGrade && hasScore ? (
                    parsedScore.isPercent ? (
                      <>
                        ، محققًا تقدير{" "}
                        <strong className="font-bold text-slate-900">
                          <bdi>{cleanGrade}</bdi>
                        </strong>{" "}
                        بنسبة نجاح قدرها{" "}
                        <strong className="font-bold text-slate-900">
                          <bdi>{parsedScore.ar}</bdi>
                        </strong>
                        .
                      </>
                    ) : (
                      <>
                        ، محققًا تقدير{" "}
                        <strong className="font-bold text-slate-900">
                          <bdi>{cleanGrade}</bdi>
                        </strong>{" "}
                        بمعدل تراكمي قدره{" "}
                        <strong className="font-bold text-slate-900">
                          <bdi>{parsedScore.ar}</bdi>
                        </strong>{" "}
                        من ٥٫٠٠.
                      </>
                    )
                  ) : hasGrade ? (
                    <>
                      ، محققًا تقدير{" "}
                      <strong className="font-bold text-slate-900">
                        <bdi>{cleanGrade}</bdi>
                      </strong>
                      .
                    </>
                  ) : hasScore ? (
                    parsedScore.isPercent ? (
                      <>
                        ، بنسبة نجاح قدرها{" "}
                        <strong className="font-bold text-slate-900">
                          <bdi>{parsedScore.ar}</bdi>
                        </strong>
                        .
                      </>
                    ) : (
                      <>
                        ، بمعدل تراكمي قدره{" "}
                        <strong className="font-bold text-slate-900">
                          <bdi>{parsedScore.ar}</bdi>
                        </strong>{" "}
                        من ٥٫٠٠.
                      </>
                    )
                  ) : (
                    "."
                  )}
                </p>

                {cleanRemarksAr && (
                  <p className="text-[12.5px] text-slate-700">{cleanRemarksAr}</p>
                )}
              </div>
            </section>
          </main>

          {/* ================================================================
              3. BOTTOM FOOTER: QR (LEFT) | OFFICIAL SEAL (CENTER) | SIGNATURE (RIGHT)
             ================================================================ */}
          <footer className="relative z-10 grid grid-cols-12 items-end gap-2 pt-1.5">
            {/* Bottom-Left: Centered Vertical QR Verification Block */}
            <div className="col-span-4 flex flex-col items-center text-center" dir="ltr">
              <div
                className="p-1 bg-white rounded-sm shrink-0 mb-1"
                style={{ border: "1.2px solid #B8860B" }}
              >
                <QRCodeSVG
                  value={verifyUrl}
                  size={54}
                  level="M"
                  fgColor="#1E293B"
                  bgColor="#FFFFFF"
                />
              </div>
              <div
                className="w-[90%] mb-1"
                style={{
                  height: "1.25px",
                  background:
                    "linear-gradient(90deg, transparent 0%, #B8860B 15%, #1E293B 50%, #B8860B 85%, transparent 100%)",
                }}
              />
              <p
                className="text-[8.5px] font-bold uppercase tracking-wider leading-tight"
                style={{ color: "#8A6208", fontFamily: ENGLISH_SERIF_STACK }}
              >
                Digital Verification
              </p>
              <p
                dir="rtl"
                lang="ar"
                className="text-[9px] font-semibold text-slate-600 leading-tight mt-0.5 text-center"
                style={{ fontFamily: ARABIC_BODY_STACK }}
              >
                للتحقق الرقمي
              </p>
            </div>

            {/* Bottom-Center: Official Double-Ring Round Seal & Reg. No / Date (SWAPPED TO CENTER) */}
            <div className="col-span-4 flex flex-col items-center text-center">
              <div className="mb-1">
                <OfficialSealGraphic
                  institutionShort={shortCode}
                  institutionEn={institutionNameEn}
                  establishedEn={establishedYearEn}
                />
              </div>
              <div
                className="w-full pt-1 text-[8px] font-bold text-slate-800 space-y-0.5"
                style={{
                  borderTop: "0.75px solid rgba(184, 134, 11, 0.55)",
                  fontFamily: ENGLISH_BODY_STACK,
                }}
              >
                <div dir="ltr" className="text-center">
                  <span>
                    Reg. No:{" "}
                    <strong className="font-mono text-slate-950">
                      {formattedRefNo || "\u00A0"}
                    </strong>
                  </span>
                  <span className="mx-1.5" style={{ color: "#B8860B" }}>
                    |
                  </span>
                  <span>
                    Date:{" "}
                    <strong className="text-slate-950">
                      {formatDateEn(issueDate) || "\u00A0"}
                    </strong>
                  </span>
                </div>
                <div
                  dir="rtl"
                  lang="ar"
                  className="text-[8.5px] text-slate-700 text-center"
                  style={{ fontFamily: ARABIC_BODY_STACK }}
                >
                  <span>
                    تاريخ الإصدار:{" "}
                    <strong className="text-slate-950">
                      {formatDateAr(issueDate) || "\u00A0"}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom-Right: Principal / Director Signature Block (SWAPPED TO RIGHT) */}
            <div className="col-span-4 flex flex-col items-center text-center">
              <div
                className="relative flex items-center justify-center mb-0.5 shrink-0"
                style={{
                  width: "72px",
                  height: "46px",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={siteConfig.assets.certificateSignature}
                  alt="Principal Signature"
                  className="object-contain mix-blend-multiply select-none pointer-events-none"
                  style={{
                    width: "46px",
                    height: "34px",
                    transform: "rotate(-45deg)",
                    WebkitPrintColorAdjust: "exact",
                    printColorAdjust: "exact",
                  }}
                />
              </div>
              {/* Ornate horizontal divider line */}
              <div
                className="w-[90%] mb-1"
                style={{
                  height: "1.5px",
                  background:
                    "linear-gradient(90deg, transparent 0%, #B8860B 15%, #1E293B 50%, #B8860B 85%, transparent 100%)",
                }}
              />
              <p
                className="text-[10.5px] font-bold text-slate-900 leading-tight"
                style={{ fontFamily: ENGLISH_SERIF_STACK }}
              >
                {principalNameEn}
              </p>
              <p
                dir="rtl"
                lang="ar"
                className="text-[10.5px] font-bold text-slate-800 leading-tight mt-0.5"
                style={{ fontFamily: ARABIC_SERIF_STACK }}
              >
                {principalNameAr} — {principalTitleAr}
              </p>
              <p
                className="text-[8px] font-semibold text-slate-600 leading-tight"
                style={{ fontFamily: ENGLISH_BODY_STACK }}
              >
                {principalTitleEn}, {institutionNameEn}
              </p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}