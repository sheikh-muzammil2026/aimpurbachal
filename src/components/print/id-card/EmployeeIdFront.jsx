"use client";

import React from "react";
import Image from "next/image";
import BarcodeSVG from "react-barcode";
import { QRCodeSVG } from "qrcode.react";
import siteConfig from "@/config/siteConfig";
import { buildVerifyUrl } from "@/lib/verifyUrl";

/**
 * EmployeeIdFront
 * Shared pure JSX component for the Front side of Teacher & Staff CR80 landscape ID Cards
 * Standard CR80 landscape card: 85.6mm x 53.98mm (3.375in x 2.125in)
 */
export default function EmployeeIdFront({
  person = {},
  userImage = null, // Optional: pass Better Auth user.image directly if fetched separately
  variant = "teacher", // "teacher" | "staff"
  scale = 1,
}) {
  const isStaff = variant === "staff";

  const name = isStaff
    ? person?.nameEnglish || person?.fullName || person?.name || "—"
    : person?.fullName || person?.name || "—";

  const designation = person?.designation || (isStaff ? "Staff" : "শিক্ষক");
  const dob = person?.dateOfBirth || person?.dob || "—";
  const mobile = person?.phone || person?.mobile || "—";
  const bloodGroup = person?.bloodGroup || person?.blood || "—";
  const idNo = isStaff
    ? person?.staffId || person?.idNo || "—"
    : person?.teacherId || person?.idNo || "—";

  // Dynamic image resolution across teachers/staff collection & Better Auth user collection
  const resolvedPhoto =
    person?.profileImage ||
    person?.photo ||
    person?.avatar ||
    person?.image ||
    userImage ||
    person?.user?.image ||
    person?.userId?.image ||
    siteConfig.assets.defaultAvatar;

  const orgCode = siteConfig.idCard?.orgCode || siteConfig.name.initials;
  const barcodeValue =
    idNo && idNo !== "—"
      ? String(idNo).replace(/\s+/g, "")
      : isStaff
        ? `${orgCode}-STAFF`
        : String(person?._id || orgCode).slice(-8);

  const verifyCode =
    idNo && idNo !== "—"
      ? String(idNo).trim()
      : String(person?._id || "").trim();
  const verifyUrl = buildVerifyUrl(
    isStaff ? "staff" : "teacher",
    verifyCode,
  );

  // Variant theme classes
  const theme = isStaff
    ? {
      cardClass: "staff-id-card-front",
      badgeBg: "bg-teal-700",
      labelText: "text-teal-800",
      photoBorder: "border-teal-700",
      footerBg: "bg-teal-800",
      roleText: "STAFF ID",
      accentLine: "bg-teal-600/15 text-teal-900 border-teal-200",
    }
    : {
      cardClass: "teacher-id-card-front",
      badgeBg: "bg-brand-secondary",
      labelText: "text-brand-secondary",
      photoBorder: "border-brand-secondary",
      footerBg: "bg-brand-secondary",
      roleText: "TEACHER ID",
      accentLine: "bg-emerald-50 text-emerald-900 border-emerald-200",
    };

  return (
    <div
      className={`${theme.cardClass} relative bg-white overflow-hidden rounded-xl shadow-md border border-slate-300 print:shadow-none print:border-none print:m-0 select-none box-border flex flex-col justify-between`}
      style={{
        width: "3.375in",
        height: "2.125in",
        minWidth: "3.375in",
        minHeight: "2.125in",
        maxWidth: "3.375in",
        maxHeight: "2.125in",
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: "top left",
        WebkitPrintColorAdjust: "exact",
        printColorAdjust: "exact",
      }}
    >
      {/* ================= 1. TOP HEADER SECTION (UNCHANGED) ================= */}
      <div className="w-full border-b-2 border-primary flex items-center justify-center shrink-0">
        {/* লোগোর সেকশন */}
        <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 bg-white relative">
          <Image
            src={siteConfig.assets.logo}
            alt={`${siteConfig.name.short} Logo`}
            width={36}
            height={36}
            className="w-full h-full object-cover scale-[1.06] rounded-full"
          />
        </div>

        {/* মাদ্রাসার নামের ব্যানার/ছবি */}
        <div className="flex-1 flex items-center h-11 relative overflow-hidden">
          <Image
            src={siteConfig.assets.bannerJpeg || siteConfig.assets.banner}
            alt={`${siteConfig.name.headerEn} Name and Slogan`}
            fill
            sizes="280px"
            className="object-fill"
          />
        </div>
      </div>

      {/* ================= 2. REDESIGNED MAIN BODY ================= */}
      <div className="relative flex-1 w-full px-3 pt-2 pb-1 flex items-center gap-3 overflow-hidden">
        {/* Subtle decorative background watermark shape */}
        <div
          className={`absolute -right-8 -top-8 w-28 h-28 rounded-full opacity-[0.06] pointer-events-none ${theme.badgeBg}`}
        />

        {/* LEFT COLUMN: Dynamic Photo + Role Pill */}
        <div className="shrink-0 flex flex-col items-center gap-1.5 z-10">
          <div
            className={`w-[68px] h-[80px] rounded-lg border-2 ${theme.photoBorder} bg-slate-50 p-[2px] shadow-xs overflow-hidden relative`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolvedPhoto}
              alt={name}
              className="w-full h-full object-cover rounded-[5px] bg-slate-100"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = siteConfig.assets.defaultAvatar;
              }}
            />
          </div>

          <div
            className={`${theme.badgeBg} text-white px-2 py-[2px] rounded-full text-[6.5px] font-black tracking-widest uppercase leading-none shadow-2xs`}
          >
            {theme.roleText}
          </div>
        </div>

        {/* RIGHT COLUMN: Info Grid + Signature */}
        <div className="flex-1 min-w-0 h-full flex flex-col justify-between py-0.5 z-10">
          <div>
            {/* Name & Designation */}
            <h2 className="text-[11px] font-black text-slate-900 leading-tight tracking-tight uppercase truncate">
              {name}
            </h2>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span
                className={`inline-block text-[7.5px] font-bold px-1.5 py-[1px] rounded border truncate max-w-full ${theme.accentLine}`}
              >
                {designation}
              </span>
            </div>

            {/* Details Grid */}
            <div className="mt-2 space-y-[3px] text-[7.5px] leading-tight">
              <div className="flex items-center">
                <span className={`font-bold w-[46px] shrink-0 ${theme.labelText}`}>
                  ID No
                </span>
                <span className="font-bold text-slate-400 mr-1">:</span>
                <span className="font-black text-slate-900 font-mono text-[8px] tracking-tight truncate">
                  {idNo}
                </span>
              </div>

              <div className="flex items-center">
                <span className={`font-bold w-[46px] shrink-0 ${theme.labelText}`}>
                  Mobile
                </span>
                <span className="font-bold text-slate-400 mr-1">:</span>
                <span className="font-bold text-slate-800 font-mono truncate">
                  {mobile}
                </span>
              </div>

              <div className="flex items-center">
                <span className={`font-bold w-[46px] shrink-0 ${theme.labelText}`}>
                  Birth Date
                </span>
                <span className="font-bold text-slate-400 mr-1">:</span>
                <span className="font-semibold text-slate-700 font-mono truncate">
                  {dob}
                </span>
              </div>

              <div className="flex items-center">
                <span className={`font-bold w-[46px] shrink-0 ${theme.labelText}`}>
                  Blood Group
                </span>
                <span className="font-bold text-slate-400 mr-1">:</span>
                <span className="font-black text-rose-600 text-[8px]">
                  {bloodGroup}
                </span>
              </div>
            </div>
          </div>

          {/* Mini Verification QR Code + Authorized Signature */}
          <div className="flex items-end justify-between pr-0.5 mt-0.5">
            <div
              className="p-[2px] bg-white rounded-[3px] border border-slate-300 shadow-2xs shrink-0"
              title={`Scan to verify ${isStaff ? "Staff" : "Teacher"} ID`}
            >
              <QRCodeSVG
                value={verifyUrl}
                size={26}
                level="L"
                fgColor="#000000"
                bgColor="#ffffff"
              />
            </div>

            <div className="flex flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={siteConfig.assets.principalSignature}
                alt="Authorized Signature"
                className="h-[16px] max-w-[60px] object-contain mix-blend-multiply contrast-[300%]"
              />
              <div className="w-[62px] border-t border-slate-400 mt-[1px]" />
              <span className="text-[5.5px] font-bold text-slate-600 tracking-tight leading-none mt-[1px]">
                Authorized Signature
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= 3. REDESIGNED BOTTOM FOOTER STRIP ================= */}
      <div
        className={`w-full h-[24px] ${theme.footerBg} px-2.5 flex items-center justify-between shrink-0`}
      >
        <div className="h-[18px] bg-white px-1.5 py-[1px] rounded-[2px] flex items-center justify-center overflow-hidden shadow-2xs">
          <BarcodeSVG
            value={barcodeValue}
            format="CODE128"
            width={0.9}
            height={14}
            displayValue={false}
            margin={0}
            background="transparent"
          />
        </div>

        <p className="text-[5.5px] font-medium text-white/90 tracking-wider whitespace-nowrap">
          Design &amp; Developed By {siteConfig.developer.name}
        </p>
      </div>
    </div>
  );
}