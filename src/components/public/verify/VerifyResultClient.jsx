"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Search,
  Home,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  FileText,
  UserCheck,
  GraduationCap,
  Award,
  Receipt,
  CreditCard,
} from "lucide-react";
import siteConfig from "@/config/siteConfig";
import { serverRequest } from "@/lib/serverActionClient";

const TYPE_META = {
  student: { label: "Student ID Card", icon: GraduationCap, isIdCard: true },
  teacher: { label: "Teacher ID Card", icon: UserCheck, isIdCard: true },
  staff: { label: "Staff ID Card", icon: CreditCard, isIdCard: true },
  certificate: { label: "Official Certificate", icon: Award, isIdCard: false },
  "admit-card": { label: "Exam Admit Card", icon: FileText, isIdCard: false },
  voucher: { label: "Financial Voucher / Receipt", icon: Receipt, isIdCard: false },
};

function formatDateDisplay(val) {
  if (!val) return "";
  try {
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Dhaka",
    }).format(d);
  } catch {
    return String(val);
  }
}

function formatTimestampDisplay(val) {
  if (!val) return "";
  try {
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Dhaka",
    }).format(d);
  } catch {
    return String(val);
  }
}

function InfoRow({ label, value, mono = false, highlight = false }) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-4 py-2.5 border-b border-slate-100 last:border-b-0">
      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 shrink-0">
        {label}
      </span>
      <span
        className={`text-sm sm:text-right break-words ${
          mono ? "font-mono font-bold" : "font-semibold"
        } ${highlight ? "text-rose-600 font-bold" : "text-slate-900"}`}
      >
        {value}
      </span>
    </div>
  );
}

