"use client";

import React, { forwardRef } from "react";
import Image from "next/image";
import siteConfig from "@/config/siteConfig";
import { formatSubjectName } from "@/lib/subjectFormatter";
import {
  calculateModelTestEarnedMark,
  formatCleanDecimal,
  formatOrdinalRank,
  getCTMarkState,
  getModelTestMarkState,
  localizeClassName,
} from "@/lib/resultCalculations";
import { toLocalizedDigits } from "@/lib/studentUtils";
import { useLanguage } from "@/context/LanguageContext";
import PrintSignatures from "@/components/print/PrintSignatures";
import PrintSocialFooter from "@/components/print/PrintSocialFooter";

export const CT_PAGE_STYLE = `
  @page {
    size: A4 landscape;
    margin: 8mm;
  }
  @media print {
    html, body {
      width: 100% !important;
      height: auto !important;
      margin: 0 !important;
      padding: 0 !important;
      background: var(--color-surface-card) !important;
      color: var(--color-text-body) !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      font-family: var(--font-family-bn) !important;
    }
    .no-print {
      display: none !important;
    }
    .ct-print-container {
      padding: 0 !important;
      margin: 0 !important;
      box-shadow: none !important;
      border: none !important;
      max-width: 100% !important;
      width: 100% !important;
      position: relative !important;
    }
    .ct-watermark-wrapper {
      position: fixed !important;
      top: 50% !important;
      left: 50% !important;
      transform: translate(-50%, -50%) !important;
      margin: 0 !important;
      z-index: 0 !important;
      opacity: 0.05 !important;
      pointer-events: none !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 420px !important;
      height: 420px !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .ct-result-table {
      width: 100% !important;
      min-width: 100% !important;
      font-size: 8.5px !important;
      border-collapse: collapse !important;
      background: transparent !important;
      page-break-inside: auto !important;
    }
    .ct-result-table thead {
      display: table-header-group !important;
    }
    .ct-result-table tfoot {
      display: table-footer-group !important;
    }
    .ct-result-table tr {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    .ct-result-table th,
    .ct-result-table td {
      border: 1px solid var(--color-text-muted) !important;
      padding: 3px 2px !important;
      text-align: center !important;
      vertical-align: middle !important;
    }
    .ct-result-table thead th {
      background-color: var(--color-primary) !important;
      color: var(--color-text-on-primary) !important;
      font-weight: 700 !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .marksheet-theme-model-test .ct-result-table thead th {
      background-color: var(--color-mt-primary) !important;
      color: var(--color-mt-badge-text) !important;
    }
    .ct-tied-row,
    .ct-tied-row td {
      background-color: var(--color-surface-tint) !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .marksheet-theme-model-test .ct-tied-row,
    .marksheet-theme-model-test .ct-tied-row td {
      background-color: var(--color-mt-surface) !important;
    }
    .ct-absent-cell {
      background-color: #FEF3C7 !important;
      color: #B45309 !important;
      font-weight: 700 !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .ct-print-page-break-avoid {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    .signature-controller,
    .signature-principal {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      image-rendering: -webkit-optimize-contrast !important;
      image-rendering: crisp-edges !important;
    }
    .ct-print-footer-container {
      margin-top: auto !important;
      display: block !important;
      width: 100% !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    .ct-print-social-info {
      display: block !important;
      visibility: visible !important;
      width: 100% !important;
      padding-top: 3px !important;
      border-top: 1px solid var(--color-border-soft) !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
  }
`;

