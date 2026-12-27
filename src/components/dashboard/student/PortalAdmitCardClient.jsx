"use client";

import { serverRequest } from "@/lib/serverActionClient";
import Image from "next/image";
import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useReactToPrint } from "react-to-print";
import { QRCodeSVG } from "qrcode.react";
import { buildVerifyUrl } from "@/lib/verifyUrl";
import {
  FileText,
  ArrowLeft,
  Printer,
  RefreshCw,
  ShieldAlert,
  Calendar,
} from "lucide-react";
import { toast } from "react-toastify";
import siteConfig from "@/config/siteConfig";
import DueGateBanner from "@/components/dashboard/student/DueGateBanner";
import AutoScaledText from "@/components/common/AutoScaledText";
import PrintInstitutionalHeader from "@/components/print/PrintInstitutionalHeader";
import PrintSignatures from "@/components/print/PrintSignatures";
import PrintSocialFooter from "@/components/print/PrintSocialFooter";
import { toLocalizedDigits } from "@/lib/studentUtils";

const API_BASE =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

const ADMIT_CARD_PRINT_STYLE = `
  @media print {
    @page {
      size: A5 portrait;
      margin: 0mm !important;
    }
    html, body {
      width: 100% !important;
      height: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .portal-admit-a5-sheet {
      width: 148mm !important;
      height: 209mm !important;
      margin: 0 auto !important;
      padding: 6mm !important;
      box-sizing: border-box !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
      overflow: hidden !important;
    }
  }
`;

