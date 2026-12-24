"use client";

import React, { useState, useCallback } from "react";
import { serverRequest } from "@/lib/serverActionClient";
import {
  UserCheck,
  GraduationCap,
  Trash2,
  RefreshCw,
  Plus,
  Users,
} from "lucide-react";
import { toast } from "react-toastify";
import { CLASS_ORDER, RECENT_SESSION_YEARS } from "@/lib/studentUtils";
import siteConfig from "@/config/siteConfig";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

const DIVISION_OPTIONS = [
  { value: "all", label: "সকল / সাধারণ" },
  { value: "academy", label: "একাডেমিক বিভাগ" },
  { value: "preHifz", label: "প্রি-হিফজ বিভাগ" },
  { value: "hifz", label: "হিফজ বিভাগ" },
];

export default function ClassTeachersManagementClient({
  initialAssignments = [],
  initialTeachers = [],
}) {
  const [assignments, setAssignments] = useState(initialAssignments);
  const [teachers] = useState(initialTeachers);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    teacherEmail: "",
    className: "",
    division: "all",
    section: "",
    sessionYear: siteConfig.academicSession.currentBn,
  });

  const refreshAssignments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await serverRequest(`${API_BASE}/api/admin/class-teachers`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setAssignments(json.data);
      }
    } catch (err) {
      console.error("Refresh class teachers error:", err);
      toast.error("তালিকা রিফ্রেশ করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!formData.teacherEmail || !formData.className) {
      toast.warn("শিক্ষক এবং শ্রেণি উভয়ই নির্বাচন করুন।");
      return;
    }

    const matchedTeacher = teachers.find(
      (t) =>
        String(t.email || "").toLowerCase() ===
        String(formData.teacherEmail).toLowerCase(),
    );

    try {
      setSaving(true);
      const res = await serverRequest(`${API_BASE}/api/admin/class-teachers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          teacherName: matchedTeacher?.fullName || formData.teacherEmail,
          teacherUserId: matchedTeacher?._id || "",
        }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success(json.message || "শ্রেণি শিক্ষক নির্ধারিত হয়েছে!");
        setFormData((prev) => ({ ...prev, className: "", section: "" }));
        await refreshAssignments();
      } else {
        toast.error(json?.message || "সংরক্ষণ ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      console.error("Assign class teacher error:", err);
      toast.error("সার্ভারে সমস্যা হয়েছে।");
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async (asgn) => {
    if (
      !confirm(
        `আপনি কি "${asgn.className}" শ্রেণি থেকে ${asgn.teacherName}-এর দায়িত্ব সরাতে চান?`,
      )
    ) {
      return;
    }

    try {
      const res = await serverRequest(
        `${API_BASE}/api/admin/class-teachers/${asgn._id}`,
        { method: "DELETE" },
      );
      const json = await res.json();
      if (json?.success) {
        toast.success(json.message);
        setAssignments((prev) => prev.filter((item) => item._id !== asgn._id));
      } else {
        toast.error(json?.message || "দায়িত্ব সরানো যায়নি।");
      }
    } catch (err) {
      console.error("Revoke assignment error:", err);
      toast.error("সার্ভারে সমস্যা হয়েছে।");
    }
  };

  return (
    <div className="dashboard-container font-bornomala space-y-6 text-text-body">
      {/* Header */}
      <div className="bg-surface-card p-6 rounded-3xl border border-border-soft/50 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-accent">
            <UserCheck className="w-4 h-4" />
            <span>শিক্ষক ব্যবস্থাপনা</span>
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-primary">
            শ্রেণি শিক্ষক নির্ধারণ ও হস্তান্তর (Class Teacher)
          </h1>
          <p className="text-xs text-text-muted">
            নির্ধারিত শ্রেণি শিক্ষক তাঁর শ্রেণির শিক্ষার্থীদের অফিসিয়াল নোটিশ পাঠাতে
            এবং প্রকাশিত শ্রেণিভিত্তিক ফলাফল দেখতে ও প্রিন্ট করতে পারবেন।
          </p>
        </div>

        <button
          type="button"
          onClick={refreshAssignments}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-tint hover:bg-border-soft/30 text-primary text-xs font-bold transition-colors cursor-pointer self-start sm:self-center"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>রিফ্রেশ</span>
        </button>
      </div>

      {/* Assign / Hand Over Class Teacher Form */}
      <form
        onSubmit={handleAssign}
        className="bg-surface-card p-6 rounded-3xl border border-border-soft/50 shadow-xs space-y-4"
      >
        <h2 className="text-base font-black text-primary flex items-center gap-2">
          <Plus className="w-4 h-4 text-accent" />
          <span>নতুন শ্রেণি শিক্ষক নির্ধারণ / হস্তান্তর করুন</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold text-primary mb-1">
              শিক্ষক নির্বাচন করুন *
            </label>
            <select
              required
              value={formData.teacherEmail}
              onChange={(e) =>
                setFormData({ ...formData, teacherEmail: e.target.value })
              }
              className="w-full px-3 py-2.5 text-xs bg-surface-subtle border border-border-soft rounded-xl text-text-body focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="">-- শিক্ষক নির্বাচন করুন --</option>
              {teachers
                .filter((t) => t.email)
                .map((t) => (
                  <option key={t._id || t.email} value={t.email}>
                    {t.fullName} ({t.designation || "শিক্ষক"}) — {t.email}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-primary mb-1">
              শ্রেণি নির্বাচন করুন *
            </label>
            <select
              required
              value={formData.className}
              onChange={(e) =>
                setFormData({ ...formData, className: e.target.value })
              }
              className="w-full px-3 py-2.5 text-xs bg-surface-subtle border border-border-soft rounded-xl text-text-body focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="">-- শ্রেণি --</option>
              {CLASS_ORDER.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-primary mb-1">
              বিভাগ
            </label>
            <select
              value={formData.division}
              onChange={(e) =>
                setFormData({ ...formData, division: e.target.value })
              }
              className="w-full px-3 py-2.5 text-xs bg-surface-subtle border border-border-soft rounded-xl text-text-body focus:outline-none focus:ring-2 focus:ring-accent"
            >
              {DIVISION_OPTIONS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-primary mb-1">
              শিক্ষাবর্ষ
            </label>
            <select
              value={formData.sessionYear}
              onChange={(e) =>
                setFormData({ ...formData, sessionYear: e.target.value })
              }
              className="w-full px-3 py-2.5 text-xs bg-surface-subtle border border-border-soft rounded-xl text-text-body focus:outline-none focus:ring-2 focus:ring-accent"
            >
              {RECENT_SESSION_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div className="w-full sm:w-64">
            <input
              type="text"
              placeholder="শাখা / ব্যাচ (ঐচ্ছিক, যেমন: ক)"
              value={formData.section}
              onChange={(e) =>
                setFormData({ ...formData, section: e.target.value })
              }
              className="w-full px-3 py-2 text-xs bg-surface-subtle border border-border-soft rounded-xl text-text-body focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
          >
            <UserCheck className="w-4 h-4" />
            <span>
              {saving ? "সংরক্ষণ হচ্ছে..." : "শ্রেণি শিক্ষক নির্ধারণ করুন"}
            </span>
          </button>
        </div>
      </form>

      {/* Active Assignments Table */}
      <div className="bg-surface-card rounded-3xl border border-border-soft/50 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-border-soft/40 flex items-center justify-between">
          <h2 className="text-base font-black text-primary flex items-center gap-2">
            <Users className="w-4 h-4 text-accent" />
            <span>বর্তমান শ্রেণি শিক্ষক তালিকা</span>
          </h2>
          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-surface-tint text-primary">
            মোট {assignments.length} টি শ্রেণি
          </span>
        </div>

        {assignments.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <GraduationCap className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-text-body">
              এখনো কোনো শ্রেণি শিক্ষক নির্ধারিত হয়নি
            </p>
            <p className="text-xs text-text-muted">
              উপরের ফরম থেকে যেকোনো শ্রেণি একজন শিক্ষককে হস্তান্তর করুন।
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-surface-tint/60 text-primary font-bold border-b border-border-soft/40">
                  <th className="py-3 px-4">শ্রেণি</th>
                  <th className="py-3 px-4">বিভাগ ও শাখা</th>
                  <th className="py-3 px-4">শ্রেণি শিক্ষক</th>
                  <th className="py-3 px-4">ইমেইল</th>
                  <th className="py-3 px-4">শিক্ষাবর্ষ</th>
                  <th className="py-3 px-4 text-right">পদক্ষেপ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assignments.map((asgn) => (
                  <tr key={asgn._id} className="hover:bg-surface-subtle">
                    <td className="py-3 px-4 font-black text-primary">
                      {asgn.className}
                    </td>
                    <td className="py-3 px-4 text-text-muted">
                      {DIVISION_OPTIONS.find((d) => d.value === asgn.division)
                        ?.label || asgn.division}
                      {asgn.section ? ` (${asgn.section})` : ""}
                    </td>
                    <td className="py-3 px-4 font-bold text-text-body">
                      {asgn.teacherName}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-text-muted">
                      {asgn.teacherEmail}
                    </td>
                    <td className="py-3 px-4 text-text-body">
                      {asgn.sessionYear || "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleRevoke(asgn)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>অব্যাহতি</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
