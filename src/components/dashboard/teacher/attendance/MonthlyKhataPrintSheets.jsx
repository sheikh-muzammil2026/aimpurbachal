"use client";

import React from "react";
import siteConfig from "@/config/siteConfig";
import { toBengaliNumber, formatMonthBangla } from "@/lib/attendance-config";

/**
 * Pure Black & White A4 Landscape print stylesheet passed to react-to-print.
 * Margin: 6mm -> Printable Area: 285mm x 198mm (all 31 rows + header + footer fit on 1 page).
 */
export const KHATA_PRINT_PAGE_STYLE = `
  @page {
    size: A4 landscape;
    margin: 6mm;
  }
  @media print {
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: var(--color-surface-card) !important;
      color: var(--color-text-body) !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      font-family: var(--font-family-bn) !important;
    }
    .khata-page {
      width: 285mm !important;
      height: 196mm !important;
      margin: 0 !important;
      padding: 0 !important;
      box-shadow: none !important;
      border: none !important;
      background: var(--color-surface-card) !important;
      color: var(--color-text-body) !important;
      page-break-after: always !important;
      break-after: page !important;
      overflow: hidden !important;
    }
    .khata-page:last-child {
      page-break-after: auto !important;
      break-after: auto !important;
    }
    .khata-table,
    .khata-table th,
    .khata-table td {
      border-color: var(--color-text-body) !important;
      background: var(--color-surface-card) !important;
      color: var(--color-text-body) !important;
    }
  }
`;

const DAYS_31 = Array.from({ length: 31 }, (_, i) => i + 1);

/**
 * Formats ISO timestamp in Asia/Dhaka as compact 12h time (e.g. "08:35 AM" -> "08:35")
 * or 24h HH:MM using Ubuntu Sans for crisp print legibility.
 */
function formatPrintTime(isoString) {
  if (!isoString) return "";
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: siteConfig.campus.timezone || "Asia/Dhaka",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(isoString));
  } catch {
    return "";
  }
}

function buildDayMap(days = []) {
  const map = new Map();
  days.forEach((d) => map.set(d.day, d));
  return map;
}

/**
 * Renders pure B&W status text + distinct geometric shape.
 * Absent uses heavy bold + ✖ + underline/box emphasis.
 */
function StatusDisplay({ status, leaveAppNo = "", isShort = false }) {
  const s = String(status || "").toUpperCase();

  if (s === "PRESENT") {
    return (
      <span style={{ fontWeight: 700, color: "var(--color-text-body)" }}>
        {isShort ? "■ উপস্থিত" : "■ উপস্থিত"}
      </span>
    );
  }

  if (s === "LATE") {
    return (
      <span style={{ fontWeight: 800, color: "var(--color-text-body)" }}>
        ▲ বিলম্বিত
      </span>
    );
  }

  if (s === "LEAVE") {
    return (
      <span style={{ fontWeight: 700, color: "var(--color-text-body)" }}>
        ● ছুটি{!isShort && leaveAppNo ? ` (${leaveAppNo})` : ""}
      </span>
    );
  }

  if (s === "OFF_DAY") {
    return (
      <span style={{ fontWeight: 700, color: "var(--color-text-body)" }}>
        — বন্ধ
      </span>
    );
  }

  if (s === "ABSENT") {
    return (
      <span
        style={{
          fontWeight: 900,
          color: "var(--color-text-body)",
          textDecoration: "underline",
          letterSpacing: "0.1px",
        }}
      >
        ✖ অনুপস্থিত
      </span>
    );
  }

  if (s === "OFF") {
    return (
      <span style={{ fontWeight: 700, color: "var(--color-text-body)" }}>
        — (শুক্রবার বন্ধ)
      </span>
    );
  }

  return null;
}

/**
 * Shared Institutional Header (printed once at the top of each A4 Landscape sheet)
 */