const CTResultPrintView = forwardRef(function CTResultPrintView(
  {
    mode = "ct",
    results = [],
    selectedClass = "প্রথম",
    examType = "term1",
    year = siteConfig.academicSession.currentBn,
    allSubjectsList = [],
    ctCalculationsMap = new Map(),
    ctMeritRankMap = new Map(),
    tiedMarksSet = new Set(),
    stats = {},
    principalSignatureSrc = siteConfig.assets.principalSignature,
    controllerSignatureSrc = siteConfig.assets.controllerSignature,
  },
  ref,
) {
  const { t, language, dir } = useLanguage();
  const isModelTest = mode === "modelTest";
  const ld = (v) => toLocalizedDigits(v, language);

  const getExamLabel = (term) => {
    if (isModelTest) return t("examResults.common.modelTest");
    switch (term) {
      case "term1":
        return t("examResults.results.ctExam1");
      case "term2":
        return t("examResults.results.ctExam2");
      case "annual":
        return t("examResults.results.ctExamAnnual");
      default:
        return t("examResults.common.classTestFull");
    }
  };

  const cleanYear = (year || "").split(/[-–/]/)[0].trim();

  return (
    <div
      ref={ref}
      dir={dir}
      className={`ct-print-container print-paper-sheet ${
        isModelTest ? "marksheet-theme-model-test" : "marksheet-theme-ct"
      } bg-white p-4 w-full relative min-h-[185mm] flex flex-col justify-between font-bornomala text-slate-900`}
    >
      {/* ওয়াটারমার্ক লোগো */}
      <div className="ct-watermark-wrapper absolute inset-0 m-auto flex items-center justify-center pointer-events-none z-0 opacity-[0.05] overflow-hidden">
        <div className="w-[420px] h-[420px] rounded-full overflow-hidden flex items-center justify-center">
          <Image
            src={siteConfig.assets.logo}
            alt="Watermark Logo"
            width={420}
            height={420}
            className="w-full h-full object-cover scale-[1.08] transform-gpu"
          />
        </div>
      </div>

      <div className="relative z-10 flex-1 flex flex-col">
        {/* ১. প্রাতিষ্ঠানিক হেডার (মাদ্রাসার লোগো, ব্যানার, শিরোনাম ও মেটাডেটা) */}
        <div className="mb-2.5 border-b-2 border-slate-800 pb-2 ct-print-page-break-avoid">
          <div className="flex items-center justify-between gap-2">
            {/* বামে মাদ্রাসার লোগো */}
            <div className="w-24 h-24 rounded-full overflow-hidden flex-shrink-0 bg-transparent relative flex items-center justify-center -mr-2">
              <Image
                src={siteConfig.assets.logo}
                alt="Institution Logo"
                width={96}
                height={96}
                quality={100}
                priority
                className="w-full h-full object-cover scale-[1.08] transform-gpu"
              />
            </div>

            {/* মাঝে ব্যানার ও বিবরণ */}
            <div className="flex-1 text-center px-1">
              <Image
                src={siteConfig.assets.bannerRoutine}
                alt="Institution Banner"
                width={1600}
                height={320}
                quality={100}
                priority
                className="w-full h-auto max-h-24 object-fill mx-auto"
              />

              <div className="ms-title-badge text-xs mt-1 tracking-wide shadow-xs">
                {isModelTest
                  ? t("examResults.results.mtPrintSheetTitle")
                  : t("examResults.results.ctPrintSheetTitle")}
              </div>

              <p className="text-[10px] font-bold text-slate-700 mt-1">
                {t("examResults.common.class")}:{" "}
                <span className="font-extrabold text-slate-900">
                  {localizeClassName(selectedClass, language)}
                </span>{" "}
                | {t("examResults.common.exam")}:{" "}
                <span className="font-extrabold ms-accent-text">
                  {getExamLabel(examType)}
                </span>{" "}
                | {t("examResults.common.sessionYear")}:{" "}
                <span className="font-extrabold text-slate-900">
                  {ld(cleanYear)}
                </span>{" "}
                | {t("examResults.results.totalExaminees")}{" "}
                <span className="font-extrabold text-slate-900">
                  {ld(results.length)}
                </span>{" "}
                {t("examResults.common.personUnit")}
              </p>
            </div>

            {/* ডানে পরিচ্ছন্ন ব্যালেন্সিং তথ্য বাক্স */}
            <div className="w-24 flex-shrink-0 text-end text-[8.5px] font-semibold text-slate-700 leading-tight ms-summary-box rounded p-1.5">
              <div className="font-bold ms-accent-text border-b border-slate-300 pb-0.5 mb-0.5">
                {isModelTest
                  ? t("examResults.results.mtDetailsBox")
                  : t("examResults.results.ctDetailsBox")}
              </div>
              <div>
                {t("examResults.common.subject")}: {ld(allSubjectsList.length)}
              </div>
              <div>
                {t("examResults.common.present")}: {ld(stats.presentStudents ?? results.length)}
              </div>
              <div>
                {t("examResults.common.incomplete")}: {ld(stats.incompleteCount ?? 0)}
              </div>
              <div>
                {t("examResults.common.absent")}: {ld(stats.absentCount ?? 0)}
              </div>
            </div>
          </div>
        </div>

        {/* ২. সিটি ফলাফল টেবিল */}
        <div className="overflow-x-auto relative z-10 flex-1">
          <table className="ct-result-table w-full text-center border-collapse text-[9px] font-bornomala">
            <thead>
              <tr className="ms-grading-head">
                <th className="p-1 border border-emerald-950 font-bold w-9">
                  {t("examResults.common.roll")}
                </th>
                <th className="p-1 border border-emerald-950 font-bold w-14 font-ubuntu">
                  {t("examResults.common.id")}
                </th>
                <th className="p-1 border border-emerald-950 font-bold text-start min-w-[110px] px-2">
                  {t("examResults.common.studentName")}
                </th>

                {allSubjectsList.map((subjectName, i) => (
                  <th
                    key={i}
                    className="p-1 border border-emerald-950 font-bold text-center whitespace-nowrap min-w-[42px]"
                  >
                    {formatSubjectName(subjectName)}
                  </th>
                ))}

                <th className="p-1 border border-emerald-950 font-bold text-center whitespace-nowrap w-16">
                  {isModelTest
                    ? t("examResults.results.obtainedMarks")
                    : t("examResults.results.totalMarksCol")}
                </th>
                {isModelTest && (
                  <th className="p-1 border border-emerald-950 font-bold text-center whitespace-nowrap w-16">
                    {t("examResults.results.earnedMarks")}
                  </th>
                )}
                <th className="p-1 border border-emerald-950 font-bold text-center whitespace-nowrap w-12 font-ubuntu">
                  {t("examResults.common.average")}
                </th>
                <th className="p-1 border border-emerald-950 font-bold text-center whitespace-nowrap w-14">
                  {isModelTest
                    ? t("examResults.common.merit")
                    : t("examResults.results.ctMeritShort")}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white/95">
              {results.length === 0 ? (
                <tr>
                  <td
                    colSpan={allSubjectsList.length + (isModelTest ? 7 : 6)}
                    className="p-4 text-center text-slate-500 font-medium"
                  >
                    {isModelTest
                      ? t("examResults.results.noStudentMTFound")
                      : t("examResults.results.noStudentCTFound")}
                  </td>
                </tr>
              ) : (
                results.map((student) => {
                  const calc =
                    ctCalculationsMap.get(student.studentId) || {
                      totalCTMarks: 0,
                      averageCT: "0.00",
                      isAbsentAll: true,
                    };
                  const merit =
                    calc.isAbsentAll || calc.hasAnyAbsent
                      ? ""
                      : formatOrdinalRank(
                          ctMeritRankMap.get(student.studentId),
                          language,
                        );
                  const isTied =
                    !calc.isAbsentAll &&
                    calc.totalCTMarks > 0 &&
                    tiedMarksSet.has(calc.totalCTMarks);

                  return (
                    <tr
                      key={student.studentId}
                      className={`border-b border-slate-300 ${
                        isTied ? "ct-tied-row bg-emerald-50/60" : "bg-white"
                      }`}
                    >
                      <td className="p-1 border border-slate-400 font-bold text-slate-800 text-center font-ubuntu">
                        {student.roll ? ld(student.roll) : "-"}
                      </td>
                      <td className="p-1 border border-slate-400 font-bold text-slate-800 text-center font-ubuntu">
                        {ld(student.studentId)}
                      </td>
                      <td className="p-1 border border-slate-400 font-bold text-slate-900 text-start px-2 whitespace-nowrap">
                        {student.studentName || t("examResults.common.na")}
                      </td>

                      {allSubjectsList.map((subjName, idx) => {
                        const matchedSub = student.allSubjects?.find(
                          (s) => s.subject === subjName,
                        );
                        if (!matchedSub) {
                          return (
                            <td
                              key={idx}
                              className="p-1 border border-slate-300 text-slate-400 text-center font-ubuntu"
                            >
                              -
                            </td>
                          );
                        }

                        const ctState = isModelTest
                          ? getModelTestMarkState(matchedSub.modelTest)
                          : getCTMarkState(matchedSub[examType] || {});

                        if (ctState.status === "absent") {
                          return (
                            <td
                              key={idx}
                              className="p-1 border border-slate-400 text-center font-bold ct-absent-cell text-amber-800 bg-amber-50"
                            >
                              {t("examResults.common.absentShort")}
                            </td>
                          );
                        }

                        if (ctState.status === "empty") {
                          return (
                            <td
                              key={idx}
                              className="p-1 border border-slate-300 text-slate-400 text-center font-ubuntu"
                            >
                              -
                            </td>
                          );
                        }

                        return (
                          <td
                            key={idx}
                            className="p-1 border border-slate-400 text-center font-bold text-slate-800 font-ubuntu"
                          >
                            {ld(ctState.mark)}
                          </td>
                        );
                      })}

                      <td
                        className={`p-1 border border-slate-400 font-extrabold text-center font-ubuntu bg-slate-50/50 ${
                          calc.isAbsentAll ? "text-amber-700" : "text-slate-900"
                        }`}
                      >
                        {calc.isAbsentAll
                          ? t("examResults.common.absentShort")
                          : ld(formatCleanDecimal(calc.totalCTMarks))}
                      </td>
                      {isModelTest && (
                        <td className="p-1 border border-slate-400 font-extrabold text-center ms-accent-text font-ubuntu bg-slate-50/50">
                          {calc.isAbsentAll
                            ? "-"
                            : ld(
                                formatCleanDecimal(
                                  calculateModelTestEarnedMark(
                                    calc.totalCTMarks,
                                  ),
                                ),
                              )}
                        </td>
                      )}
                      <td className="p-1 border border-slate-400 font-bold text-center text-slate-800 font-ubuntu">
                        {calc.isAbsentAll ? "-" : ld(calc.averageCT)}
                      </td>
                      <td className="p-1 border border-slate-400 font-black text-center ms-accent-text font-ubuntu ms-merit-highlight">
                        {merit}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ৩. এক নজরে পরিসংখ্যান ও সারাংশ */}
        <div className="text-[9.5px] font-bold text-slate-800 bg-slate-100/80 rounded-md mt-1.5 py-1 px-3 flex flex-wrap items-center justify-between border border-slate-300 ct-print-page-break-avoid">
          <div className="flex items-center gap-3">
            <span>
              {t("examResults.results.totalExaminees")}{" "}
              <strong className="text-slate-900 font-extrabold font-ubuntu">
                {ld(results.length)}
              </strong>{" "}
              {t("examResults.common.personUnit")}
            </span>
            <span>•</span>
            <span>
              {t("examResults.common.present")}:{" "}
              <strong className="text-emerald-700 font-extrabold font-ubuntu">
                {ld(stats.presentStudents ?? results.length)}
              </strong>{" "}
              {t("examResults.common.personUnit")}
            </span>
            <span>•</span>
            <span>
              {t("examResults.common.incomplete")}:{" "}
              <strong className="text-amber-600 font-extrabold font-ubuntu">
                {ld(stats.incompleteCount ?? 0)}
              </strong>{" "}
              {t("examResults.common.personUnit")}
            </span>
            <span>•</span>
            <span>
              {t("examResults.common.absent")}:{" "}
              <strong className="text-amber-700 font-extrabold font-ubuntu">
                {ld(stats.absentCount ?? 0)}
              </strong>{" "}
              {t("examResults.common.personUnit")}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span>
              {isModelTest
                ? t("examResults.results.highestMTMark")
                : t("examResults.results.highestCTMark")}{" "}
              <strong className="ms-accent-text font-black font-ubuntu">
                {stats.highestMarks !== undefined
                  ? ld(formatCleanDecimal(stats.highestMarks))
                  : "-"}
              </strong>
            </span>
            <span>•</span>
            <span>
              {t("examResults.results.classAverage")}{" "}
              <strong className="text-slate-900 font-extrabold font-ubuntu">
                {stats.classAverage !== undefined ? ld(stats.classAverage) : "-"}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* ৪. প্রাতিষ্ঠানিক স্বাক্ষর ও সোশ্যাল ফুটার */}
      <div className="mt-3 pt-2 ct-print-page-break-avoid relative z-10 ct-print-footer-container">
        <PrintSignatures
          variant="large"
          controllerSignatureSrc={controllerSignatureSrc}
          principalSignatureSrc={principalSignatureSrc}
          controllerLabel={t("examResults.common.controller")}
          principalLabel={t("examResults.common.principal")}
          className="flex justify-between items-end px-8 mb-4"
        />

        <PrintSocialFooter
          language={language}
          className="relative z-10 pt-2 border-t border-slate-300 ct-print-social-info"
          innerClassName="flex flex-wrap justify-center items-center gap-x-3 gap-y-0.5 text-[8px] font-semibold text-slate-800"
        />
      </div>
    </div>
  );
});

export default CTResultPrintView;
