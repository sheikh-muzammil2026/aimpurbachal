"use client";

import React from "react";
import Image from "next/image";
import { QRCodeSVG } from "qrcode.react";
import siteConfig from "@/config/siteConfig";
import { PrincipalSignature } from "@/components/shared/print/PrintSignatures";
import { VOUCHER_FONT_FAMILY } from "@/components/dashboard/finance/VoucherSharedParts";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const toBnDigits = (val) =>
  String(val ?? "").replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)] || d);

const ENGLISH_SERIF_STACK =
  '"Cinzel Decorative", "Cinzel", "Georgia", "Times New Roman", serif';
const ENGLISH_BODY_STACK =
  '"Epilogue", "Georgia", "Times New Roman", "Ubuntu Sans", serif';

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
        className="w-7 h-full max-h-[260px]"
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

// Circular double-ring official institutional seal graphic
function OfficialSealGraphic({ institutionShort, institutionEn, establishedEn }) {
  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: "68px", height: "68px" }}
      aria-label="Official Institutional Seal"
    >
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <defs>
          <path
            id="aimCertSealTopArc"
            d="M 20,60 A 40,40 0 1,1 100,60"
          />
          <path
            id="aimCertSealBottomArc"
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
          fontSize="7.4"
          fontWeight="bold"
          letterSpacing="1.1"
        >
          <textPath href="#aimCertSealTopArc" startOffset="50%" textAnchor="middle">
            {String(institutionEn || "OFFICIAL SEAL").toUpperCase().slice(0, 26)}
          </textPath>
        </text>
        <text
          fill="#8A6208"
          fontSize="7.2"
          fontWeight="bold"
          letterSpacing="1"
        >
          <textPath href="#aimCertSealBottomArc" startOffset="50%" textAnchor="middle">
            {`OFFICIAL SEAL • EST. ${establishedEn || "2018"}`}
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
          {institutionShort || "AIM"}
        </text>
        <text
          x="60"
          y="71"
          textAnchor="middle"
          fill="#8A6208"
          fontSize="8.5"
          fontWeight="bold"
          style={{ fontFamily: VOUCHER_FONT_FAMILY }}
        >
          সিলমোহর
        </text>
      </svg>
    </div>
  );
}