function KhataPageHeader({ title, formattedMonth, legendText }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-end",
        borderBottom: "2px solid var(--color-text-body)",
        paddingBottom: "1.5mm",
        marginBottom: "1.5mm",
        color: "var(--color-text-body)",
        background: "var(--color-surface-card)",
      }}
    >
      <div>
        <div
          style={{
            fontSize: "13px",
            fontWeight: 900,
            lineHeight: 1.15,
            fontFamily: "var(--font-family-bn)",
          }}
        >
          {siteConfig.name.bn}
        </div>
        <div
          style={{
            fontSize: "8.5px",
            fontWeight: 600,
            lineHeight: 1.2,
          }}
        >
          {siteConfig.address.bn}
        </div>
      </div>

      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: "11px", fontWeight: 900, lineHeight: 1.15 }}>
          {title}
        </div>
        <div style={{ fontSize: "9px", fontWeight: 800, marginTop: "0.5mm" }}>
          মাস: {formattedMonth}
        </div>
      </div>

      <div
        style={{
          textAlign: "right",
          fontSize: "8px",
          fontWeight: 700,
          lineHeight: 1.25,
        }}
      >
        <div
          style={{
            border: "1px solid var(--color-text-body)",
            padding: "1px 5px",
            display: "inline-block",
          }}
        >
          {legendText}
        </div>
      </div>
    </div>
  );
}

/**
 * ============================================================================
 * 1. NON-RESIDENTIAL TEACHERS PRINT LAYOUT
 *    - 2 Teachers Side-by-Side per A4 Landscape Page (Dates 1-31 as Vertical Rows)
 *    - Shared Left `তারিখ` Column + Teacher 1 (6 Cols) + Teacher 2 (6 Cols)
 *    - Blank second teacher grid automatically rendered if odd teacher count
 * ============================================================================
 */
