"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useReactToPrint } from "react-to-print";
import {
  User,
  GraduationCap,
  Users,
  MapPin,
  Building2,
  HeartPulse,
  Paperclip,
  ArrowLeft,
  RefreshCw,
  Printer,
  ShieldAlert,
  Phone,
  Mail,
  ExternalLink,
  CheckCircle2,
  XCircle,
  BadgeCheck,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import PrintInstitutionalHeader from "@/components/print/PrintInstitutionalHeader";
import PrintSocialFooter from "@/components/print/PrintSocialFooter";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

const PROFILE_PRINT_STYLE = `
  @page {
    size: A4 portrait;
    margin: 8mm !important;
  }
  @media print {
    html, body {
      width: 210mm !important;
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
  }
`;

function InfoItem({ label, value, mono = false, href = null }) {
  const displayVal =
    value !== undefined && value !== null && String(value).trim() !== ""
      ? String(value).trim()
      : "—";
  return (
    <div className="bg-surface-subtle/70 p-3 rounded-xl border border-border-soft/30">
      <span className="block text-[11px] font-semibold text-text-muted">
        {label}
      </span>
      {href && displayVal !== "—" ? (
        <a
          href={href}
          className={`mt-0.5 inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-primary hover:underline break-all ${
            mono ? "font-mono" : ""
          }`}
        >
          {displayVal}
        </a>
      ) : (
        <p
          className={`mt-0.5 text-xs sm:text-sm font-bold text-text-body break-words ${
            mono ? "font-mono" : ""
          }`}
        >
          {displayVal}
        </p>
      )}
    </div>
  );
}

function formatAddressObject(addr) {
  if (!addr) return "—";
  if (typeof addr === "string") return addr.trim() || "—";
  const parts = [
    addr.house ? `বাড়ি: ${addr.house}` : null,
    addr.road ? `রোড: ${addr.road}` : null,
    addr.village ? `গ্রাম/মহল্লা: ${addr.village}` : null,
    addr.postOffice ? `ডাকঘর: ${addr.postOffice}` : null,
    addr.thana ? `থানা/উপজেলা: ${addr.thana}` : null,
    addr.district ? `জেলা: ${addr.district}` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "—";
}

const ATTACHMENT_LABELS = [
  { key: "citizenshipCertificate", label: "নাগরিকত্ব সনদ" },
  { key: "birthCertificate", label: "জন্ম নিবন্ধন সনদ" },
  { key: "guardianNid", label: "অভিভাবকের জাতীয় পরিচয়পত্র (NID)" },
  { key: "academicTranscript", label: "পূর্ববর্তী একাডেমিক ট্রান্সক্রিপ্ট / মার্কশিট" },
  { key: "boardRegCard", label: "বোর্ড রেজিস্ট্রেশন কার্ড" },
  { key: "orphanCertificate", label: "এতিম সনদ (প্রযোজ্য ক্ষেত্রে)" },
];

export default function PortalAdmissionProfilePage({
  initialData = {},
  initialSearchParams = {},
}) {
  const initialRes = initialData?.profileResponse?.success
    ? initialData.profileResponse
    : null;
  const initialChildren = Array.isArray(initialRes?.children)
    ? initialRes.children
    : [];

  const [data, setData] = useState(initialRes);
  const [children, setChildren] = useState(initialChildren);
  const [selectedStudentId, setSelectedStudentId] = useState(
    initialSearchParams?.studentId ||
      initialRes?.student?.studentId ||
      initialChildren[0]?.studentId ||
      "",
  );
  const [loading, setLoading] = useState(() => !initialRes);

  // Change Password modal state
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const handlePasswordChangeSubmit = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      toast.warn("বর্তমান ও নতুন পাসওয়ার্ড উভয়ই প্রদান করুন।");
      return;
    }
    if (newPassword.length < 6) {
      toast.warn("নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.warn("নতুন পাসওয়ার্ড এবং নিশ্চিতকরণ পাসওয়ার্ড মিলছে না।");
      return;
    }

    try {
      setChangingPassword(true);
      const res = await serverRequest(`${API_BASE}/api/user/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const json = await res.json();
      if (res.ok && json?.success) {
        toast.success(
          json.message || "পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!",
        );
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setShowPasswordModal(false);
      } else {
        toast.error(json?.message || "পাসওয়ার্ড পরিবর্তন করা যায়নি।");
      }
    } catch (err) {
      console.error("Portal change password error:", err);
      toast.error("সার্ভারে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setChangingPassword(false);
    }
  };

  const skipInitialRef = useRef(Boolean(initialRes));
  const printRef = useRef(null);

  const student = data?.student || null;

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: student?.studentId
      ? `Admission-Profile-${student.studentId}`
      : "Admission-Profile",
    pageStyle: PROFILE_PRINT_STYLE,
  });

  const fetchProfile = useCallback(async (sid) => {
    try {
      setLoading(true);
      const url = sid
        ? `${API_BASE}/api/portal/profile?studentId=${encodeURIComponent(sid)}`
        : `${API_BASE}/api/portal/profile`;
      const res = await serverRequest(url, { cache: "no-store" });
      const json = await res.json();
      if (json?.success) {
        setData(json);
        if (Array.isArray(json.children)) {
          setChildren(json.children);
        }
      } else {
        toast.error(json?.message || "ভর্তি প্রোফাইল লোড করা যায়নি");
      }
    } catch (err) {
      console.error("Portal profile fetch error:", err);
      toast.error("ভর্তি প্রোফাইল লোড করতে সার্ভারে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (skipInitialRef.current) {
      skipInitialRef.current = false;
      return;
    }
    fetchProfile(selectedStudentId);
  }, [selectedStudentId, fetchProfile]);

  if (!loading && data?.unlinked) {
    return (
      <div className="dashboard-container font-bornomala">
        <div className="max-w-xl mx-auto mt-10 bg-surface-card border border-border-soft rounded-3xl p-8 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="text-lg font-black text-primary">
            শিক্ষার্থী আইডি যুক্ত করা হয়নি
          </h2>
          <p className="text-xs text-text-muted">{data.message}</p>
        </div>
      </div>
    );
  }

  const father = student?.father || {};
  const mother = student?.mother || {};
  const guardian = student?.guardian || {};
  const tarbiyah = student?.tarbiyah || {};
  const attachments = student?.attachments || {};

  return (
    <div className="dashboard-container font-bornomala space-y-6 text-text-body">
      {/* Top Action Header (Strictly NO ID Card or Certificate controls) */}
      <div className="bg-surface-card p-5 sm:p-6 rounded-3xl border border-border-soft/50 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <Link
            href="/dashboard/parent"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:text-primary"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>পোর্টাল ড্যাশবোর্ডে ফিরে যান</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-black text-primary flex items-center gap-2">
            <User className="w-6 h-6 text-accent" />
            <span>শিক্ষার্থীর লাইভ ভর্তি প্রোফাইল</span>
          </h1>
          <p className="text-xs text-text-muted">
            ভর্তি ফরমে জমাকৃত সকল তথ্য (প্রশাসন কর্তৃক আপডেটকৃত সর্বশেষ রেকর্ডসহ)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {children.length > 1 && (
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="px-3 py-2 bg-surface-subtle border border-border-soft rounded-xl text-xs font-bold text-text-body"
            >
              {children.map((c) => (
                <option key={c.studentId} value={c.studentId}>
                  {c.name} ({c.className}) — ID: {c.studentId}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => fetchProfile(selectedStudentId)}
            disabled={loading}
            className="p-2.5 bg-surface-tint hover:bg-border-soft/30 rounded-xl text-primary transition-colors cursor-pointer"
            title="রিফ্রেশ করুন"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowPasswordModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-tint hover:bg-border-soft/40 border border-border-soft text-primary text-xs font-bold transition-colors cursor-pointer"
          >
            <KeyRound className="w-4 h-4 text-accent" />
            <span>পাসওয়ার্ড পরিবর্তন</span>
          </button>

          {student && (
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>প্রোফাইল প্রিন্ট করুন</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="bg-surface-card rounded-3xl border border-border-soft/50 p-12 text-center text-sm text-text-muted">
          ভর্তি প্রোফাইল লোড হচ্ছে...
        </div>
      ) : !student ? (
        <div className="bg-surface-card rounded-3xl border border-border-soft/50 p-12 text-center text-sm text-text-muted">
          কোনো প্রোফাইল তথ্য পাওয়া যায়নি।
        </div>
      ) : (
        <div ref={printRef} className="space-y-6 print:p-4 print:bg-white">
          {/* Print-only Institutional Header */}
          <div className="hidden print:block mb-4">
            <PrintInstitutionalHeader />
            <div className="text-center mt-2">
              <span className="inline-block bg-primary text-white text-xs font-black px-4 py-1 rounded-full">
                শিক্ষার্থীর পূর্ণাঙ্গ ভর্তি প্রোফাইল
              </span>
            </div>
          </div>

          {/* 1. Identity Hero Banner */}
          <div className="bg-primary text-white rounded-3xl p-6 shadow-md border border-border-soft/40 print:bg-white print:text-slate-900 print:border-slate-300 print:shadow-none">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-border-soft/60 bg-white/10 shrink-0 flex items-center justify-center">
                {student.studentImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={student.studentImage}
                    alt={student.studentNameBangla || student.studentNameEnglish || "শিক্ষার্থী"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <GraduationCap className="w-12 h-12 text-white/80 print:text-slate-400" />
                )}
              </div>

              <div className="flex-1 text-center sm:text-left space-y-2">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h2 className="text-xl sm:text-2xl font-black">
                    {student.studentNameBangla || student.studentNameEnglish || "—"}
                  </h2>
                  {student.studentNameArabic && (
                    <span className="text-sm font-bold px-2.5 py-0.5 rounded-lg bg-white/10 border border-white/20 print:bg-slate-100 print:text-slate-800">
                      {student.studentNameArabic}
                    </span>
                  )}
                </div>

                {student.studentNameEnglish && (
                  <p className="text-xs sm:text-sm font-semibold text-border-soft print:text-slate-600">
                    {student.studentNameEnglish}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1 text-xs">
                  <span className="px-3 py-1 rounded-xl bg-accent text-white font-mono font-black">
                    আইডি: {student.studentId || "—"}
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-white/10 border border-white/20 font-bold print:bg-slate-100 print:text-slate-900">
                    শ্রেণি: {student.className || "—"}
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-white/10 border border-white/20 font-bold print:bg-slate-100 print:text-slate-900">
                    রোল: {student.roll || "—"}
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-white/10 border border-white/20 font-bold print:bg-slate-100 print:text-slate-900">
                    বিভাগ: {student.division || "—"} ({student.residentialType || "—"})
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-300/40 font-bold inline-flex items-center gap-1 print:bg-emerald-50 print:text-emerald-900">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    <span>
                      {student.activity === "active" ? "সক্রিয় শিক্ষার্থী" : student.activity || "—"}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Academic & Personal Information */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Academic & Division Details */}
            <section className="bg-surface-card rounded-3xl border border-border-soft/50 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-border-soft/40">
                <GraduationCap className="w-5 h-5 text-accent" />
                <h3 className="text-base font-black text-primary">
                  একাডেমিক ও বিভাগীয় তথ্য
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <InfoItem label="শিক্ষার্থী আইডি" value={student.studentId} mono />
                <InfoItem label="রোল নম্বর" value={student.roll} mono />
                <InfoItem label="বর্তমান শ্রেণি" value={student.className} />
                <InfoItem label="শিক্ষাবর্ষ" value={student.sessionYear} />
                <InfoItem label="সক্রিয় বিভাগ" value={student.division} />
                <InfoItem label="আবাসিক ধরণ" value={student.residentialType} />
                <InfoItem label="শাখা (Section)" value={student.section} />
                <InfoItem label="শিফট" value={student.shift} />
                <InfoItem label="দায়িত্বপ্রাপ্ত শিক্ষক" value={student.teacherName} />
                <InfoItem
                  label="পরীক্ষা হল ও আসন"
                  value={
                    student.hallNo || student.seatNo
                      ? `হল ${student.hallNo || "—"}, আসন ${student.seatNo || "—"}`
                      : "—"
                  }
                />
                {student.divisionPreHifz?.active && (
                  <InfoItem
                    label="প্রি-হিফজ বিভাগ"
                    value={`${student.divisionPreHifz.class || "—"} (${student.divisionPreHifz.type || "—"})`}
                  />
                )}
                {student.divisionHifz?.active && (
                  <InfoItem
                    label="হিফজ বিভাগ"
                    value={`${student.divisionHifz.class || "—"} (${student.divisionHifz.type || "—"})`}
                  />
                )}
                {student.divisionAcademy?.active && (
                  <InfoItem
                    label="একাডেমিক বিভাগ"
                    value={`${student.divisionAcademy.class || "—"} • ${student.divisionAcademy.academyType || "সাধারণ"} (${student.divisionAcademy.type || "—"})`}
                  />
                )}
                <InfoItem
                  label="অফিস সুপারিশকৃত শ্রেণি"
                  value={student.officeUse?.recommendedClass}
                />
              </div>
            </section>

            {/* Personal & Vital Information */}
            <section className="bg-surface-card rounded-3xl border border-border-soft/50 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-border-soft/40">
                <User className="w-5 h-5 text-accent" />
                <h3 className="text-base font-black text-primary">
                  ব্যক্তিগত ও জন্ম সংক্রান্ত তথ্য
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <InfoItem label="নাম (বাংলা)" value={student.studentNameBangla} />
                <InfoItem label="নাম (ইংরেজি)" value={student.studentNameEnglish} />
                <InfoItem label="নাম (আরবি)" value={student.studentNameArabic} />
                <InfoItem label="লিঙ্গ" value={student.gender} />
                <InfoItem label="জন্ম তারিখ" value={student.dateOfBirth} mono />
                <InfoItem label="বয়স" value={student.age} />
                <InfoItem label="রক্তের গ্রুপ" value={student.bloodGroup} />
                <InfoItem label="জাতীয়তা" value={student.nationality} />
                <InfoItem label="উচ্চতা" value={student.height} />
                <InfoItem label="ওজন" value={student.weight} />
                <div className="col-span-2">
                  <InfoItem
                    label="জন্ম নিবন্ধন নম্বর"
                    value={student.birthCertificateNo}
                    mono
                  />
                </div>
              </div>
            </section>
          </div>

          {/* 3. Parents & Guardian Details */}
          <section className="bg-surface-card rounded-3xl border border-border-soft/50 p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-border-soft/40">
              <Users className="w-5 h-5 text-accent" />
              <h3 className="text-base font-black text-primary">
                পিতা, মাতা ও স্থানীয় অভিভাবকের তথ্য
              </h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Father */}
              <div className="space-y-3 border border-border-soft/40 rounded-2xl p-4">
                <h4 className="text-sm font-black text-primary flex items-center justify-between">
                  <span>পিতার তথ্য</span>
                  {father.status && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-surface-tint text-primary">
                      {father.status}
                    </span>
                  )}
                </h4>
                <div className="space-y-2">
                  <InfoItem label="নাম (বাংলা)" value={father.nameBangla} />
                  <InfoItem label="নাম (ইংরেজি)" value={father.nameEnglish} />
                  <InfoItem label="পেশা" value={father.profession} />
                  <InfoItem
                    label="মোবাইল"
                    value={father.mobile}
                    mono
                    href={father.mobile ? `tel:${father.mobile}` : null}
                  />
                  <InfoItem label="এনআইডি (NID)" value={father.nid} mono />
                  <InfoItem
                    label="ইমেইল"
                    value={father.email}
                    href={father.email ? `mailto:${father.email}` : null}
                  />
                </div>
              </div>

              {/* Mother */}
              <div className="space-y-3 border border-border-soft/40 rounded-2xl p-4">
                <h4 className="text-sm font-black text-primary flex items-center justify-between">
                  <span>মাতার তথ্য</span>
                  {mother.status && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-surface-tint text-primary">
                      {mother.status}
                    </span>
                  )}
                </h4>
                <div className="space-y-2">
                  <InfoItem label="নাম (বাংলা)" value={mother.nameBangla} />
                  <InfoItem label="নাম (ইংরেজি)" value={mother.nameEnglish} />
                  <InfoItem label="পেশা" value={mother.profession} />
                  <InfoItem
                    label="মোবাইল"
                    value={mother.mobile}
                    mono
                    href={mother.mobile ? `tel:${mother.mobile}` : null}
                  />
                  <InfoItem label="এনআইডি (NID)" value={mother.nid} mono />
                  <InfoItem
                    label="ইমেইল"
                    value={mother.email}
                    href={mother.email ? `mailto:${mother.email}` : null}
                  />
                </div>
              </div>

              {/* Local Guardian */}
              <div className="space-y-3 border border-border-soft/40 rounded-2xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-black text-primary">
                    অভিভাবক (পিতামাতার অবর্তমানে / জরুরি)
                  </h4>
                  {student.guardianImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={student.guardianImage}
                      alt="Guardian"
                      className="w-10 h-10 rounded-lg object-cover border border-border-soft"
                    />
                  )}
                </div>
                <div className="space-y-2">
                  <InfoItem label="অভিভাবকের নাম" value={guardian.name} />
                  <InfoItem label="সম্পর্ক" value={guardian.relation} />
                  <InfoItem label="পেশা" value={guardian.profession} />
                  <InfoItem
                    label="মোবাইল"
                    value={guardian.mobile}
                    mono
                    href={guardian.mobile ? `tel:${guardian.mobile}` : null}
                  />
                  <InfoItem label="এনআইডি (NID)" value={guardian.nid} mono />
                  <InfoItem
                    label="ইমেইল"
                    value={guardian.email}
                    href={guardian.email ? `mailto:${guardian.email}` : null}
                  />
                  <InfoItem
                    label="বার্ষিক আয়"
                    value={
                      guardian.annualIncome
                        ? `${guardian.annualIncome}${
                            guardian.annualIncomeWords
                              ? ` (${guardian.annualIncomeWords})`
                              : ""
                          }`
                        : "—"
                    }
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 4. Addresses, Reference & Previous Institution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Addresses & Reference */}
            <section className="bg-surface-card rounded-3xl border border-border-soft/50 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-border-soft/40">
                <MapPin className="w-5 h-5 text-accent" />
                <h3 className="text-base font-black text-primary">
                  ঠিকানা, যোগাযোগ ও রেফারেন্স
                </h3>
              </div>

              <div className="space-y-3">
                <InfoItem
                  label="বর্তমান ঠিকানা"
                  value={formatAddressObject(student.currentAddress)}
                />
                <InfoItem
                  label="স্থায়ী ঠিকানা"
                  value={formatAddressObject(student.permanentAddress)}
                />
                <div className="grid grid-cols-2 gap-3">
                  <InfoItem label="রেফারেন্সকারীর নাম" value={student.referenceName} />
                  <InfoItem
                    label="রেফারেন্সকারীর মোবাইল"
                    value={student.referenceMobile}
                    mono
                    href={
                      student.referenceMobile
                        ? `tel:${student.referenceMobile}`
                        : null
                    }
                  />
                  <InfoItem
                    label="প্রাথমিক যোগাযোগ মাধ্যম"
                    value={student.primaryContactMethod}
                  />
                  <InfoItem label="মাদরাসা সম্পর্কে জানার মাধ্যম" value={student.infoSource} />
                  <InfoItem label="ভর্তির কারণ" value={student.admissionReason} />
                  <InfoItem
                    label="আবেদনের তারিখ"
                    value={student.applicantSignatureDate}
                    mono
                  />
                </div>
              </div>
            </section>

            {/* Previous Institution */}
            <section className="bg-surface-card rounded-3xl border border-border-soft/50 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-border-soft/40">
                <Building2 className="w-5 h-5 text-accent" />
                <h3 className="text-base font-black text-primary">
                  পূর্ববর্তী শিক্ষাপ্রতিষ্ঠানের বিবরণ
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <InfoItem
                    label="পূর্ববর্তী প্রতিষ্ঠানের নাম"
                    value={student.previousInstitutionName}
                  />
                </div>
                <div className="sm:col-span-2">
                  <InfoItem
                    label="প্রতিষ্ঠানের ঠিকানা"
                    value={student.previousInstitutionAddress}
                  />
                </div>
                <InfoItem
                  label="প্রধান শিক্ষকের মোবাইল"
                  value={student.previousInstitutionPrincipalMobile}
                  mono
                />
                <InfoItem
                  label="পূর্ববর্তী শ্রেণি"
                  value={student.previousClass}
                />
                <InfoItem
                  label="ছাড়পত্র (TC) নম্বর"
                  value={student.transferCertificateNo}
                  mono
                />
                <InfoItem label="প্রতিষ্ঠান ছাড়ার তারিখ" value={student.leavingDate} mono />
                <div className="sm:col-span-2">
                  <InfoItem
                    label="পূর্ববর্তী প্রতিষ্ঠান ছাড়ার কারণ"
                    value={student.reasonForLeaving}
                  />
                </div>
              </div>
            </section>
          </div>

          {/* 5. Health, Habits & Tarbiyah */}
          <section className="bg-surface-card rounded-3xl border border-border-soft/50 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-border-soft/40">
              <HeartPulse className="w-5 h-5 text-accent" />
              <h3 className="text-base font-black text-primary">
                স্বাস্থ্য, দৈনন্দিন অভ্যাস ও তারবিয়াত তথ্য
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <InfoItem label="নামাজের অভ্যাস" value={tarbiyah.prayerHabit} />
              <InfoItem label="ঘুমানোর সময়" value={tarbiyah.sleepTime} />
              <InfoItem label="ঘুম থেকে ওঠার সময়" value={tarbiyah.wakeUpTime} />
              <InfoItem label="পরিচ্ছন্নতা প্রিয়তা" value={tarbiyah.cleanlinessLover} />
              <InfoItem label="পছন্দের খাবার" value={tarbiyah.favFoodType} />
              <InfoItem label="খাবারে অনীহা" value={tarbiyah.foodReluctance} />
              <InfoItem label="পছন্দের বিষয় / শখ" value={tarbiyah.favThing} />
              <InfoItem label="ভয় বা দুশ্চিন্তার কারণ" value={tarbiyah.anxietyReason} />
              <InfoItem
                label="শারীরিক সমস্যা"
                value={
                  tarbiyah.physicalProblem
                    ? `${tarbiyah.physicalProblem}${
                        tarbiyah.physicalProblemDetails
                          ? ` — ${tarbiyah.physicalProblemDetails}`
                          : ""
                      }`
                    : tarbiyah.physicalProblemDetails || "—"
                }
              />
            </div>
          </section>

          {/* 6. Submitted Admission Attachments */}
          <section className="bg-surface-card rounded-3xl border border-border-soft/50 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-border-soft/40">
              <Paperclip className="w-5 h-5 text-accent" />
              <h3 className="text-base font-black text-primary">
                ভর্তির সময় জমাকৃত সংযুক্ত কাগজপত্র
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ATTACHMENT_LABELS.map((item) => {
                const rawVal = attachments?.[item.key];
                const isSubmitted = Boolean(
                  rawVal && String(rawVal).trim() !== "",
                );
                const isUrl =
                  isSubmitted && /^https?:\/\//i.test(String(rawVal).trim());
                return (
                  <div
                    key={item.key}
                    className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 ${
                      isSubmitted
                        ? "bg-emerald-50/50 border-emerald-200"
                        : "bg-surface-subtle border-border-soft/40"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isSubmitted ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className="text-xs font-bold text-text-body truncate">
                        {item.label}
                      </span>
                    </div>

                    {isUrl ? (
                      <a
                        href={String(rawVal).trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline shrink-0 print:hidden"
                      >
                        <span>দেখুন</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span
                        className={`text-[11px] font-bold shrink-0 ${
                          isSubmitted ? "text-emerald-700" : "text-slate-400"
                        }`}
                      >
                        {isSubmitted ? "জমা আছে" : "নেই"}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <div className="hidden print:block pt-3 border-t border-slate-200">
            <PrintSocialFooter />
          </div>
        </div>
      )}

      {/* Change Password Modal (Student / Parent Portal) */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 print:hidden">
          <div className="bg-surface-card rounded-2xl max-w-md w-full p-6 shadow-xl border border-border-soft space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-border-soft/40 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-surface-tint text-primary flex items-center justify-center border border-border-soft/50">
                  <Lock className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <h3 className="text-base font-black text-primary">
                    পোর্টাল পাসওয়ার্ড পরিবর্তন
                  </h3>
                  <p className="text-xs text-text-muted">
                    প্রথমবার পরিবর্তনের ক্ষেত্রে বর্তমান পাসওয়ার্ড হলো আপনার শিক্ষার্থী আইডি।
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-surface-tint transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePasswordChangeSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-primary mb-1">
                  বর্তমান পাসওয়ার্ড (Current Password)
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPw ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder={
                      student?.studentId
                        ? `যেমন: ${student.studentId}`
                        : "বর্তমান পাসওয়ার্ড লিখুন"
                    }
                    className="w-full pl-3 pr-9 py-2.5 text-xs border border-border-soft rounded-xl bg-white text-text-body focus:outline-none focus:ring-2 focus:ring-accent font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw((p) => !p)}
                    className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-primary cursor-pointer"
                  >
                    {showCurrentPw ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-primary mb-1">
                  নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
                </label>
                <div className="relative">
                  <input
                    type={showNewPw ? "text" : "password"}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="নতুন পাসওয়ার্ড লিখুন"
                    className="w-full pl-3 pr-9 py-2.5 text-xs border border-border-soft rounded-xl bg-white text-text-body focus:outline-none focus:ring-2 focus:ring-accent font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((p) => !p)}
                    className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-primary cursor-pointer"
                  >
                    {showNewPw ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-primary mb-1">
                  নতুন পাসওয়ার্ড নিশ্চিত করুন (Confirm Password)
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPw ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="পুনরায় নতুন পাসওয়ার্ড লিখুন"
                    className="w-full pl-3 pr-9 py-2.5 text-xs border border-border-soft rounded-xl bg-white text-text-body focus:outline-none focus:ring-2 focus:ring-accent font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((p) => !p)}
                    className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-primary cursor-pointer"
                  >
                    {showConfirmPw ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-soft/40">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  disabled={changingPassword}
                  className="px-4 py-2 text-xs font-bold text-text-muted hover:bg-surface-tint rounded-xl transition-colors cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={changingPassword}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-primary hover:bg-primary-hover rounded-xl transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {changingPassword && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>
                    {changingPassword
                      ? "আপডেট হচ্ছে..."
                      : "পাসওয়ার্ড আপডেট করুন"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