export default function BilingualCertificateLayout({
  student,
  classDetails = {},
  certConfig = {},
  refNumber = "",
  issueDate = "",
  grade = "A+",
  score = "GPA 5.00",
  courseEn = "",
  courseBn = "",
  customRemarksBn = "",
  customRemarksEn = "",
  programModeBn = "সনদপত্র",
  programModeEn = "Certificate of Completion",
}) {
  if (!student) return null;

  const principalEntry = (siteConfig.governingBody || []).find(
    (m) => m.id === "principal",
  );
  const principalNameBn = principalEntry?.nameBn || "মোহাম্মদ তারেক হাসান মাদানী";

  const studentNameEn =
    student.studentNameEnglish || student.studentNameBangla || "Student Name";
  const studentNameBn =
    student.studentNameBangla || student.studentNameEnglish || "শিক্ষার্থীর নাম";
  const studentId = student.studentId || "N/A";
  const roll = student.roll || "—";
  const sessionYearRaw = student.sessionYear || siteConfig.academicSession?.currentEn || "2026";
  const sessionYearEn = String(sessionYearRaw).replace(/[০-৯]/g, (d) =>
    String("০১২৩৪৫৬৭৮৯".indexOf(d)),
  );
  const sessionYearBn = toBnDigits(sessionYearRaw);

  const effectiveCourseBn =
    courseBn.trim() ||
    `${classDetails.divisionName || "একাডেমিক"} বিভাগের ${classDetails.className || "সাধারণ"} শ্রেণি`;
  const effectiveCourseEn =
    courseEn.trim() ||
    `${classDetails.className || "Academic"} (${classDetails.divisionName || "General"} Division)`;

  const titleEn = certConfig.titleEn || "Certificate of Completion";
  const subtitleEn =
    certConfig.subtitleEn ||
    `${classDetails.divisionName || "ACADEMIC"} • ${classDetails.className || "PROGRAMME"}`.toUpperCase();
  const titleBn = certConfig.titleBn || "সনদপত্র";
  const subtitleBn =
    certConfig.subtitleBn ||
    `${classDetails.divisionName || "একাডেমিক"} • ${classDetails.className || "স্তর"}`;

  const formatDateEn = (dateStr) => {
    if (!dateStr) return "";
    try {
      return new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  const formatDateBn = (dateStr) => {
    if (!dateStr) return "";
    try {
      return new Intl.DateTimeFormat("bn-BD", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(dateStr));
    } catch {
      return toBnDigits(dateStr);
    }
  };

  const domain = siteConfig.contacts?.domain || "aimhabiganj.com";
  const verifyUrl = `https://${domain}/verify/${encodeURIComponent(
    refNumber || studentId,
  )}`;

  const hasGradeInfo = Boolean(String(grade || "").trim() || String(score || "").trim());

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
        fontFamily: VOUCHER_FONT_FAMILY,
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
            id="aimGuillochePattern"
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
        <rect width="100%" height="100%" fill="url(#aimGuillochePattern)" />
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
            padding: "6.5mm 9mm 5.5mm 9mm",
          }}
        >
          {/* Intricate Traditional Arabesque Corner Flourishes in All 4 Corners */}
          <CornerFlourish
            className="pointer-events-none absolute top-1 left-1 w-[74px] h-[74px] z-20"
          />
          <CornerFlourish
            className="pointer-events-none absolute top-1 right-1 w-[74px] h-[74px] z-20"
            style={{ transform: "scaleX(-1)" }}
          />
          <CornerFlourish
            className="pointer-events-none absolute bottom-1 left-1 w-[74px] h-[74px] z-20"
            style={{ transform: "scaleY(-1)" }}
          />
          <CornerFlourish
            className="pointer-events-none absolute bottom-1 right-1 w-[74px] h-[74px] z-20"
            style={{ transform: "scale(-1, -1)" }}
          />

          {/* Faint Institutional Logo Watermark Centered Behind Body */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0"
          >
            <Image
              src={siteConfig.assets.logo}
              alt=""
              width={320}
              height={228}
              unoptimized
              className="h-[180px] w-auto object-contain"
              style={{ opacity: 0.045 }}
            />
          </div>

          {/* ================================================================
              1. TOP HEADER BLOCK (3-COLUMN SYMMETRIC LAYOUT)
             ================================================================ */}
          <header className="relative z-10 grid grid-cols-12 items-start gap-2 pt-1">
            {/* Top-Left: English Institutional Hierarchy */}
            <div
              className="col-span-4 text-center pt-1 px-2"
              style={{ fontFamily: ENGLISH_SERIF_STACK }}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-900 leading-snug">
                {siteConfig.name.upperEn}
              </p>
              <p
                className="text-[9.5px] font-bold uppercase tracking-wide text-slate-700 mt-0.5 leading-snug"
                style={{ fontFamily: ENGLISH_BODY_STACK }}
              >
                ACADEMIC &amp; ISLAMIC STUDIES ADMINISTRATION
              </p>
              <p
                className="text-[8.5px] font-semibold text-slate-600 mt-0.5 leading-tight"
                style={{ fontFamily: ENGLISH_BODY_STACK }}
              >
                {siteConfig.address.en}
              </p>
              <p
                className="text-[8px] font-semibold text-slate-500 mt-0.5 tracking-wide"
                style={{ fontFamily: ENGLISH_BODY_STACK }}
              >
                {siteConfig.registrationNo.en} • EIIN: {siteConfig.eiin}
              </p>
            </div>

            {/* Top-Center: Institutional Crest + Ornate Cartouche Banner */}
            <div className="col-span-4 flex flex-col items-center text-center -mt-1">
              <div
                className="rounded-xl px-2 py-1 flex items-center justify-center bg-white shadow-xs"
                style={{
                  border: "1.5px solid #B8860B",
                  boxShadow: "0 0 0 2px #FDF9F0, 0 0 0 3px #C59B27",
                }}
              >
                <Image
                  src={siteConfig.assets.logo}
                  alt={`${siteConfig.name.short} Crest`}
                  width={180}
                  height={128}
                  unoptimized
                  priority
                  className="h-12 w-auto object-contain"
                />
              </div>

              <span
                className="mt-1 text-[8px] font-mono font-bold tracking-widest uppercase"
                style={{ color: "#8A6208" }}
              >
                {refNumber || `${siteConfig.name.short}-${sessionYearEn}`}
              </span>

              {/* Ornate Gold-Bordered Cartouche / Ribbon Banner */}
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
                    className="text-[11px] font-bold leading-tight text-slate-900"
                    style={{ fontFamily: VOUCHER_FONT_FAMILY }}
                  >
                    {programModeBn}
                  </p>
                  <p
                    className="text-[8px] font-bold uppercase tracking-[0.12em] mt-0.5 leading-tight"
                    style={{
                      color: "#8A6208",
                      fontFamily: ENGLISH_SERIF_STACK,
                    }}
                  >
                    {programModeEn}
                  </p>
                </div>
              </div>
            </div>

            {/* Top-Right: Bangla Institutional Hierarchy */}
            <div
              className="col-span-4 text-center pt-1 px-2"
              style={{ fontFamily: VOUCHER_FONT_FAMILY }}
            >
              <p className="text-[13.5px] font-bold text-slate-900 leading-snug">
                {siteConfig.name.fullBn}
              </p>
              <p className="text-[10.5px] font-bold text-slate-700 mt-0.5 leading-snug">
                একাডেমিক ও দ্বীনি শিক্ষা প্রশাসন
              </p>
              <p className="text-[9.5px] font-semibold text-slate-600 mt-0.5 leading-tight">
                {siteConfig.address.bn}
              </p>
              <p className="text-[8.5px] font-semibold text-slate-500 mt-0.5">
                {siteConfig.registrationNo.bn} • স্থাপিত: {siteConfig.establishedYear.bn} খ্রি.
              </p>
            </div>
          </header>

          {/* Subtle Gold Horizontal Rule below Header */}
          <div
            className="relative z-10 w-full my-1.5"
            style={{
              height: "1px",
              background:
                "linear-gradient(90deg, transparent 0%, #C59B27 20%, #B8860B 50%, #C59B27 80%, transparent 100%)",
            }}
          />

          {/* ================================================================
              2. BILINGUAL CERTIFICATE BODY (LEFT ENGLISH | CENTER PILLAR | RIGHT BANGLA)
             ================================================================ */}
          <main className="relative z-10 flex-1 grid grid-cols-11 items-center gap-1 min-h-0 py-1">
            {/* LEFT COLUMN: ENGLISH SECTION */}
            <section
              className="col-span-5 text-left pr-2 flex flex-col justify-center h-full"
              style={{ fontFamily: ENGLISH_BODY_STACK }}
            >
              <div className="mb-2.5">
                <h2
                  className="text-[21px] font-bold leading-tight tracking-wide"
                  style={{
                    color: "#B8860B",
                    fontFamily: ENGLISH_SERIF_STACK,
                  }}
                >
                  {titleEn}
                </h2>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.16em] mt-0.5"
                  style={{
                    color: "#9A6B16",
                    fontFamily: ENGLISH_SERIF_STACK,
                  }}
                >
                  {subtitleEn}
                </p>
              </div>

              <div className="space-y-2 text-[12.5px] leading-[1.68] text-slate-800">
                <p>
                  The Academic Administration of{" "}
                  <strong className="font-bold text-slate-900">
                    {siteConfig.name.en}
                  </strong>{" "}
                  bears witness that
                </p>

                <p>
                  The student /{" "}
                  <strong
                    className="font-bold text-[14.5px] tracking-wide"
                    style={{
                      color: "#991B1B",
                      fontFamily: ENGLISH_SERIF_STACK,
                    }}
                  >
                    {studentNameEn}
                  </strong>{" "}
                  <span className="text-[11.5px] font-semibold text-slate-700">
                    (ID: <span className="font-mono font-bold text-slate-900">{studentId}</span>,
                    Roll: <span className="font-mono font-bold text-slate-900">{roll}</span>)
                  </span>
                </p>

                <p>
                  has successfully completed{" "}
                  <strong className="font-bold text-slate-900">
                    {effectiveCourseEn}
                  </strong>{" "}
                  in session{" "}
                  <strong className="font-bold text-slate-900">
                    {sessionYearEn}
                  </strong>
                  {hasGradeInfo ? (
                    <>
                      {" "}
                      and passed with a grade of{" "}
                      <strong className="font-bold text-slate-900">
                        ({grade || "—"})
                      </strong>{" "}
                      and{" "}
                      <strong className="font-bold text-slate-900">
                        ({score || "—"})
                      </strong>
                      .
                    </>
                  ) : (
                    "."
                  )}
                </p>

                <p className="text-[12px] text-slate-700">
                  {customRemarksEn?.trim() ||
                    "The Administration, in addition to awarding this certificate, advises the student to remain steadfast in faith, apply acquired knowledge with integrity, and serve humanity."}
                </p>
              </div>
            </section>

            {/* CENTER VERTICAL ARCHITECTURAL DIVIDER */}
            <div className="col-span-1 flex items-center justify-center h-full">
              <CenterArchitecturalDivider />
            </div>

            {/* RIGHT COLUMN: BANGLA SECTION */}
            <section
              className="col-span-5 text-right pl-2 flex flex-col justify-center h-full"
              style={{ fontFamily: VOUCHER_FONT_FAMILY }}
            >
              <div className="mb-2.5">
                <h2
                  className="text-[23px] font-bold leading-tight"
                  style={{ color: "#B8860B" }}
                >
                  {titleBn}
                </h2>
                <p
                  className="text-[11.5px] font-bold mt-0.5"
                  style={{ color: "#9A6B16" }}
                >
                  {subtitleBn}
                </p>
              </div>

              <div className="space-y-2 text-[14px] leading-[1.72] text-slate-800">
                <p>
                  এতদ্বারা{" "}
                  <strong className="font-bold text-slate-900">
                    {siteConfig.name.bn}
                  </strong>
                  -এর শিক্ষা প্রশাসন প্রত্যয়ন করিতেছে যে,
                </p>

                <p>
                  শিক্ষার্থী /{" "}
                  <strong
                    className="font-bold text-[16px]"
                    style={{ color: "#991B1B" }}
                  >
                    {studentNameBn}
                  </strong>{" "}
                  <span className="text-[12.5px] font-semibold text-slate-700">
                    (আইডি: <span className="font-bold text-slate-900">{toBnDigits(studentId)}</span>,
                    রোল: <span className="font-bold text-slate-900">{toBnDigits(roll)}</span>)
                  </span>
                </p>

                <p>
                  শিক্ষাবর্ষ{" "}
                  <strong className="font-bold text-slate-900">
                    {sessionYearBn}
                  </strong>
                  -এ{" "}
                  <strong className="font-bold text-slate-900">
                    {effectiveCourseBn}
                  </strong>{" "}
                  সফলভাবে সম্পন্ন করিয়াছে
                  {hasGradeInfo ? (
                    <>
                      {" "}
                      এবং{" "}
                      <strong className="font-bold text-slate-900">
                        ({grade || "—"})
                      </strong>{" "}
                      গ্রেড ও{" "}
                      <strong className="font-bold text-slate-900">
                        ({toBnDigits(score || "—")})
                      </strong>{" "}
                      ফলাফলের সহিত উত্তীর্ণ হইয়াছে।
                    </>
                  ) : (
                    "।"
                  )}
                </p>

                <p className="text-[13px] text-slate-700">
                  {customRemarksBn?.trim() ||
                    "প্রশাসন তাহাকে এই সনদপত্র প্রদানের পাশাপাশি আল্লাহভীতি অর্জন, অর্জিত জ্ঞানের ওপর আমল এবং দ্বীন ও সমাজের কল্যাণে নিবেদিত থাকার উপদেশ প্রদান করিতেছে।"}
                </p>
              </div>
            </section>
          </main>

          {/* ================================================================
              3. BOTTOM SIGNATURE, OFFICIAL SEAL & QR VERIFICATION FOOTER
             ================================================================ */}
          <footer className="relative z-10 grid grid-cols-12 items-end gap-2 pt-2">
            {/* Bottom-Left: QR Verification Badge */}
            <div className="col-span-4 flex items-end gap-2.5">
              <div
                className="p-1 bg-white rounded-sm shrink-0"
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
              <div className="min-w-0 pb-0.5">
                <p
                  className="text-[8.5px] font-bold uppercase tracking-wider"
                  style={{ color: "#8A6208", fontFamily: ENGLISH_SERIF_STACK }}
                >
                  Digital Verification
                </p>
                <p
                  className="text-[8px] font-semibold text-slate-600 leading-snug break-all"
                  style={{ fontFamily: ENGLISH_BODY_STACK }}
                >
                  Verify at: {domain}/verify/{refNumber || studentId}
                </p>
                <p className="text-[8.5px] font-semibold text-slate-600 mt-0.5">
                  যাচাই করুন: {domain}
                </p>
              </div>
            </div>

            {/* Bottom-Center: Principal / Director Signature Block */}
            <div className="col-span-4 flex flex-col items-center text-center">
              <PrincipalSignature
                variant="certificate"
                size="md"
                alt="Principal Signature"
                className="mb-0.5 mix-blend-multiply contrast-125"
              />
              {/* Ornate horizontal divider line */}
              <div
                className="w-[88%] mb-1"
                style={{
                  height: "1.5px",
                  background:
                    "linear-gradient(90deg, transparent 0%, #B8860B 15%, #1E293B 50%, #B8860B 85%, transparent 100%)",
                }}
              />
              <p className="text-[11px] font-bold text-slate-900 leading-tight">
                {principalNameBn}
              </p>
              <p className="text-[9.5px] font-bold text-slate-700 leading-tight mt-0.5">
                প্রিন্সিপাল, {siteConfig.name.bn}
              </p>
              <p
                className="text-[8px] font-semibold text-slate-600 leading-tight"
                style={{ fontFamily: ENGLISH_BODY_STACK }}
              >
                Principal, {siteConfig.name.en}
              </p>
            </div>

            {/* Bottom-Right: Official Double-Ring Round Seal & Reg/Date Line */}
            <div className="col-span-4 flex flex-col items-end text-right">
              <div className="mr-4 mb-1">
                <OfficialSealGraphic
                  institutionShort={siteConfig.name.short}
                  institutionEn={siteConfig.name.en}
                  establishedEn={siteConfig.establishedYear.en}
                />
              </div>
              <div
                className="w-full pt-1 text-[8.5px] font-bold text-slate-800"
                style={{ borderTop: "0.75px solid rgba(184, 134, 11, 0.55)" }}
              >
                <span>
                  নিবন্ধন নং:{" "}
                  <strong className="font-mono text-slate-950">
                    {refNumber || "—"}
                  </strong>
                </span>
                <span className="mx-1.5" style={{ color: "#B8860B" }}>
                  |
                </span>
                <span>
                  তারিখ:{" "}
                  <strong className="text-slate-950">
                    {formatDateBn(issueDate)} ({formatDateEn(issueDate)})
                  </strong>
                </span>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