export function NonResidentialKhataReport({ teachers = [], monthStr = "" }) {
  const formattedMonth = formatMonthBangla(monthStr, true);

  if (!teachers || teachers.length === 0) {
    return (
      <div className="p-8 text-center text-sm font-bold text-black bg-white">
        এই মাসে কোনো অনাবাসিক শিক্ষকের তথ্য পাওয়া যায়নি।
      </div>
    );
  }

  const pairs = [];
  for (let i = 0; i < teachers.length; i += 2) {
    pairs.push([teachers[i], teachers[i + 1] || null]);
  }

  const baseCell = {
    border: "1px solid var(--color-text-body)",
    padding: "0.5px 2px",
    textAlign: "center",
    verticalAlign: "middle",
    color: "var(--color-text-body)",
    background: "var(--color-surface-card)",
    fontSize: "9px",
    lineHeight: 1.05,
    height: "4.55mm",
    maxHeight: "4.65mm",
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
    boxSizing: "border-box",
  };

  const thCell = {
    ...baseCell,
    fontWeight: 900,
    fontSize: "8.5px",
    height: "5.5mm",
    whiteSpace: "normal",
    lineHeight: 1.08,
    padding: "1px 2px",
  };

  const renderTeacherHeaderBox = (teacher, isRightHalf) => (
    <th
      colSpan={6}
      style={{
        border: "1px solid var(--color-text-body)",
        borderLeft: isRightHalf ? "2px solid var(--color-text-body)" : "2px solid var(--color-text-body)",
        padding: "1.5px 4px",
        textAlign: "left",
        verticalAlign: "middle",
        color: "var(--color-text-body)",
        background: "var(--color-surface-card)",
        fontSize: "9px",
        lineHeight: 1.15,
        height: "6.5mm",
      }}
    >
      {teacher ? (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "3mm",
          }}
        >
          <span style={{ fontWeight: 900, fontSize: "9.5px" }}>
            নাম: {teacher.teacherName}
          </span>
          <span style={{ fontWeight: 700 }}>
            পদবি: {teacher.designation || teacher.podobi}
          </span>
          <span
            style={{
              fontFamily: "var(--font-family-en)",
              fontWeight: 700,
              fontSize: "8.5px",
            }}
          >
            আইডি: {teacher.teacherId}
          </span>
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontWeight: 700,
            fontSize: "8.5px",
          }}
        >
          <span>নাম: _______________________</span>
          <span>পদবি: ______________</span>
          <span>আইডি: ________</span>
        </div>
      )}
    </th>
  );

  const renderSixColumnsHeader = (prefix) => (
    <>
      <th
        key={`${prefix}-in`}
        style={{ ...thCell, width: "16mm", borderLeft: "2px solid var(--color-text-body)" }}
      >
        আগমন
      </th>
      <th key={`${prefix}-late`} style={{ ...thCell, width: "24mm" }}>
        বিলম্বের কারণ
      </th>
      <th key={`${prefix}-out`} style={{ ...thCell, width: "16mm" }}>
        প্রস্থান
      </th>
      <th key={`${prefix}-early`} style={{ ...thCell, width: "24mm" }}>
        সভার পূর্বে প্রস্থান কারণ
      </th>
      <th key={`${prefix}-sig`} style={{ ...thCell, width: "32mm" }}>
        স্বাক্ষর / অবস্থা
      </th>
      <th key={`${prefix}-rem`} style={{ ...thCell, width: "26mm" }}>
        মন্তব্য
      </th>
    </>
  );

  const renderTeacherDayCells = (teacher, dayNum, dayMap, keyPrefix) => {
    if (!teacher) {
      return (
        <>
          <td key={`${keyPrefix}-1`} style={{ ...baseCell, borderLeft: "2px solid var(--color-text-body)" }} />
          <td key={`${keyPrefix}-2`} style={baseCell} />
          <td key={`${keyPrefix}-3`} style={baseCell} />
          <td key={`${keyPrefix}-4`} style={baseCell} />
          <td key={`${keyPrefix}-5`} style={baseCell} />
          <td key={`${keyPrefix}-6`} style={baseCell} />
        </>
      );
    }

    const rec = dayMap.get(dayNum);
    if (!rec || rec.status === "FUTURE") {
      return (
        <>
          <td key={`${keyPrefix}-1`} style={{ ...baseCell, borderLeft: "2px solid var(--color-text-body)" }} />
          <td key={`${keyPrefix}-2`} style={baseCell} />
          <td key={`${keyPrefix}-3`} style={baseCell} />
          <td key={`${keyPrefix}-4`} style={baseCell} />
          <td key={`${keyPrefix}-5`} style={baseCell} />
          <td key={`${keyPrefix}-6`} style={baseCell} />
        </>
      );
    }

    const isAbsent = rec.status === "ABSENT";
    const isOff = rec.status === "OFF_DAY";
    const isLeave = rec.status === "LEAVE";
    const isLate = rec.status === "LATE";

    const absentCellEmphasis = isAbsent
      ? {
          border: "2px solid var(--color-text-body)",
          fontWeight: 900,
        }
      : {};

    const checkInDisplay = rec.checkInTime
      ? formatPrintTime(rec.checkInTime)
      : isAbsent
        ? "✖"
        : isOff
          ? "—"
          : isLeave
            ? "●"
            : "";

    const checkOutDisplay = rec.checkOutTime
      ? formatPrintTime(rec.checkOutTime)
      : "";

    const remarkText = isOff
      ? rec.offDayTitle || "বন্ধ"
      : rec.leaveApplicationNo
        ? `আবেদন: ${rec.leaveApplicationNo}`
        : rec.remarks || "";

    return (
      <>
        {/* 1. আগমন */}
        <td
          key={`${keyPrefix}-in`}
          style={{
            ...baseCell,
            borderLeft: "2px solid var(--color-text-body)",
            fontFamily: rec.checkInTime
              ? '"Ubuntu Sans", sans-serif'
              : '"Bornomala", sans-serif',
            fontSize: rec.checkInTime ? "8.5px" : "9px",
            fontWeight: isAbsent || isLate ? 900 : 600,
          }}
        >
          {checkInDisplay}
        </td>

        {/* 2. বিলম্বের কারণ */}
        <td
          key={`${keyPrefix}-late`}
          style={{
            ...baseCell,
            textAlign: "left",
            padding: "0.5px 3px",
            fontSize: "8.5px",
          }}
          title={rec.checkInComment || ""}
        >
          {rec.checkInComment || ""}
        </td>

        {/* 3. প্রস্থান */}
        <td
          key={`${keyPrefix}-out`}
          style={{
            ...baseCell,
            fontFamily: "var(--font-family-en)",
            fontSize: "8.5px",
            fontWeight: rec.checkOutStatus === "Early" ? 900 : 600,
          }}
        >
          {checkOutDisplay}
        </td>

        {/* 4. সভার পূর্বে প্রস্থান কারণ */}
        <td
          key={`${keyPrefix}-early`}
          style={{
            ...baseCell,
            textAlign: "left",
            padding: "0.5px 3px",
            fontSize: "8.5px",
          }}
          title={rec.checkOutComment || ""}
        >
          {rec.checkOutComment || ""}
        </td>

        {/* 5. স্বাক্ষর / অবস্থা */}
        <td
          key={`${keyPrefix}-status`}
          style={{
            ...baseCell,
            fontSize: "8.5px",
            ...absentCellEmphasis,
          }}
        >
          <StatusDisplay
            status={rec.status}
            leaveAppNo={rec.leaveApplicationNo}
          />
        </td>

        {/* 6. মন্তব্য */}
        <td
          key={`${keyPrefix}-rem`}
          style={{
            ...baseCell,
            textAlign: "left",
            padding: "0.5px 3px",
            fontSize: "8.5px",
            fontWeight: isLeave || isAbsent ? 700 : 500,
          }}
          title={remarkText}
        >
          {remarkText}
        </td>
      </>
    );
  };

  const renderTeacherSummaryCell = (teacher) => {
    const sum = teacher?.summary || null;
    return (
      <td
        colSpan={6}
        style={{
          border: "1px solid var(--color-text-body)",
          borderLeft: "2px solid var(--color-text-body)",
          borderTop: "2px solid var(--color-text-body)",
          padding: "1.5px 4px",
          textAlign: "left",
          verticalAlign: "middle",
          fontSize: "8.5px",
          fontWeight: 700,
          color: "var(--color-text-body)",
          background: "var(--color-surface-card)",
          height: "6mm",
        }}
      >
        {teacher && sum ? (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "nowrap",
              gap: "2mm",
            }}
          >
            <span>কার্যদিবস: {toBengaliNumber(sum.totalWorkingDays ?? 0)}</span>
            <span>■ উপস্থিত: {toBengaliNumber(sum.presentDays ?? 0)}</span>
            <span>▲ বিলম্বিত: {toBengaliNumber(sum.lateDays ?? 0)}</span>
            <span>● ছুটি: {toBengaliNumber(sum.approvedLeaveDays ?? 0)}</span>
            <span
              style={{
                fontWeight: 900,
                border: "1.5px solid var(--color-text-body)",
                padding: "0 3px",
              }}
            >
              ✖ অনুপস্থিত: {toBengaliNumber(sum.unapprovedAbsentDays ?? 0)}
            </span>
            <span>— বন্ধ: {toBengaliNumber(sum.offDaysCount ?? 0)}</span>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "2mm",
            }}
          >
            <span>কার্যদিবস: ___</span>
            <span>উপস্থিত: ___</span>
            <span>বিলম্বিত: ___</span>
            <span>ছুটি: ___</span>
            <span style={{ fontWeight: 900 }}>অনুপস্থিত: ___</span>
            <span>বন্ধ: ___</span>
          </div>
        )}
      </td>
    );
  };

  return (
    <div style={{ background: "var(--color-surface-card)", color: "var(--color-text-body)" }}>
      {pairs.map(([teacher1, teacher2], pageIdx) => {
        const dayMap1 = teacher1 ? buildDayMap(teacher1.days) : new Map();
        const dayMap2 = teacher2 ? buildDayMap(teacher2.days) : new Map();

        return (
          <div
            key={`nr-khata-page-${pageIdx}`}
            className="khata-page"
            style={{
              width: "285mm",
              height: "196mm",
              margin: "0 auto 14px auto",
              padding: "2mm",
              background: "var(--color-surface-card)",
              color: "var(--color-text-body)",
              border: "1px solid var(--color-text-body)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxSizing: "border-box",
              fontFamily: "var(--font-family-bn)",
            }}
          >
            <div>
              <KhataPageHeader
                title="মাসিক শিক্ষক হাজিরা রেজিস্টার (অনাবাসিক)"
                formattedMonth={formattedMonth}
                legendText="■ উপস্থিত | ▲ বিলম্বিত | ● ছুটি | — বন্ধ | ✖ অনুপস্থিত"
              />

              {/* Side-by-Side 2-Teacher Vertical Dates Khata Table */}
              <table
                className="khata-table"
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  tableLayout: "fixed",
                }}
              >
                <thead>
                  {/* Row 1: Shared Date Header + Teacher 1 & Teacher 2 Info Boxes */}
                  <tr>
                    <th
                      rowSpan={2}
                      style={{
                        ...thCell,
                        width: "9mm",
                        fontSize: "9px",
                        fontWeight: 900,
                      }}
                    >
                      তারিখ
                    </th>
                    {renderTeacherHeaderBox(teacher1, false)}
                    {renderTeacherHeaderBox(teacher2, true)}
                  </tr>

                  {/* Row 2: 6 Exact Khata Columns per Teacher */}
                  <tr>
                    {renderSixColumnsHeader("t1")}
                    {renderSixColumnsHeader("t2")}
                  </tr>
                </thead>

                <tbody>
                  {DAYS_31.map((dayNum) => {
                    const refDay = dayMap1.get(dayNum) || dayMap2.get(dayNum);
                    const isFri = Boolean(refDay?.isFriday);

                    return (
                      <tr key={`nr-day-${dayNum}`}>
                        <td
                          style={{
                            ...baseCell,
                            fontWeight: 900,
                            fontSize: "9px",
                            textDecoration: isFri ? "underline" : "none",
                          }}
                        >
                          {toBengaliNumber(dayNum)}
                        </td>
                        {renderTeacherDayCells(
                          teacher1,
                          dayNum,
                          dayMap1,
                          `t1-d${dayNum}`
                        )}
                        {renderTeacherDayCells(
                          teacher2,
                          dayNum,
                          dayMap2,
                          `t2-d${dayNum}`
                        )}
                      </tr>
                    );
                  })}

                  {/* Bottom Summary Row (মোট) */}
                  <tr>
                    <td
                      style={{
                        ...baseCell,
                        borderTop: "2px solid var(--color-text-body)",
                        fontWeight: 900,
                        fontSize: "9px",
                        height: "6mm",
                      }}
                    >
                      মোট
                    </td>
                    {renderTeacherSummaryCell(teacher1)}
                    {renderTeacherSummaryCell(teacher2)}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Bottom Dual Sign-off Footer */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "9mm 1fr 1fr",
                alignItems: "flex-end",
                paddingTop: "4mm",
                fontSize: "9px",
                fontWeight: 800,
                color: "var(--color-text-body)",
              }}
            >
              <div />
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-around",
                  paddingRight: "4mm",
                }}
              >
                <span style={{ borderTop: "1px solid var(--color-text-body)", paddingTop: "1mm", minWidth: "38mm", textAlign: "center" }}>
                  শিক্ষকের স্বাক্ষর
                </span>
                <span style={{ borderTop: "1px solid var(--color-text-body)", paddingTop: "1mm", minWidth: "38mm", textAlign: "center" }}>
                  {siteConfig.roles.principal}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-around",
                  paddingLeft: "4mm",
                }}
              >
                <span style={{ borderTop: "1px solid var(--color-text-body)", paddingTop: "1mm", minWidth: "38mm", textAlign: "center" }}>
                  শিক্ষকের স্বাক্ষর
                </span>
                <span style={{ borderTop: "1px solid var(--color-text-body)", paddingTop: "1mm", minWidth: "38mm", textAlign: "center" }}>
                  {siteConfig.roles.principal}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * ============================================================================
 * 2. RESIDENTIAL & HIFZ TEACHERS PRINT LAYOUT
 *    - 1 Teacher per Full A4 Landscape Page (Dates 1-31 as Vertical Rows)
 *    - 3 Term Column Groups across the Page:
 *        Group 1 (Morning): আগমন | বিলম্বের কারণ | প্রস্থান | অবস্থা
 *        Group 2 (Noon):    আগমন | প্রস্থান | অবস্থা (Friday: — (শুক্রবার বন্ধ))
 *        Group 3 (Evening): আগমন | বিলম্বের কারণ | প্রস্থান | অবস্থা
 *      + Far Right `মন্তব্য` Column
 * ============================================================================
 */
