"use client";

import siteConfig from "@/config/siteConfig";
import Image from "next/image";
import PrintInstitutionalHeader from "@/components/shared/print/PrintInstitutionalHeader";
import { useLanguage } from "@/context/LanguageContext";
import { localizeClassName, localizeExamName } from "@/lib/resultCalculations";
import { toLocalizedDigits } from "@/lib/studentUtils";

export default function RoutinePreview({ routine }) {
  const { t, language, dir } = useLanguage();
  const ld = (v) => toLocalizedDigits(v, language);

  if (!routine) {
    return (
      <div className="p-8 text-center text-slate-500 dark:text-text-muted font-medium">
        {t("examResults.routine.noPreviewData")}
      </div>
    );
  }
  const handlePrint = () => {
    window.print();
  };

  const dateCount = routine.dates?.length || 1;

  // তারিখের সংখ্যার ওপর ভিত্তি করে ডাইনামিক ফন্ট ও প্যাডিং ক্লাস সেট করা
  const getDynamicTextSize = () => {
    if (dateCount > 12)
      return "text-[11px] print:text-[11px] print:px-0.5 print:0.5";
    if (dateCount > 8)
      return "text-[10px] print:text-[9px] px-1 py-2.5 print:px-0.5 print:py-2";
    return "text-xs print:text-[11px] px-1.5 py-3 print:px-1 print:py-2.5";
  };

  const textSizeClass = getDynamicTextSize();

  return (
    <div dir={dir} className="exam-result-card bg-white dark:bg-surface-card p-4 max-w-[1400px] mx-auto shadow-sm rounded-lg border border-slate-200 dark:border-border-soft">
      {/* Non-Printable Action Header */}
      <div className="flex justify-between items-center mb-4 print:hidden bg-slate-50 dark:bg-surface-subtle border border-slate-200 dark:border-border-soft p-4 rounded-md">
        <div>
          <h2 className="font-bold text-primary-dark dark:text-accent-soft text-lg">
            {t("examResults.routine.previewTitle")}
          </h2>
          <p className="text-xs text-slate-500 dark:text-text-muted mt-0.5">
            {t("examResults.routine.previewSubtitle")}
          </p>
        </div>
        {/* Print and Download Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 cursor-pointer bg-primary hover:bg-primary-hover dark:bg-accent dark:hover:bg-accent-hover text-white font-semibold px-5 py-2.5 rounded-md shadow-sm transition-all text-sm active:scale-95"
          >
            <span>🖨️</span> {t("examResults.common.print")}
          </button>
        </div>
      </div>

      {/* Printable Routine Layout */}
      <div
        id="printable"
        dir={dir}
        className="print-paper-sheet p-2 print:p-0 w-full mx-auto flex flex-col justify-between min-h-[90vh] print:min-h-[190mm] rounded-sm"
      >
        <div>
          {/* Header with separate Logo and Banner */}
          <PrintInstitutionalHeader
            bannerSrc={siteConfig.assets.bannerRoutine}
            containerClassName="flex items-center justify-center gap-0 mb-2 border-b-4 border-double border-gray-800 pb-1 pl-2"
            logoWrapperClassName="w-20 h-20 md:w-28 md:h-28 rounded-full overflow-hidden flex-shrink-0 bg-transparent relative flex items-center justify-center -mr-3"
            logoWidth={200}
            logoHeight={200}
            logoClassName="w-full h-full object-cover scale-[1.05] transform-gpu"
            bannerWidth={2000}
            bannerHeight={500}
            bannerClassName="w-full h-auto max-h-45 object-fill mx-auto print:max-h-25"
          />

          {/* Title Header */}
          <div className="text-center mb-3 space-y-0.5">
            <h3 className="text-xs md:text-sm font-bold text-gray-800">
              <span>{localizeExamName(routine.examTitle, language)}</span> -{" "}
              {ld((routine.gregorianYear || "").split(/[-–/]/)[0].trim())}{" "}
              {t("examResults.routine.gregorianSuffix")} /{" "}
              {ld((routine.hijriYear || "").split(/[-–/]/)[0].trim())}{" "}
              {t("examResults.routine.hijriSuffix")}
            </h3>
            <h2 className="text-xl md:text-2xl font-black text-gray-900 leading-tight">
              {t("examResults.routine.examRoutineHeading")}
            </h2>
          </div>

          {/* Table Matrix */}
          <div className="w-full overflow-hidden">
            <table className="w-full h-full border-collapse border border-gray-800 text-gray-900 table-fixed">
              <thead>
                <tr className="bg-gray-200 text-center font-bold print:bg-gray-200">
                  <th
                    className={`border border-gray-800 text-center w-[60px] md:w-[80px] ${textSizeClass}`}
                  >
                    {t("examResults.common.class")}
                  </th>
                  {routine.dates?.map((d) => (
                    <th
                      key={d.id}
                      className={`border border-gray-800 text-center ${textSizeClass}`}
                    >
                      <div className="truncate">{d.gregorian ? ld(d.gregorian) : "—"}</div>
                      <div className="mt-0.5 font-semibold text-gray-800 truncate">
                        {d.day}
                      </div>
                      <hr className="border-gray-800 my-0.5" />
                      <div className="font-bold truncate">{d.hijri ? ld(d.hijri) : "—"}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {routine.routineData?.map((row, index) => (
                  <tr key={index} className="text-center hover:bg-gray-50">
                    <td
                      className={`border border-gray-800 font-bold bg-gray-100 text-center print:bg-gray-100 ${textSizeClass}`}
                    >
                      {localizeClassName(row.class || row.jamaat, language)}
                    </td>
                    {routine.dates?.map((d) => (
                      <td
                        key={d.id}
                        className={`border border-gray-800 font-medium break-all whitespace-normal ${textSizeClass}`}
                      >
                        {row.subjects?.[d.id] || "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Note Footer */}
          <div className="mt-3 p-1.5 border-s-4 text-center border-gray-800 bg-gray-50 text-[11px] print:text-[10px] font-semibold text-gray-900 leading-snug print:bg-transparent print:p-0 print:border-none space-y-0.5">
            <p>
              {t("examResults.routine.noteBannerPrefix")}{" "}
              <span className="text-amber-600">
                {t("examResults.routine.noteBannerTime")}
              </span>{" "}
              {t("examResults.routine.noteBannerSuffix")}
            </p>
          </div>
        </div>

        {/* Principal Signature Section */}
        <div className="mt-6 pt-4 flex justify-end items-end print:mt-auto relative">
          <div className="text-center w-48">
            <Image
              src={siteConfig.assets.principalSignature}
              alt="Principal Signature"
              width={150}
              height={60}
              unoptimized
              className="absolute -top-4 right-14 h-9 w-17 object-contain mix-blend-multiply contrast-[800%] brightness-[80%] grayscale -rotate-45"
            />
            <div className="border-t border-gray-800 pt-1 font-bold text-xs text-gray-900 max-w-[100px] mx-auto">
              {t("examResults.common.principal")}
            </div>
          </div>
        </div>
      </div>

      {/* Global Printing & Page Styles */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 5mm;
          }

          body {
            background-color: var(--color-surface-card) !important;
            color: var(--color-text-body) !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          body * {
            visibility: hidden;
          }

          #printable,
          #printable * {
            visibility: visible;
          }

          #printable {
            position: absolute;
            left: 0;
            top: 0;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          table {
            width: 100% !important;
            table-layout: fixed !important;
          }

          th,
          td {
            word-break: break-word !important;
            overflow-wrap: break-word !important;
          }
        }
      `}</style>
    </div>
  );
}