export default function VerifyResultClient({ type, code }) {
  const [loading, setLoading] = useState(true);
  const [record, setRecord] = useState(null);
  const [verifiedAt, setVerifiedAt] = useState("");
  const [errorState, setErrorState] = useState(null); // { status, message }

  const normalizedType = String(type || "").trim().toLowerCase();
  let decodedCode = String(code || "");
  try {
    decodedCode = decodeURIComponent(decodedCode);
  } catch (_) {}

  useEffect(() => {
    let active = true;

    async function verifyDocument() {
      setLoading(true);
      setErrorState(null);
      setRecord(null);

      try {
        const res = await serverRequest(
          `/api/public/verify/${encodeURIComponent(normalizedType)}/${encodeURIComponent(decodedCode)}`,
          { method: "GET" },
        );
        const json = await res.json();

        if (!active) return;

        if (res.ok && json?.success && json?.data) {
          setRecord(json.data);
          setVerifiedAt(json.verifiedAt || new Date().toISOString());
        } else {
          setErrorState({
            status: res.status || 404,
            message: json?.message || "Record not found",
          });
        }
      } catch (err) {
        if (!active) return;
        console.error("Verification request error:", err);
        setErrorState({
          status: 503,
          message: "Unable to connect to the verification server. Please try again.",
        });
      } finally {
        if (active) setLoading(false);
      }
    }

    verifyDocument();
    return () => {
      active = false;
    };
  }, [normalizedType, decodedCode]);

  const effectiveType = record?.type || normalizedType;
  const meta = TYPE_META[effectiveType] || {
    label: "Official Document",
    icon: ShieldCheck,
    isIdCard: false,
  };
  const TypeIcon = meta.icon;

  const isValid = Boolean(record && record.isValid !== false);
  const isInactiveOrRevoked = Boolean(record && record.isValid === false);
  const isNotFound = !loading && !record;

  const primaryName =
    record?.studentNameEnglish ||
    record?.fullName ||
    record?.nameEnglish ||
    record?.studentName ||
    record?.studentNameBangla ||
    "";

  const secondaryName =
    record?.studentNameBangla && record?.studentNameBangla !== primaryName
      ? record.studentNameBangla
      : record?.nameEnglish && record?.nameEnglish !== primaryName
        ? record.nameEnglish
        : "";

  const showPhoto = Boolean(
    record &&
      ["student", "teacher", "staff", "admit-card"].includes(effectiveType),
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 via-slate-50 to-white py-6 sm:py-10 px-4">
      <div className="max-w-lg mx-auto space-y-5">
        {/* Institutional Header Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="bg-primary text-white px-5 py-5 text-center relative">
            <div className="flex flex-col items-center gap-2.5">
              <div className="inline-flex items-center justify-center bg-white rounded-xl px-2.5 py-1.5 shadow-md ring-1 ring-white/50">
                <Image
                  src={siteConfig.assets.logo}
                  alt={`${siteConfig.name.short} Logo`}
                  width={180}
                  height={128}
                  className="h-12 w-auto object-contain"
                  priority
                />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-100">
                  Official Digital Verification
                </p>
                <h1 className="text-lg sm:text-xl font-black tracking-tight leading-snug mt-0.5">
                  {siteConfig.name.en}
                </h1>
                <p className="text-xs text-blue-100/90 mt-0.5">
                  {siteConfig.address.en}
                </p>
              </div>
            </div>
          </div>

          {/* Body Content */}
          <div className="p-5 sm:p-6">
            {/* 1. LOADING STATE */}
            {loading && (
              <div className="py-10 flex flex-col items-center text-center space-y-4">
                <div className="w-12 h-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
                <div className="space-y-1.5">
                  <p className="text-sm font-bold text-slate-800">
                    Verifying Official Record...
                  </p>
                  <p className="text-xs text-slate-500 font-mono">
                    {meta.label} • {decodedCode}
                  </p>
                </div>
                <div className="w-full space-y-2.5 pt-3">
                  <div className="h-4 bg-slate-100 rounded-lg animate-pulse w-3/4 mx-auto" />
                  <div className="h-10 bg-slate-100 rounded-xl animate-pulse w-full" />
                  <div className="h-10 bg-slate-100 rounded-xl animate-pulse w-full" />
                  <div className="h-10 bg-slate-100 rounded-xl animate-pulse w-5/6" />
                </div>
              </div>
            )}

            {/* 2 & 3. VERIFIED (VALID) OR INACTIVE / REVOKED STATE */}
            {!loading && record && (
              <div className="space-y-5">
                {/* Status Banner */}
                {isValid ? (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="inline-flex items-center gap-1.5 text-emerald-800 font-black text-base leading-tight">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          {meta.isIdCard
                            ? "Verified & Active"
                            : "Authentic Document"}
                        </span>
                      </div>
                      <p className="text-xs text-emerald-700 mt-0.5">
                        This {meta.label.toLowerCase()} is officially registered
                        and valid in our institutional database.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <ShieldAlert className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="inline-flex items-center gap-1.5 text-amber-900 font-black text-base leading-tight">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          {record.status === "Revoked"
                            ? "Revoked / Invalidated"
                            : "Inactive / Suspended"}
                        </span>
                      </div>
                      <p className="text-xs text-amber-800 mt-0.5">
                        This record exists in our archive, but its current
                        status is <strong>{record.status}</strong>. Please
                        contact the administration office for clarification.
                      </p>
                    </div>
                  </div>
                )}

                {/* Identity Hero (Photo + Name + Type Badge) */}
                {(showPhoto || primaryName) && (
                  <div className="flex flex-col items-center text-center pt-1 pb-2">
                    {showPhoto && (
                      <div
                        className={`w-24 h-24 rounded-2xl overflow-hidden border-2 p-1 bg-white shadow-sm mb-3 ${
                          isValid ? "border-emerald-500" : "border-amber-500"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={record.photo || siteConfig.assets.defaultAvatar}
                          alt={primaryName || meta.label}
                          className="w-full h-full object-cover rounded-xl bg-slate-100"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = siteConfig.assets.defaultAvatar;
                          }}
                        />
                      </div>
                    )}

                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold uppercase tracking-wider mb-1.5">
                      <TypeIcon className="w-3.5 h-3.5 text-primary" />
                      {record.voucherType || record.certificateType || meta.label}
                    </span>

                    {primaryName && (
                      <h2 className="text-xl font-black text-slate-900 leading-tight">
                        {primaryName}
                      </h2>
                    )}
                    {secondaryName && (
                      <p className="text-sm font-semibold text-slate-600 mt-0.5">
                        {secondaryName}
                      </p>
                    )}
                    {record.certificateTypeAr && (
                      <p
                        dir="rtl"
                        lang="ar"
                        className="text-sm font-bold text-amber-800 mt-1"
                        style={{
                          fontFamily:
                            '"Amiri", "Noto Naskh Arabic", "Cairo", "Noto Sans Arabic", serif',
                        }}
                      >
                        {record.certificateTypeAr}
                      </p>
                    )}
                  </div>
                )}

                {/* Safe Verified Details Card */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-1">
                  <InfoRow
                    label="Status"
                    value={record.status}
                    highlight={isInactiveOrRevoked}
                  />

                  {/* Student ID Fields */}
                  {effectiveType === "student" && (
                    <>
                      <InfoRow label="Student ID" value={record.studentId} mono />
                      <InfoRow label="Roll No" value={record.roll} mono />
                      <InfoRow label="Class" value={record.className} />
                      <InfoRow label="Division" value={record.divisionName} />
                      <InfoRow label="Academic Session" value={record.sessionYear} mono />
                      <InfoRow label="Blood Group" value={record.bloodGroup} highlight />
                    </>
                  )}

                  {/* Teacher / Staff ID Fields */}
                  {(effectiveType === "teacher" || effectiveType === "staff") && (
                    <>
                      <InfoRow
                        label={effectiveType === "teacher" ? "Teacher ID" : "Staff ID"}
                        value={record.idNo}
                        mono
                      />
                      <InfoRow label="Designation" value={record.designation} />
                      <InfoRow label="Blood Group" value={record.bloodGroup} highlight />
                    </>
                  )}

                  {/* Certificate Fields */}
                  {effectiveType === "certificate" && (
                    <>
                      <InfoRow label="Certificate Code" value={record.certificateCode} mono />
                      <InfoRow label="Certificate Type" value={record.certificateType} />
                      <InfoRow label="Reference No" value={record.refNumber} mono />
                      <InfoRow label="Student ID" value={record.studentId} mono />
                      <InfoRow
                        label="Course / Class"
                        value={record.course || record.className}
                      />
                      <InfoRow label="Session" value={record.sessionYear} mono />
                      <InfoRow label="Grade" value={record.grade} />
                      <InfoRow label="Score / GPA" value={record.score} />
                      <InfoRow
                        label="Issue Date"
                        value={formatDateDisplay(record.issueDate)}
                      />
                    </>
                  )}

                  {/* Admit Card Fields */}
                  {effectiveType === "admit-card" && (
                    <>
                      <InfoRow label="Student ID" value={record.studentId} mono />
                      <InfoRow label="Roll No" value={record.roll} mono />
                      <InfoRow label="Class" value={record.className} />
                      <InfoRow label="Division" value={record.divisionName} />
                      <InfoRow label="Session" value={record.sessionYear} mono />
                      <InfoRow label="Examination" value={record.examName} />
                      <InfoRow label="Exam Room" value={record.roomNo} />
                      <InfoRow label="Seat No" value={record.seatNo} mono />
                    </>
                  )}

                  {/* Voucher / Receipt Fields (No Private Payer Info) */}
                  {effectiveType === "voucher" && (
                    <>
                      <InfoRow label="Document Type" value={record.voucherType} />
                      <InfoRow label="Voucher / Receipt No" value={record.voucherNo} mono />
                      <InfoRow
                        label="Amount"
                        value={
                          record.amount !== undefined && record.amount !== null
                            ? `BDT ${Number(record.amount).toLocaleString("en-US")}`
                            : ""
                        }
                        mono
                      />
                      <InfoRow label="Date" value={formatDateDisplay(record.date)} />
                      <InfoRow label="Category" value={record.category} />
                      <InfoRow label="Payment Method" value={record.paymentMethod} />
                    </>
                  )}
                </div>

                {/* Official Verification Footer */}
                <div className="pt-2 border-t border-slate-100 text-center space-y-1">
                  <p className="text-xs font-semibold text-slate-700">
                    Official digital verification issued by{" "}
                    <span className="font-bold text-primary">
                      {siteConfig.name.en}
                    </span>
                  </p>
                  {verifiedAt && (
                    <p className="inline-flex items-center justify-center gap-1 text-[11px] text-slate-500">
                      <Clock className="w-3 h-3" />
                      <span>Verified on {formatTimestampDisplay(verifiedAt)} (BST)</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* 4. INVALID / FAKE / NOT FOUND STATE */}
            {isNotFound && (
              <div className="space-y-5 py-2">
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-rose-600 text-white flex items-center justify-center mx-auto shadow-sm">
                    <ShieldX className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <div className="inline-flex items-center justify-center gap-1.5 text-rose-800 font-black text-lg">
                      <XCircle className="w-5 h-5 shrink-0" />
                      <span>Record Not Found / Invalid Document</span>
                    </div>
                    <p className="text-xs sm:text-sm text-rose-700 max-w-sm mx-auto leading-relaxed">
                      We could not verify this document in the official{" "}
                      {siteConfig.name.en} database. Please double-check the
                      ID/Reference number or contact the administration office
                      to confirm authenticity.
                    </p>
                  </div>
                  <div className="inline-block px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-xs font-mono text-slate-700">
                    Type: <strong>{normalizedType || ""}</strong> • Code:{" "}
                    <strong>{decodedCode || ""}</strong>
                  </div>
                  {errorState?.status === 503 && (
                    <p className="text-xs text-rose-600 font-medium">
                      {errorState.message}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Navigation Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <Link
            href="/verify"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
          >
            <Search className="w-4 h-4" />
            <span>Verify Another Document</span>
          </Link>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs sm:text-sm font-bold shadow-xs transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Return to Website</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
