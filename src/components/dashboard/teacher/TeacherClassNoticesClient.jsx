"use client";

import React, { useState, useMemo, useCallback } from "react";
import { serverRequest } from "@/lib/serverActionClient";
import {
  Bell,
  Send,
  Users,
  UserCheck,
  Trash2,
  RefreshCw,
  ShieldAlert,
  GraduationCap,
} from "lucide-react";
import { toast } from "react-toastify";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

export default function TeacherClassNoticesClient({
  initialClasses = [],
  initialNotices = [],
}) {
  const [assignedClasses] = useState(initialClasses);
  const [notices, setNotices] = useState(initialNotices);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const [formData, setFormData] = useState({
    targetClass: initialClasses[0]?.className || "",
    audienceType: "class_students", // "class_students" | "specific_student"
    targetStudentId: "",
    title: "",
    description: "",
    category: "academic",
    priority: "normal",
    attachmentUrl: "",
  });

  const activeClassObj = useMemo(
    () =>
      assignedClasses.find((c) => c.className === formData.targetClass) ||
      assignedClasses[0] ||
      null,
    [assignedClasses, formData.targetClass],
  );

  const classStudents = useMemo(
    () =>
      Array.isArray(activeClassObj?.students) ? activeClassObj.students : [],
    [activeClassObj],
  );

  const refreshNotices = useCallback(async () => {
    try {
      setLoading(true);
      const res = await serverRequest(`${API_BASE}/api/teacher/class-notices`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json?.success && Array.isArray(json.notices)) {
        setNotices(json.notices);
      }
    } catch (err) {
      console.error("Refresh class notices error:", err);
      toast.error("নোটিশ রিফ্রেশ করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSendNotice = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.warn("নোটিশের শিরোনাম লিখুন।");
      return;
    }
    if (!formData.targetClass) {
      toast.warn("শ্রেণি নির্বাচন করুন।");
      return;
    }
    if (
      formData.audienceType === "specific_student" &&
      !formData.targetStudentId
    ) {
      toast.warn("নির্দিষ্ট শিক্ষার্থী নির্বাচন করুন।");
      return;
    }

    try {
      setSending(true);
      const res = await serverRequest(`${API_BASE}/api/teacher/class-notices`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success(json.message || "নোটিশ সফলভাবে পাঠানো হয়েছে!");
        setFormData((prev) => ({
          ...prev,
          title: "",
          description: "",
          attachmentUrl: "",
          targetStudentId: "",
        }));
        await refreshNotices();
      } else {
        toast.error(json?.message || "নোটিশ পাঠানো ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      console.error("Send class notice error:", err);
      toast.error("সার্ভারে সমস্যা হয়েছে।");
    } finally {
      setSending(false);
    }
  };

  const handleDeleteNotice = async (id) => {
    if (!confirm("আপনি কি এই নোটিশটি মুছে ফেলতে চান?")) return;
    try {
      const res = await serverRequest(
        `${API_BASE}/api/teacher/class-notices/${id}`,
        { method: "DELETE" },
      );
      const json = await res.json();
      if (json?.success) {
        toast.success(json.message);
        setNotices((prev) => prev.filter((n) => n._id !== id));
      } else {
        toast.error(json?.message || "মুছে ফেলা ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      console.error("Delete class notice error:", err);
      toast.error("সার্ভারে সমস্যা হয়েছে।");
    }
  };

  if (assignedClasses.length === 0) {
    return (
      <div className="dashboard-container font-bornomala">
        <div className="max-w-xl mx-auto mt-10 bg-surface-card border border-border-soft rounded-3xl p-8 text-center space-y-3 shadow-xs">
          <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
          <h1 className="text-lg font-black text-primary">
            কোনো শ্রেণির দায়িত্ব অর্পিত নেই
          </h1>
          <p className="text-xs text-text-muted leading-relaxed">
            আপনাকে এখনো কোনো শ্রেণির <strong>শ্রেণি শিক্ষক (Class Teacher)</strong>{" "}
            হিসেবে নিযুক্ত করা হয়নি। অ্যাডমিন আপনাকে কোনো শ্রেণি হস্তান্তর করলে
            এখান থেকে ওই শ্রেণির সকল বা নির্দিষ্ট শিক্ষার্থীর নিকট অফিসিয়াল নোটিশ
            পাঠাতে পারবেন।
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container font-bornomala space-y-6 text-text-body">
      {/* Header */}
      <div className="bg-surface-card p-6 rounded-3xl border border-border-soft/50 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-accent">
            <GraduationCap className="w-4 h-4" />
            <span>শ্রেণি শিক্ষক প্যানেল</span>
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-primary">
            শ্রেণিভিত্তিক অফিসিয়াল নোটিশ বোর্ড
          </h1>
          <p className="text-xs text-text-muted">
            দায়িত্বপ্রাপ্ত শ্রেণি:{" "}
            <strong className="text-primary">
              {assignedClasses.map((c) => c.className).join(", ")}
            </strong>
          </p>
        </div>

        <button
          type="button"
          onClick={refreshNotices}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-tint hover:bg-border-soft/30 text-primary text-xs font-bold transition-colors cursor-pointer self-start sm:self-center"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>রিফ্রেশ</span>
        </button>
      </div>

      {/* Composer Form */}
      <form
        onSubmit={handleSendNotice}
        className="bg-surface-card p-6 rounded-3xl border border-border-soft/50 shadow-xs space-y-4"
      >
        <h2 className="text-base font-black text-primary flex items-center gap-2">
          <Send className="w-4 h-4 text-accent" />
          <span>নতুন অফিসিয়াল নোটিশ পাঠান</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-primary mb-1">
              অ্যাসাইনকৃত শ্রেণি *
            </label>
            <select
              required
              value={formData.targetClass}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  targetClass: e.target.value,
                  targetStudentId: "",
                }))
              }
              className="w-full px-3 py-2.5 text-xs bg-surface-subtle border border-border-soft rounded-xl text-text-body"
            >
              {assignedClasses.map((c) => (
                <option key={c._id} value={c.className}>
                  {c.className} ({c.studentsCount} জন শিক্ষার্থী)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-primary mb-1">
              প্রাপক নির্বাচন *
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    audienceType: "class_students",
                    targetStudentId: "",
                  }))
                }
                className={`px-3 py-2.5 rounded-xl text-xs font-bold border flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                  formData.audienceType === "class_students"
                    ? "bg-primary text-white border-primary"
                    : "bg-surface-subtle text-text-body border-border-soft"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>সকল শিক্ষার্থী</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    audienceType: "specific_student",
                  }))
                }
                className={`px-3 py-2.5 rounded-xl text-xs font-bold border flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                  formData.audienceType === "specific_student"
                    ? "bg-primary text-white border-primary"
                    : "bg-surface-subtle text-text-body border-border-soft"
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>নির্দিষ্ট শিক্ষার্থী</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-primary mb-1">
              অগ্রাধিকার
            </label>
            <select
              value={formData.priority}
              onChange={(e) =>
                setFormData({ ...formData, priority: e.target.value })
              }
              className="w-full px-3 py-2.5 text-xs bg-surface-subtle border border-border-soft rounded-xl text-text-body"
            >
              <option value="normal">সাধারণ</option>
              <option value="important">গুরুত্বপূর্ণ</option>
              <option value="urgent">জরুরি</option>
            </select>
          </div>
        </div>

        {/* Student Dropdown strictly scoped to the assigned class */}
        {formData.audienceType === "specific_student" && (
          <div>
            <label className="block text-xs font-bold text-primary mb-1">
              &ldquo;{formData.targetClass}&rdquo; শ্রেণির শিক্ষার্থী নির্বাচন করুন *
            </label>
            <select
              required
              value={formData.targetStudentId}
              onChange={(e) =>
                setFormData({ ...formData, targetStudentId: e.target.value })
              }
              className="w-full px-3 py-2.5 text-xs bg-surface-subtle border border-border-soft rounded-xl text-text-body"
            >
              <option value="">-- শিক্ষার্থী নির্বাচন করুন --</option>
              {classStudents.map((stu) => (
                <option key={stu._id} value={stu.studentId}>
                  {stu.name} — আইডি: {stu.studentId} (রোল: {stu.roll || "—"})
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-primary mb-1">
            নোটিশের শিরোনাম *
          </label>
          <input
            type="text"
            required
            placeholder="যেমন: আগামীকালের শ্রেণি পরীক্ষা ও বাড়ির কাজ সংক্রান্ত নির্দেশনা"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-surface-subtle border border-border-soft rounded-xl text-text-body focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-primary mb-1">
            বিস্তারিত বার্তা
          </label>
          <textarea
            rows={4}
            placeholder="শিক্ষার্থী ও অভিভাবকদের উদ্দেশ্যে বিস্তারিত নির্দেশনা লিখুন..."
            value={formData.description}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-surface-subtle border border-border-soft rounded-xl text-text-body focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{sending ? "পাঠানো হচ্ছে..." : "অফিসিয়াল নোটিশ পাঠান"}</span>
          </button>
        </div>
      </form>

      {/* Sent Class Notices History */}
      <div className="bg-surface-card rounded-3xl border border-border-soft/50 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-border-soft/40 flex items-center justify-between">
          <h2 className="text-base font-black text-primary flex items-center gap-2">
            <Bell className="w-4 h-4 text-accent" />
            <span>প্রেরিত শ্রেণি নোটিশসমূহ</span>
          </h2>
          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-surface-tint text-primary">
            মোট {notices.length} টি
          </span>
        </div>

        {notices.length === 0 ? (
          <div className="p-10 text-center text-xs text-text-muted">
            এখনো কোনো শ্রেণি নোটিশ পাঠানো হয়নি।
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {notices.map((n) => (
              <div
                key={n._id}
                className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-surface-subtle transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {n.audienceType === "specific_student"
                        ? `ব্যক্তিগত: ${n.targetStudentName || ""} (${n.targetStudentId})`
                        : `শ্রেণি: ${n.targetClass}`}
                    </span>
                    <span className="text-[11px] text-text-muted">
                      {n.publishDate
                        ? new Date(n.publishDate).toLocaleDateString("bn-BD")
                        : ""}
                    </span>
                  </div>
                  <h3 className="text-sm font-black text-text-body">{n.title}</h3>
                  {n.description && (
                    <p className="text-xs text-text-muted whitespace-pre-wrap">
                      {n.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteNotice(n._id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold transition-colors shrink-0 self-start cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>মুছুন</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
