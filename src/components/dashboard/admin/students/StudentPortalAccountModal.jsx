"use client";

import React, { useState, useEffect } from "react";
import { serverRequest } from "@/lib/serverActionClient";
import siteConfig from "@/config/siteConfig";
import {
  KeyRound,
  X,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Eye,
  EyeOff,
  RotateCcw,
} from "lucide-react";
import { toast } from "react-toastify";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

export default function StudentPortalAccountModal({ student, onClose }) {
  const studentId = student?.studentId || "";
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [linkedAccount, setLinkedAccount] = useState(null);
  const [role, setRole] = useState("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!studentId) return;
    let active = true;
    const loadAccount = async () => {
      try {
        const res = await serverRequest(
          `${API_BASE}/api/admin/students/${encodeURIComponent(studentId)}/portal-account`,
          { cache: "no-store" },
        );
        const json = await res.json();
        if (!active) return;
        if (json?.success && json.linked && json.account) {
          setLinkedAccount(json.account);
          setRole(json.account.role === "parent" ? "parent" : "student");
          setEmail(json.account.email || "");
        } else {
          setLinkedAccount(null);
          setRole("student");
          setEmail(json?.student?.fatherEmail || "");
        }
      } catch (err) {
        console.error("Fetch student portal account error:", err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAccount();
    return () => {
      active = false;
    };
  }, [studentId]);

  const handleResetToStudentId = async () => {
    if (!studentId || resetting) return;
    const confirmed = window.confirm(
      `আপনি কি নিশ্চিত যে শিক্ষার্থী (${studentId}) এর পোর্টাল পাসওয়ার্ড ডিফল্ট শিক্ষার্থী আইডি (${studentId})-এ রিসেট করতে চান?`,
    );
    if (!confirmed) return;

    try {
      setResetting(true);
      const res = await serverRequest(
        `${API_BASE}/api/admin/students/${encodeURIComponent(studentId)}/reset-password`,
        { method: "POST" },
      );
      const json = await res.json();
      if (json?.success) {
        toast.success(
          json.message ||
            `পাসওয়ার্ড ডিফল্ট শিক্ষার্থী আইডি (${studentId})-এ রিসেট করা হয়েছে।`,
        );
        if (json.account) {
          setLinkedAccount(json.account);
          setEmail(json.account.email || email);
        }
        setPassword("");
      } else {
        toast.error(json?.message || "পাসওয়ার্ড রিসেট ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      console.error("Reset student password error:", err);
      toast.error("সার্ভারে সমস্যা হয়েছে।");
    } finally {
      setResetting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const isDefaultIdPassword =
      password.trim() !== "" && password.trim() === String(studentId).trim();

    if (password && !isDefaultIdPassword && password.length < 6) {
      toast.warn(
        "কাস্টম পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে (অথবা ডিফল্ট শিক্ষার্থী আইডি ব্যবহার করুন)।",
      );
      return;
    }

    try {
      setSaving(true);
      const res = await serverRequest(
        `${API_BASE}/api/admin/students/${encodeURIComponent(studentId)}/portal-account`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            role,
            email: email.trim(),
            password: password || undefined,
          }),
        },
      );
      const json = await res.json();
      if (json?.success) {
        toast.success(json.message || "পোর্টাল অ্যাকাউন্ট সংরক্ষিত হয়েছে।");
        setLinkedAccount(json.account);
        setPassword("");
        onClose?.();
      } else {
        toast.error(json?.message || "সংরক্ষণ ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      console.error("Save portal account error:", err);
      toast.error("সার্ভারে সমস্যা হয়েছে।");
    } finally {
      setSaving(false);
    }
  };

  if (!student) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 font-bornomala">
      <div className="bg-surface-card rounded-2xl max-w-md w-full p-6 shadow-xl border border-border-soft space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-border-soft/40 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-surface-tint text-primary flex items-center justify-center border border-border-soft/50">
              <KeyRound className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h3 className="text-base font-black text-primary">
                শিক্ষার্থী পোর্টাল লগইন সেটআপ
              </h3>
              <p className="text-xs text-text-muted">
                {student.studentNameBangla || student.studentNameEnglish} • ID:{" "}
                <strong className="font-mono text-primary">{studentId}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-surface-tint transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-text-muted">
            <Loader2 className="w-4 h-4 animate-spin text-accent" />
            <span>অ্যাকাউন্ট স্ট্যাটাস যাচাই হচ্ছে...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {linkedAccount ? (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs text-emerald-800">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    পোর্টাল অ্যাকাউন্ট সক্রিয় রয়েছে। শিক্ষার্থী আইডি{" "}
                    <strong className="font-mono">{studentId}</strong> দিয়ে লগইন করা যাবে।
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleResetToStudentId}
                  disabled={resetting || saving}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {resetting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" />
                  )}
                  <span>
                    পাসওয়ার্ড শিক্ষার্থী আইডিতে ({studentId}) রিসেট করুন
                  </span>
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-900">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  এখনো কোনো পোর্টাল অ্যাকাউন্ট তৈরি হয়নি। পাসওয়ার্ড খালি রেখে সেভ করলে{" "}
                  <strong className="font-mono">{studentId}</strong>-ই ডিফল্ট পাসওয়ার্ড হিসেবে সেট হবে।
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-primary mb-1">
                অ্যাকাউন্ট রোল
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-border-soft rounded-xl bg-white text-text-body focus:outline-none focus:ring-2 focus:ring-accent"
              >
                <option value="student">Student (শিক্ষার্থী)</option>
                <option value="parent">Parent (অভিভাবক)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-primary mb-1">
                ইমেইল (ঐচ্ছিক — খালি রাখলে অটো তৈরি হবে)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`student.${studentId}@${siteConfig.contacts.portalEmailDomain}`}
                className="w-full px-3 py-2 text-xs border border-border-soft rounded-xl bg-white text-text-body focus:outline-none focus:ring-2 focus:ring-accent font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-primary mb-1">
                {linkedAccount
                  ? "নতুন পাসওয়ার্ড (পরিবর্তন করতে চাইলে দিন)"
                  : `পোর্টাল পাসওয়ার্ড (খালি রাখলে ডিফল্ট: ${studentId})`}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={`ডিফল্ট: ${studentId} অথবা ৬+ অক্ষরের নতুন পাসওয়ার্ড`}
                  className="w-full pl-3 pr-9 py-2 text-xs border border-border-soft rounded-xl bg-white text-text-body focus:outline-none focus:ring-2 focus:ring-accent font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-primary cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-text-muted">
                Default Login ID &amp; Password:{" "}
                <button
                  type="button"
                  onClick={() => setPassword(String(studentId).trim())}
                  className="font-mono font-bold text-accent hover:underline cursor-pointer"
                >
                  {studentId}
                </button>{" "}
                (ক্লিক করে পূরণ করুন)
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-soft/40">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2 text-xs font-bold text-text-muted hover:bg-surface-tint rounded-xl transition-colors cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-bold text-white bg-primary hover:bg-primary-hover rounded-xl transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {saving
                  ? "সংরক্ষণ হচ্ছে..."
                  : linkedAccount
                    ? "অ্যাকাউন্ট আপডেট করুন"
                    : "পোর্টাল অ্যাকাউন্ট তৈরি করুন"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
