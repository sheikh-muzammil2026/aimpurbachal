"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Bell,
  ArrowLeft,
  RefreshCw,
  Search,
  Globe,
  Users,
  GraduationCap,
  UserCheck,
  ExternalLink,
  FileText,
  ShieldAlert,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

const AUDIENCE_META = {
  specific_student: {
    label: "ব্যক্তিগত নোটিশ",
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    icon: UserCheck,
  },
  class_students: {
    label: "শ্রেণি নোটিশ",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    icon: GraduationCap,
  },
  all_students: {
    label: "অফিসিয়াল (সকল শিক্ষার্থী)",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: Users,
  },
  public: {
    label: "পাবলিক নোটিশ",
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    icon: Globe,
  },
};

export default function PortalNoticeInboxPage({
  initialData = {},
  initialSearchParams = {},
}) {
  const initialRes = initialData?.noticeResponse?.success
    ? initialData.noticeResponse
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
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [viewingNotice, setViewingNotice] = useState(null);
  const [loading, setLoading] = useState(() => !initialRes);

  const skipInitialRef = useRef(Boolean(initialRes));

  const fetchNotices = useCallback(async (sid) => {
    try {
      setLoading(true);
      const url = sid
        ? `${API_BASE}/api/portal/notices?studentId=${encodeURIComponent(sid)}`
        : `${API_BASE}/api/portal/notices`;
      const res = await serverRequest(url, { cache: "no-store" });
      const json = await res.json();
      if (json?.success) {
        setData(json);
        if (Array.isArray(json.children)) {
          setChildren(json.children);
        }
      } else {
        toast.error(json?.message || "নোটিশ লোড করা যায়নি");
      }
    } catch (err) {
      console.error("Portal notices error:", err);
      toast.error("নোটিশ লোড করতে সার্ভারে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (skipInitialRef.current) {
      skipInitialRef.current = false;
      return;
    }
    fetchNotices(selectedStudentId);
  }, [selectedStudentId, fetchNotices]);

  const student = data?.student || null;
  const counts = data?.counts || {
    all: 0,
    personal: 0,
    classNotices: 0,
    officialAll: 0,
    public: 0,
  };

  const filteredNotices = useMemo(() => {
    const list = Array.isArray(data?.notices) ? data.notices : [];
    const q = searchTerm.trim().toLowerCase();
    return list.filter((n) => {
      const audMatch = activeFilter === "all" || n.audienceType === activeFilter;
      const searchMatch =
        !q ||
        (n.title && n.title.toLowerCase().includes(q)) ||
        (n.description && n.description.toLowerCase().includes(q)) ||
        (n.senderName && n.senderName.toLowerCase().includes(q));
      return audMatch && searchMatch;
    });
  }, [data, activeFilter, searchTerm]);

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

  return (
    <div className="dashboard-container font-bornomala space-y-6 text-text-body">
      {/* Header */}
      <div className="bg-surface-card p-5 sm:p-6 rounded-3xl border border-border-soft/50 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              href="/dashboard/parent"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:text-primary"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>পোর্টাল ড্যাশবোর্ডে ফিরে যান</span>
            </Link>
            <h1 className="text-xl sm:text-2xl font-black text-primary flex items-center gap-2">
              <Bell className="w-6 h-6 text-accent" />
              <span>অফিসিয়াল নোটিশ ইনবক্স</span>
            </h1>
            <p className="text-xs text-text-muted">
              {student
                ? `${student.name} • শ্রেণি: ${student.className} — প্রশাসন ও শ্রেণি শিক্ষকের সকল অফিসিয়াল বিজ্ঞপ্তি`
                : "প্রশাসন ও শ্রেণি শিক্ষকের সকল অফিসিয়াল বিজ্ঞপ্তি"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {children.length > 1 && (
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="px-3 py-2 bg-surface-subtle border border-border-soft rounded-xl text-xs font-bold text-text-body"
              >
                {children.map((c) => (
                  <option key={c.studentId} value={c.studentId}>
                    {c.name} (ID: {c.studentId})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => fetchNotices(selectedStudentId)}
              disabled={loading}
              className="p-2.5 bg-surface-tint hover:bg-border-soft/30 rounded-xl text-primary transition-colors cursor-pointer"
              title="রিফ্রেশ করুন"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Audience Filter Pills + Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-border-soft/40">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: `সকল (${counts.all})` },
              {
                id: "specific_student",
                label: `ব্যক্তিগত (${counts.personal})`,
              },
              {
                id: "class_students",
                label: `শ্রেণি নোটিশ (${counts.classNotices})`,
              },
              {
                id: "all_students",
                label: `অফিসিয়াল (${counts.officialAll})`,
              },
              { id: "public", label: `পাবলিক (${counts.public})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  activeFilter === tab.id
                    ? "bg-primary text-white shadow-xs"
                    : "bg-surface-subtle text-text-body border border-border-soft/50 hover:bg-surface-tint"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="নোটিশ খুঁজুন..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-surface-subtle border border-border-soft rounded-xl text-text-body focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>
        </div>
      </div>

      {/* Notices Feed */}
      {loading ? (
        <div className="bg-surface-card rounded-3xl border border-border-soft/50 p-12 text-center text-sm text-text-muted">
          নোটিশ লোড হচ্ছে...
        </div>
      ) : filteredNotices.length === 0 ? (
        <div className="bg-surface-card rounded-3xl border border-border-soft/50 p-12 text-center space-y-2">
          <Bell className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-text-body">
            এই বিভাগে বর্তমানে কোনো নোটিশ নেই
          </p>
          <p className="text-xs text-text-muted">
            অ্যাডমিন বা শ্রেণি শিক্ষক নতুন নোটিশ প্রকাশ করলে এখানে তাৎক্ষণিকভাবে দেখা যাবে।
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotices.map((n) => {
            const meta = AUDIENCE_META[n.audienceType] || AUDIENCE_META.public;
            const IconComp = meta.icon;
            return (
              <div
                key={n._id}
                onClick={() => setViewingNotice(n)}
                className="bg-surface-card hover:border-accent p-5 rounded-2xl border border-border-soft/50 shadow-2xs transition-all cursor-pointer space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badge}`}
                    >
                      <IconComp className="w-3 h-3" />
                      <span>
                        {n.audienceType === "class_students" && n.targetClass
                          ? `${meta.label} (${n.targetClass})`
                          : meta.label}
                      </span>
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-surface-tint text-primary">
                      {n.senderRole === "class_teacher"
                        ? `শ্রেণি শিক্ষক: ${n.senderName}`
                        : `প্রশাসন: ${n.senderName}`}
                    </span>
                    {n.priority === "urgent" && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                        জরুরি
                      </span>
                    )}
                  </div>

                  <span className="text-[11px] text-text-muted">
                    {n.publishDate
                      ? new Date(n.publishDate).toLocaleDateString("bn-BD")
                      : ""}
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-black text-primary">
                  {n.title}
                </h3>
                {n.description && (
                  <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">
                    {n.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Notice Details Modal */}
      {viewingNotice && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-card rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-border-soft space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-surface-tint text-primary">
                  {(AUDIENCE_META[viewingNotice.audienceType] || AUDIENCE_META.public).label}
                </span>
                <h3 className="text-lg font-black text-primary leading-snug">
                  {viewingNotice.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingNotice(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-surface-tint cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-text-muted border-y border-border-soft/40 py-2.5">
              <span>
                প্রেরক:{" "}
                <strong className="text-text-body">
                  {viewingNotice.senderName} (
                  {viewingNotice.senderRole === "class_teacher"
                    ? "শ্রেণি শিক্ষক"
                    : "প্রশাসন"}
                  )
                </strong>
              </span>
              <span>
                তারিখ:{" "}
                <strong className="text-text-body">
                  {viewingNotice.publishDate
                    ? new Date(viewingNotice.publishDate).toLocaleDateString("bn-BD")
                    : "—"}
                </strong>
              </span>
            </div>

            <div className="text-sm text-text-body leading-relaxed whitespace-pre-wrap max-h-72 overflow-y-auto">
              {viewingNotice.description || "বিস্তারিত বিবরণ প্রদান করা হয়নি।"}
            </div>

            {viewingNotice.attachmentUrl && (
              <div className="bg-surface-subtle p-3 rounded-xl border border-border-soft/40 flex items-center justify-between">
                <span className="text-xs font-bold text-text-body flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-accent" />
                  সংযুক্ত ডকুমেন্ট
                </span>
                <a
                  href={viewingNotice.attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                >
                  <span>ওপেন করুন</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setViewingNotice(null)}
                className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