export function ResidentialKhataReport({ teachers = [], monthStr = "" }) {
  const formattedMonth = formatMonthBangla(monthStr, true);

  if (!teachers || teachers.length === 0) {
    return (
      <div className="p-8 text-center text-sm font-bold text-black bg-white">
        এই মাসে কোনো আবাসিক বা হিফজ শিক্ষকের তথ্য পাওয়া যায়নি।
      </div>
    );
  }

  const baseCell = {
    border: "1px solid var(--color-text-body)",
    padding: "0.5px 2px",
    textAlign: "center",
    verticalAlign: "middle",
    color: "var(--color-text-body)",
    background: "var(--color-surface-card)",
    fontSize: "9px",
    lineHeight: 1.05,
    height: "4.4mm",
    maxHeight: "4.5mm",
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
    boxSizing: "border-box",
  };

  const thCell = {
    ...baseCell,
    fontWeight: 900,
    fontSize: "8.5px",
    height: "5.2mm",
    whiteSpace: "normal",
    lineHeight: 1.05,
    padding: "1px 2px",
  };

  const renderShiftCells = (shiftObj, dayRec, includeReason, isGroupStart) => {
    const startBorder = isGroupStart ? { borderLeft: "2px solid var(--color-text-body)" } : {};

    if (!dayRec || dayRec.status === "FUTURE") {
      return (
        <>
          <td style={{ ...baseCell, ...startBorder }} />
          {includeReason && <td style={baseCell} />}
          <td style={baseCell} />
          <td style={baseCell} />
        </>
      );
    }

    const st = shiftObj?.status || dayRec.status;
    const isAbsent = st === "ABSENT";
    const isLate = st === "LATE";
    const isOff = st === "OFF_DAY";
    const isLeave = st === "LEAVE";

    const inDisplay = shiftObj?.checkInTime
      ? formatPrintTime(shiftObj.checkInTime)
      : isAbsent
        ? "✖"
        : isOff
          ? "—"
          : isLeave
            ? "●"
            : "";

    const outDisplay = shiftObj?.checkOutTime
      ? formatPrintTime(shiftObj.checkOutTime)
      : "";

    const reasonText =
      shiftObj?.checkInComment || shiftObj?.checkOutComment || "";

    return (
      <>
        <td
          style={{
            ...baseCell,
            ...startBorder,
            fontFamily: shiftObj?.checkInTime
              ? '"Ubuntu Sans", sans-serif'
              : '"Bornomala", sans-serif',
            fontSize: shiftObj?.checkInTime ? "8.5px" : "9px",
            fontWeight: isAbsent || isLate ? 900 : 600,
          }}
        >
          {inDisplay}
        </td>

        {includeReason && (
          <td
            style={{
              ...baseCell,
              textAlign: "left",
              padding: "0.5px 3px",
              fontSize: "8.5px",
            }}
            title={reasonText}
          >
            {reasonText}
          </td>
        )}

        <td
          style={{
            ...baseCell,
            fontFamily: "var(--font-family-en)",
            fontSize: "8.5px",
            fontWeight: shiftObj?.checkOutStatus === "Early" ? 900 : 600,
          }}
        >
          {outDisplay}
        </td>

        <td
          style={{
            ...baseCell,
            fontSize: "8.5px",
            ...(isAbsent
              ? { border: "2px solid var(--color-text-body)", fontWeight: 900 }
              : {}),
          }}
        >
          <StatusDisplay
            status={st}
            leaveAppNo={dayRec.leaveApplicationNo}
            isShort
          />
        </td>
      </>
    );
  };

  return (
    <div style={{ background: "var(--color-surface-card)", color: "var(--color-text-body)" }}>
      {teachers.map((teacher, pageIdx) => {
        const dayMap = buildDayMap(teacher.days);
        const sum = teacher.summary || {};

        return (
          <div
            key={`res-khata-page-${teacher.teacherId || pageIdx}`}
            className="khata-page"
            style={{
              width: "285mm",
              height: "196mm",
              margin: "0 auto 14px auto",
              padding: "2mm",
              background: "var(--color-surface-card)",
              color: "var(--color-text-body)",
              border: "1px solid var(--color-text-body)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxSizing: "border-box",
              fontFamily: "var(--font-family-bn)",
            }}
          >
            <div>
              <KhataPageHeader
                title="মাসিক শিক্ষক হাজিরা রেজিস্টার (আবাসিক)"
                formattedMonth={formattedMonth}
                legendText="■ উপস্থিত | ▲ বিলম্বিত | ● ছুটি | — বন্ধ | ✖ অনুপস্থিত"
              />

              {/* Teacher Identity Strip */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  border: "1.5px solid var(--color-text-body)",
                  padding: "1.2mm 3mm",
                  marginBottom: "1.5mm",
                  fontSize: "9.5px",
                  fontWeight: 700,
                  background: "var(--color-surface-card)",
                  color: "var(--color-text-body)",
                }}
              >
                <span>
                  নাম:{" "}
                  <strong style={{ fontWeight: 900, fontSize: "10.5px" }}>
                    {teacher.teacherName}
                  </strong>
                </span>
                <span>
                  পদবি:{" "}
                  <strong style={{ fontWeight: 900 }}>
                    {teacher.designation || teacher.podobi}
                  </strong>
                </span>
                <span style={{ fontFamily: "var(--font-family-en)" }}>
                  আইডি: <strong style={{ fontWeight: 900 }}>{teacher.teacherId}</strong>
                </span>
                <span>
                  বিভাগ:{" "}
                  <strong style={{ fontWeight: 900 }}>
                    {teacher.teacherTypeLabelBn || "আবাসিক"}
                  </strong>
                </span>
              </div>

              {/* Vertical 1-31 Dates with 3 Term Column Groups */}
              <table
                className="khata-table"
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  tableLayout: "fixed",
                }}
              >
                <thead>
                  <tr>
                    <th
                      rowSpan={2}
                      style={{ ...thCell, width: "9mm", fontSize: "9px" }}
                    >
                      তারিখ
                    </th>
                    <th
                      colSpan={4}
                      style={{
                        ...thCell,
                        borderLeft: "2px solid var(--color-text-body)",
                        fontSize: "9px",
                      }}
                    >
                      ১ম টার্ম (সকাল / Morning)
                    </th>
                    <th
                      colSpan={3}
                      style={{
                        ...thCell,
                        borderLeft: "2px solid var(--color-text-body)",
                        fontSize: "9px",
                      }}
                    >
                      ২য় টার্ম (দুপুর / Noon)
                    </th>
                    <th
                      colSpan={4}
                      style={{
                        ...thCell,
                        borderLeft: "2px solid var(--color-text-body)",
                        fontSize: "9px",
                      }}
                    >
                      ৩য় টার্ম (সন্ধ্যা/রাত / Evening)
                    </th>
                    <th
                      rowSpan={2}
                      style={{
                        ...thCell,
                        width: "40mm",
                        borderLeft: "2px solid var(--color-text-body)",
                        fontSize: "9px",
                      }}
                    >
                      মন্তব্য
                    </th>
                  </tr>

                  <tr>
                    {/* Group 1: Morning (84mm) */}
                    <th style={{ ...thCell, width: "16mm", borderLeft: "2px solid var(--color-text-body)" }}>
                      আগমন
                    </th>
                    <th style={{ ...thCell, width: "24mm" }}>বিলম্বের কারণ</th>
                    <th style={{ ...thCell, width: "16mm" }}>প্রস্থান</th>
                    <th style={{ ...thCell, width: "28mm" }}>অবস্থা</th>

                    {/* Group 2: Noon (68mm) */}
                    <th style={{ ...thCell, width: "18mm", borderLeft: "2px solid var(--color-text-body)" }}>
                      আগমন
                    </th>
                    <th style={{ ...thCell, width: "18mm" }}>প্রস্থান</th>
                    <th style={{ ...thCell, width: "32mm" }}>অবস্থা</th>

                    {/* Group 3: Evening (84mm) */}
                    <th style={{ ...thCell, width: "16mm", borderLeft: "2px solid var(--color-text-body)" }}>
                      আগমন
                    </th>
                    <th style={{ ...thCell, width: "24mm" }}>বিলম্বের কারণ</th>
                    <th style={{ ...thCell, width: "16mm" }}>প্রস্থান</th>
                    <th style={{ ...thCell, width: "28mm" }}>অবস্থা</th>
                  </tr>
                </thead>

                <tbody>
                  {DAYS_31.map((dayNum) => {
                    const rec = dayMap.get(dayNum);
                    const isFri = Boolean(rec?.isFriday);
                    const sh1 = rec?.shifts?.shift1 || null;
                    const sh2 = rec?.shifts?.shift2 || null;
                    const sh3 = rec?.shifts?.shift3 || null;
                    const isTerm2FridayOff =
                      Boolean(sh2?.disabled) || isFri;

                    const dailyRemark =
                      !rec || rec.status === "FUTURE"
                        ? ""
                        : rec.status === "OFF_DAY"
                          ? rec.offDayTitle || "প্রতিষ্ঠানিক বন্ধ"
                          : rec.leaveApplicationNo
                            ? `আবেদন: ${rec.leaveApplicationNo}${
                                rec.remarks ? ` (${rec.remarks})` : ""
                              }`
                            : rec.remarks || "";

                    return (
                      <tr key={`res-day-${dayNum}`}>
                        {/* Date Cell */}
                        <td
                          style={{
                            ...baseCell,
                            fontWeight: 900,
                            fontSize: "9px",
                            textDecoration: isFri ? "underline" : "none",
                          }}
                        >
                          {toBengaliNumber(dayNum)}
                        </td>

                        {/* Group 1: Morning */}
                        {renderShiftCells(sh1, rec, true, true)}

                        {/* Group 2: Noon (On Friday: clearly marked — (শুক্রবার বন্ধ)) */}
                        {isTerm2FridayOff ? (
                          <td
                            colSpan={3}
                            style={{
                              ...baseCell,
                              borderLeft: "2px solid var(--color-text-body)",
                              fontWeight: 800,
                              fontSize: "8.5px",
                              letterSpacing: "0.2px",
                            }}
                          >
                            — (শুক্রবার বন্ধ)
                          </td>
                        ) : (
                          renderShiftCells(sh2, rec, false, true)
                        )}

                        {/* Group 3: Evening */}
                        {renderShiftCells(sh3, rec, true, true)}

                        {/* Far Right: Remarks */}
                        <td
                          style={{
                            ...baseCell,
                            borderLeft: "2px solid var(--color-text-body)",
                            textAlign: "left",
                            padding: "0.5px 3px",
                            fontSize: "8.5px",
                            fontWeight:
                              rec?.status === "LEAVE" || rec?.status === "ABSENT"
                                ? 700
                                : 500,
                          }}
                          title={dailyRemark}
                        >
                          {dailyRemark}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Bottom Totals Row (মোট) */}
                  <tr>
                    <td
                      style={{
                        ...baseCell,
                        borderTop: "2px solid var(--color-text-body)",
                        fontWeight: 900,
                        fontSize: "9px",
                        height: "6mm",
                      }}
                    >
                      মোট
                    </td>
                    <td
                      colSpan={12}
                      style={{
                        border: "1px solid var(--color-text-body)",
                        borderLeft: "2px solid var(--color-text-body)",
                        borderTop: "2px solid var(--color-text-body)",
                        padding: "1.5px 6px",
                        fontSize: "9px",
                        fontWeight: 700,
                        color: "var(--color-text-body)",
                        background: "var(--color-surface-card)",
                        height: "6mm",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "4mm",
                        }}
                      >
                        <span>
                          মোট কার্যদিবস: {toBengaliNumber(sum.totalWorkingDays ?? 0)} দিন
                        </span>
                        <span>
                          ■ উপস্থিত: {toBengaliNumber(sum.presentDays ?? 0)} দিন
                        </span>
                        <span>
                          ▲ বিলম্বিত: {toBengaliNumber(sum.lateDays ?? 0)} দিন
                        </span>
                        <span>
                          ● অনুমোদিত ছুটি: {toBengaliNumber(sum.approvedLeaveDays ?? 0)} দিন
                        </span>
                        <span
                          style={{
                            fontWeight: 900,
                            border: "2px solid var(--color-text-body)",
                            padding: "0 5px",
                          }}
                        >
                          ✖ অনুপস্থিত: {toBengaliNumber(sum.unapprovedAbsentDays ?? 0)} দিন
                        </span>
                        <span>
                          — বন্ধ: {toBengaliNumber(sum.offDaysCount ?? 0)} দিন
                        </span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Bottom Signature Footer */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                paddingTop: "4mm",
                paddingLeft: "10mm",
                paddingRight: "10mm",
                fontSize: "9px",
                fontWeight: 800,
                color: "var(--color-text-body)",
              }}
            >
              <span
                style={{
                  borderTop: "1px solid var(--color-text-body)",
                  paddingTop: "1mm",
                  minWidth: "48mm",
                  textAlign: "center",
                }}
              >
                শিক্ষকের স্বাক্ষর
              </span>
              <span
                style={{
                  borderTop: "1px solid var(--color-text-body)",
                  paddingTop: "1mm",
                  minWidth: "48mm",
                  textAlign: "center",
                }}
              >
                {siteConfig.roles.preparer}
              </span>
              <span
                style={{
                  borderTop: "1px solid var(--color-text-body)",
                  paddingTop: "1mm",
                  minWidth: "48mm",
                  textAlign: "center",
                }}
              >
                {siteConfig.roles.principal}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
