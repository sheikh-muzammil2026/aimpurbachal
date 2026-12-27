"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Search,
  Home,
  GraduationCap,
  UserCheck,
  CreditCard,
  Award,
  FileText,
  Receipt,
  ArrowRight,
} from "lucide-react";
import siteConfig from "@/config/siteConfig";
import { buildVerifyPath } from "@/lib/verifyUrl";

const ORG_CODE = siteConfig.idCard?.orgCode || siteConfig.name.initials;
const SESSION_EN = siteConfig.academicSession.currentEn;

const DOCUMENT_TYPES = [
  {
    id: "student",
    label: "Student ID Card",
    placeholder: "e.g., 040001",
    icon: GraduationCap,
  },
  {
    id: "certificate",
    label: "Certificate",
    placeholder: "",
    icon: Award,
  },
  {
    id: "teacher",
    label: "Teacher ID Card",
    placeholder: `e.g., T-001 or ${ORG_CODE}-T01`,
    icon: UserCheck,
  },
  {
    id: "staff",
    label: "Staff ID Card",
    placeholder: "e.g., ST-001",
    icon: CreditCard,
  },
  {
    id: "admit-card",
    label: "Exam Admit Card",
    placeholder: "e.g., 040001",
    icon: FileText,
  },
  {
    id: "voucher",
    label: "Voucher / Receipt",
    placeholder: `e.g., INC-${SESSION_EN}-001 or DUE-...`,
    icon: Receipt,
  },
];

export default function VerifyManualClient() {
  const router = useRouter();
  const [docType, setDocType] = useState("student");
  const [code, setCode] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const activeTypeConfig =
    DOCUMENT_TYPES.find((t) => t.id === docType) || DOCUMENT_TYPES[0];

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setErrorMsg("Please enter an ID or document reference number to verify.");
      return;
    }
    setErrorMsg("");
    router.push(buildVerifyPath(docType, trimmed));
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 via-slate-50 to-white py-8 sm:py-14 px-4">
      <div className="max-w-lg mx-auto space-y-5">
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="bg-primary text-white px-6 py-6 text-center">
            <div className="inline-flex items-center justify-center bg-white rounded-xl px-2.5 py-1.5 shadow-md ring-1 ring-white/50 mx-auto mb-3">
              <Image
                src={siteConfig.assets.logo}
                alt={`${siteConfig.name.short} Logo`}
                width={180}
                height={128}
                className="h-12 w-auto object-contain"
                priority
              />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-100">
              Public Verification Portal
            </p>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight mt-0.5">
              {siteConfig.name.en}
            </h1>
            <p className="text-xs text-blue-100/90 mt-1 max-w-sm mx-auto">
              Verify the authenticity of official ID cards, certificates, exam
              admit cards, and receipts issued by our institution.
            </p>
          </div>

          {/* Manual Verification Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                1. Select Document Type
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {DOCUMENT_TYPES.map((item) => {
                  const Icon = item.icon;
                  const active = docType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setDocType(item.id);
                        setErrorMsg("");
                      }}
                      className={`p-2.5 rounded-2xl border text-left transition-all flex items-center gap-2 cursor-pointer ${
                        active
                          ? "bg-primary/5 border-primary text-primary font-bold shadow-2xs"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300 font-medium"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-xs leading-tight">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="verify-code-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                2. Enter ID / Reference Number
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="verify-code-input"
                  type="text"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder={activeTypeConfig.placeholder}
                  className="w-full pl-10 pr-4 py-3 text-sm font-mono bg-slate-50 border border-slate-300 rounded-2xl focus:outline-none focus:border-primary focus:bg-white text-slate-900"
                  autoComplete="off"
                />
              </div>
              {errorMsg && (
                <p className="text-xs font-semibold text-rose-600">{errorMsg}</p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 px-5 rounded-2xl bg-primary hover:bg-primary-hover text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Verify Document</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-500">
              You can also scan the QR code printed on any official ID card,
              certificate, admit card, or receipt using your phone camera.
            </p>
          </div>
        </div>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-primary transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Back to {siteConfig.name.initials} Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