export default function PortalAdmitCardPage({
  initialData = {},
  initialSearchParams = {},
}) {
  const initialRes = initialData?.admitCardResponse || null;
  const initialChildren = Array.isArray(initialRes?.children)
    ? initialRes.children
    : [];
  const initialExams = Array.isArray(initialRes?.exams) ? initialRes.exams : [];

  const [data, setData] = useState(initialRes);
  const [children, setChildren] = useState(initialChildren);
  const [exams, setExams] = useState(initialExams);
  const [selectedStudentId, setSelectedStudentId] = useState(
    initialSearchParams?.studentId ||
      initialRes?.student?.studentId ||
      initialChildren[0]?.studentId ||
      "",
  );
  const [selectedExam, setSelectedExam] = useState(
    initialSearchParams?.examName ||
      initialRes?.selectedExam ||
      initialExams[0] ||
      "",
  );
  const [loading, setLoading] = useState(() => !initialRes);

  const skipInitialRef = useRef(Boolean(initialRes));
  const printRef = useRef(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: data?.admitCard?.studentId
      ? `Admit-Card-${data.admitCard.studentId}-${selectedExam || "Exam"}`
      : "Admit-Card",
    pageStyle: ADMIT_CARD_PRINT_STYLE,
  });

  const fetchAdmitCard = useCallback(async (sid, examName) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (sid) params.set("studentId", sid);
      if (examName) params.set("examName", examName);

      const res = await serverRequest(
        `${API_BASE}/api/portal/admit-card?${params.toString()}`,
        { cache: "no-store" },
      );
      const json = await res.json();
      setData(json);
      if (Array.isArray(json?.children)) setChildren(json.children);
      if (Array.isArray(json?.exams)) setExams(json.exams);
      if (json?.selectedExam && !examName) {
        setSelectedExam(json.selectedExam);
      }
      if (!json?.success && !json?.blockedByDue) {
        toast.error(json?.message || "প্রবেশপত্র লোড করা যায়নি");
      }
    } catch (err) {
      console.error("Portal admit card error:", err);
      toast.error("প্রবেশপত্র লোড করতে সার্ভারে সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (skipInitialRef.current) {
      skipInitialRef.current = false;
      return;
    }
    fetchAdmitCard(selectedStudentId, selectedExam);
  }, [selectedStudentId, selectedExam, fetchAdmitCard]);

  const ld = (v) => toLocalizedDigits(v, "bn");
  const student = data?.student || null;
  const blockedByDue = Boolean(data?.blockedByDue);
  const card = data?.admitCard || null;

  const routineRows = Array.isArray(card?.routine) ? card.routine : [];
  const isMultiColumn = routineRows.length > 6;
  const mid = Math.ceil(routineRows.length / 2);
  const routineColumns = isMultiColumn
    ? [routineRows.slice(0, mid), routineRows.slice(mid)]
    : [routineRows];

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
      {/* Header & Controls */}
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
            <FileText className="w-6 h-6 text-accent" />
            <span>পরীক্ষার প্রবেশপত্র (Admit Card)</span>
          </h1>
          <p className="text-xs text-text-muted">
            {student
              ? `${student.name} • আইডি: ${student.studentId} • শ্রেণি: ${student.className}`
              : "অফিশিয়াল পরীক্ষার প্রবেশপত্র"}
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
                  {c.name} (ID: {c.studentId})
                </option>
              ))}
            </select>
          )}

          {!blockedByDue && exams.length > 0 && (
            <select
              value={selectedExam}
              onChange={(e) => setSelectedExam(e.target.value)}
              className="px-3 py-2 bg-surface-subtle border border-border-soft rounded-xl text-xs font-bold text-text-body"
            >
              {exams.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => fetchAdmitCard(selectedStudentId, selectedExam)}
            disabled={loading}
            className="p-2.5 bg-surface-tint hover:bg-border-soft/30 rounded-xl text-primary transition-colors cursor-pointer"
            title="রিফ্রেশ করুন"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>

          {!blockedByDue && card && (
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>প্রবেশপত্র প্রিন্ট করুন</span>
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-surface-card rounded-3xl border border-border-soft/50 p-12 text-center text-sm text-text-muted">
          প্রবেশপত্র ও বকেয়া স্ট্যাটাস যাচাই হচ্ছে...
        </div>
      ) : blockedByDue ? (
        <DueGateBanner
          documentName="প্রবেশপত্র (Admit Card)"
          dueAmount={data?.dueAmount}
          dueMonthsCount={data?.dueMonthsCount}
          sessionFeeDue={data?.sessionFeeDue}
          lateFee={data?.lateFee}
          dueVoucherPath={
            data?.dueVoucherPath || "/dashboard/parent/payments#due-voucher"
          }
          student={student}
        />
      ) : !card ? (
        <div className="max-w-xl mx-auto bg-surface-card border border-border-soft rounded-3xl p-10 text-center space-y-3 shadow-xs">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
          <h2 className="text-lg font-black text-primary">
            কোনো পরীক্ষার প্রবেশপত্র প্রস্তুত নেই
          </h2>
          <p className="text-xs text-text-muted">
            {data?.message ||
              "বর্তমানে কোনো আসন্ন পরীক্ষার রুটিন প্রকাশিত হয়নি। রুটিন প্রকাশিত হলে এখান থেকে প্রবেশপত্র প্রিন্ট করতে পারবেন।"}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto pb-4">
          <div
            ref={printRef}
            className="portal-admit-a5-sheet bg-white mx-auto shadow-lg border border-slate-200 box-border flex flex-col justify-between"
            style={{ width: "148mm", minHeight: "209mm", padding: "6mm" }}
          >
            <div className="w-full flex-1 border-[4px] border-double border-gold-accent p-3 flex flex-col justify-between relative bg-white overflow-hidden">
              {/* Background Watermark */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 opacity-[0.06]">
                <Image
                  src={siteConfig.assets.logo}
                  alt="Watermark"
                  width={320}
                  height={228}
                  unoptimized
                  className="h-44 w-auto object-contain"
                />
              </div>

              <div className="relative z-10 flex flex-col flex-1 justify-between">
                <div>
                  <PrintInstitutionalHeader compact />

                  {/* QR + Title + Photo Row */}
                  <div className="flex items-start justify-between gap-2 my-2">
                    <div className="p-1 border border-gold-accent/60 rounded bg-white shrink-0">
                      <QRCodeSVG
                        value={buildVerifyUrl("admit-card", card.studentId || card._id || "")}
                        size={52}
                        level="L"
                      />
                    </div>

                    <div className="text-center flex-1 px-1">
                      <div className="inline-block bg-primary-dark text-white px-4 py-0.5 rounded-full border-2 border-gold-accent shadow-xs mb-1">
                        <h2 className="text-xs font-bold tracking-wider uppercase">
                          প্রবেশপত্র (ADMIT CARD)
                        </h2>
                      </div>
                      <p className="text-[11px] font-semibold text-slate-700 leading-tight">
                        {card.examName} — {ld(card.sessionYear)} শিক্ষাবর্ষ
                      </p>
                      <p className="text-[11px] font-black text-slate-900 mt-0.5">
                        শ্রেণি: {card.className}
                      </p>
                    </div>

                    <div className="w-16 h-20 border border-gold-accent rounded-lg bg-white p-0.5 shadow-xs relative overflow-hidden shrink-0 flex items-center justify-center">
                      {card.studentImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={card.studentImage}
                          alt={card.studentNameBangla}
                          className="w-full h-full object-cover rounded"
                        />
                      ) : (
                        <span className="text-[9px] font-semibold text-gold-accent">
                          ছবি নেই
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Student Details 2-Col Grid */}
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 my-1.5 text-[11px] font-semibold px-1">
                    <div className="space-y-1">
                      <div className="flex items-center">
                        <span className="w-20 text-slate-700 shrink-0">
                          পরীক্ষার্থীর নাম:
                        </span>
                        <div className="flex-1 border-b border-dotted border-slate-400 pb-0.5 overflow-hidden">
                          <AutoScaledText
                            text={card.studentNameBangla || "—"}
                            fill="#0F172A"
                          />
                        </div>
                      </div>
                      <div className="flex items-center">
                        <span className="w-20 text-slate-700 shrink-0">
                          পিতার নাম:
                        </span>
                        <div className="flex-1 border-b border-dotted border-slate-400 pb-0.5 overflow-hidden">
                          <AutoScaledText
                            text={card.fatherNameBangla || "—"}
                            fill="#0F172A"
                          />
                        </div>
                      </div>
                      <div className="flex items-baseline">
                        <span className="w-20 text-slate-700 shrink-0">
                          উপজেলা/থানা:
                        </span>
                        <span className="font-bold text-slate-900 flex-1 border-b border-dotted border-slate-400 pb-0.5 truncate">
                          {card.upazila || "—"}
                        </span>
                      </div>
                      <div className="flex items-baseline">
                        <span className="w-20 text-slate-700 shrink-0">জেলা:</span>
                        <span className="font-bold text-slate-900 flex-1 border-b border-dotted border-slate-400 pb-0.5 truncate">
                          {card.district || "—"}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-baseline">
                        <span className="w-16 text-slate-700 shrink-0">আইডি:</span>
                        <span className="font-bold text-slate-900 flex-1 border-b border-dotted border-slate-400 pb-0.5 truncate">
                          {ld(card.studentId)}
                        </span>
                      </div>
                      <div className="flex items-baseline">
                        <span className="w-16 text-slate-700 shrink-0">
                          রোল নং:
                        </span>
                        <span className="font-bold text-slate-900 flex-1 border-b border-dotted border-slate-400 pb-0.5 truncate">
                          {ld(card.roll)}
                        </span>
                      </div>
                      <div className="flex items-baseline">
                        <span className="w-16 text-slate-700 shrink-0">
                          হল নং:
                        </span>
                        <span className="font-bold text-slate-900 flex-1 border-b border-dotted border-slate-400 pb-0.5 truncate">
                          {ld(card.hallNo)}
                        </span>
                      </div>
                      <div className="flex items-baseline">
                        <span className="w-16 text-slate-700 shrink-0">
                          আসন নং:
                        </span>
                        <span className="font-bold text-slate-900 flex-1 border-b border-dotted border-slate-400 pb-0.5 truncate">
                          {ld(card.seatNo)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Exam Routine Table */}
                  <div className="my-2">
                    <h3 className="text-center text-[11px] font-bold text-slate-900 mb-1">
                      পরীক্ষার সময়সূচি
                    </h3>
                    <div
                      className={`grid ${isMultiColumn ? "grid-cols-2 gap-2" : "grid-cols-1"} w-full`}
                    >
                      {routineColumns.map((col, colIdx) => (
                        <table
                          key={colIdx}
                          className="w-full border-collapse border border-gold-accent text-[10px] bg-voucher-bg/60"
                        >
                          <thead>
                            <tr className="bg-gold-accent/10 text-slate-900">
                              <th className="border border-gold-accent px-1 py-0.5 text-left font-bold">
                                তারিখ
                              </th>
                              <th className="border border-gold-accent px-1 py-0.5 text-left font-bold">
                                বার
                              </th>
                              <th className="border border-gold-accent px-1 py-0.5 text-left font-bold">
                                বিষয়
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {col.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={3}
                                  className="border border-gold-accent px-1 py-1 text-center text-slate-500"
                                >
                                  এই শ্রেণির পরীক্ষার রুটিন পাওয়া যায়নি
                                </td>
                              </tr>
                            ) : (
                              col.map((row, idx) => (
                                <tr key={idx}>
                                  <td className="border border-gold-accent px-1 py-0.5">
                                    {ld(row.date || "—")}
                                  </td>
                                  <td className="border border-gold-accent px-1 py-0.5">
                                    {row.day || "—"}
                                  </td>
                                  <td className="border border-gold-accent px-1 py-0.5 font-semibold">
                                    {row.subject || "—"}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      ))}
                    </div>

                    <p className="text-center text-[10px] mt-1 font-medium">
                      পরীক্ষার সময়:{" "}
                      <span className="text-rose-600 font-bold">
                        {card.examTime}
                      </span>
                    </p>
                  </div>

                  {/* Instructions */}
                  <div className="my-1.5 text-[9.5px] text-slate-800 space-y-0.5">
                    <p className="font-bold text-[10.5px] text-slate-900">
                      বিশেষ নির্দেশাবলী:
                    </p>
                    <ul className="list-disc list-inside space-y-0.5">
                      {(card.instructions || []).map((inst, i) => (
                        <li key={i} className="leading-tight">
                          {inst}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <PrintSignatures
                    controllerLabel="পরীক্ষা নিয়ন্ত্রক"
                    principalLabel="প্রিন্সিপাল / মুহতামিম"
                  />
                  <PrintSocialFooter className="mt-1 pt-1 border-t border-slate-300" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
