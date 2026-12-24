"use client";

import React from "react";
import PrintInstitutionalHeader from "@/components/print/PrintInstitutionalHeader";
import PrintSocialFooter from "@/components/print/PrintSocialFooter";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const toBn = (val) =>
  String(val ?? "").replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)] || d);

const formatTaka = (amount) => {
  const num = Number(amount) || 0;
  return `৳ ${toBn(num.toLocaleString("en-IN"))}`;
};

const BANGLA_MONTHS = {
  "01": "জানুয়ারি",
  "02": "ফেব্রুয়ারি",
  "03": "মার্চ",
  "04": "এপ্রিল",
  "05": "মে",
  "06": "জুন",
  "07": "জুলাই",
  "08": "আগস্ট",
  "09": "সেপ্টেম্বর",
  10: "অক্টোবর",
  11: "নভেম্বর",
  12: "ডিসেম্বর",
};

export default function StaffPayslipPrintLayout({
  staff = {},
  salary = {},
}) {
  const monthLabel =
    BANGLA_MONTHS[String(salary?.month || "").padStart(2, "0")] ||
    salary?.month ||
    "—";
  const yearLabel = salary?.year ? toBn(salary.year) : "—";
  const comp = salary?.salaryComponents || {};
  const bank = staff?.bankAccount || {};

  return (
    <div className="bg-white text-slate-900 font-bornomala w-[210mm] min-h-[280mm] mx-auto p-[10mm] box-border flex flex-col justify-between">
      <div className="space-y-5">
        <PrintInstitutionalHeader
          subtitle="অফিসিয়াল মাসিক বেতন বিবরণী ও হাজিরা কর্তন ভাউচার (Staff Salary Payslip)"
        />

        {/* Payslip Title Strip */}
        <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-surface-tint border border-border-soft">
          <div>
            <p className="text-[11px] font-bold text-text-muted">বেতনকাল (Pay Period)</p>
            <p className="text-sm font-black text-primary">
              {monthLabel} {yearLabel}
            </p>
          </div>
          <div className="text-center">
            <span className="inline-block px-3.5 py-1 rounded-full bg-primary text-white text-xs font-black tracking-wide">
              মাসিক বেতন স্লিপ (PAYSLIP)
            </span>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-bold text-text-muted">মূল্যায়ন তারিখ</p>
            <p className="text-xs font-mono font-bold text-primary">
              {salary?.evaluatedUpTo ? toBn(salary.evaluatedUpTo) : "—"}
            </p>
          </div>
        </div>

        {/* Staff Information Grid */}
        <div className="grid grid-cols-2 gap-3 p-4 rounded-xl border border-border-soft/80 bg-surface-subtle">
          <div className="space-y-1 text-xs">
            <p>
              <span className="text-text-muted font-semibold">স্টাফের নাম: </span>
              <strong className="text-slate-900">{staff?.fullName || "—"}</strong>
            </p>
            <p>
              <span className="text-text-muted font-semibold">পদবি: </span>
              <strong className="text-slate-900">{staff?.designation || "—"}</strong>
            </p>
            <p>
              <span className="text-text-muted font-semibold">বিভাগ / শাখা: </span>
              <strong className="text-slate-900">{staff?.department || "—"}</strong>
            </p>
          </div>
          <div className="space-y-1 text-xs">
            <p>
              <span className="text-text-muted font-semibold">স্টাফ আইডি: </span>
              <strong className="font-mono text-primary">{staff?.staffId || "—"}</strong>
            </p>
            <p>
              <span className="text-text-muted font-semibold">মোবাইল: </span>
              <strong className="font-mono text-slate-900">{staff?.phone || "—"}</strong>
            </p>
            <p>
              <span className="text-text-muted font-semibold">ব্যাংক / মোবাইল ব্যাংকিং: </span>
              <strong className="text-slate-900">
                {bank?.bankName
                  ? `${bank.bankName} (${bank.accountNumber || "—"})`
                  : bank?.mobileBanking
                    ? `${bank.mobileBanking} (${bank.mobileBankingNumber || "—"})`
                    : "—"}
              </strong>
            </p>
          </div>
        </div>

        {/* Attendance Summary Strip */}
        <div className="space-y-2">
          <h3 className="text-xs font-black text-primary uppercase tracking-wide border-b border-border-soft pb-1">
            ১. মাসিক হাজিরা ও বিলম্ব রূপান্তর সারসংক্ষেপ (Attendance &amp; Late Conversion)
          </h3>
          <table className="w-full border-collapse text-xs border border-border-soft">
            <thead>
              <tr className="bg-primary text-white">
                <th className="p-2 text-center border border-border-soft/40">মোট কর্মদিবস</th>
                <th className="p-2 text-center border border-border-soft/40">উপস্থিত</th>
                <th className="p-2 text-center border border-border-soft/40">অনুমোদিত ছুটি</th>
                <th className="p-2 text-center border border-border-soft/40">অনুপস্থিত (দিন)</th>
                <th className="p-2 text-center border border-border-soft/40">বিলম্ব (দিন)</th>
                <th className="p-2 text-center border border-border-soft/40">বিলম্ব → অনুপস্থিত (৩:১)</th>
                <th className="p-2 text-center border border-border-soft/40">মোট কর্তনযোগ্য দিন</th>
              </tr>
            </thead>
            <tbody>
              <tr className="text-center font-bold bg-white">
                <td className="p-2.5 border border-border-soft">
                  {toBn(salary?.totalWorkingDays ?? 0)} দিন
                </td>
                <td className="p-2.5 border border-border-soft text-emerald-700">
                  {toBn(salary?.presentDays ?? 0)} দিন
                </td>
                <td className="p-2.5 border border-border-soft text-primary">
                  {toBn(salary?.approvedLeaveDays ?? 0)} দিন
                </td>
                <td className="p-2.5 border border-border-soft text-rose-700">
                  {toBn(salary?.absentDays ?? 0)} দিন
                </td>
                <td className="p-2.5 border border-border-soft text-amber-700">
                  {toBn(salary?.lateDays ?? 0)} দিন
                </td>
                <td className="p-2.5 border border-border-soft text-amber-800">
                  {toBn(salary?.lateConvertedAbsents ?? 0)} দিন
                </td>
                <td className="p-2.5 border border-border-soft bg-rose-50 text-rose-800 font-black">
                  {toBn(salary?.effectiveAbsentDays ?? 0)} দিন
                </td>
              </tr>
            </tbody>
          </table>
          <p className="text-[10px] text-text-muted">
            * প্রাতিষ্ঠানিক নীতিমালা: প্রতি ৩ দিন বিলম্বে উপস্থিতি = ১ দিন অনুপস্থিত হিসেবে গণ্য। মোট কার্যকর অনুপস্থিত দিন = অনুপস্থিত দিন + ⌊বিলম্ব দিন ÷ ৩⌋। দৈনিক হার = মূল মাসিক বেতন ÷ মাসের মোট দিন ({toBn(salary?.daysInMonth ?? 30)} দিন)।
          </p>
        </div>

        {/* Earnings & Deductions Table */}
        <div className="space-y-2">
          <h3 className="text-xs font-black text-primary uppercase tracking-wide border-b border-border-soft pb-1">
            ২. বেতন ও কর্তন হিসাব বিবরণী (Earnings &amp; Deductions)
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <table className="w-full border-collapse text-xs border border-border-soft">
              <thead>
                <tr className="bg-surface-tint text-primary">
                  <th className="p-2 text-left border border-border-soft">আয়ের খাত (Earnings)</th>
                  <th className="p-2 text-right border border-border-soft">পরিমাণ (৳)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-2 border border-border-soft">মূল বেতন (Basic Salary)</td>
                  <td className="p-2 border border-border-soft text-right font-mono font-bold">
                    {formatTaka(comp.basicSalary ?? salary?.baseSalary ?? 0)}
                  </td>
                </tr>
                <tr>
                  <td className="p-2 border border-border-soft">বাড়িভাড়া ভাতা (House Rent)</td>
                  <td className="p-2 border border-border-soft text-right font-mono font-bold">
                    {formatTaka(comp.houseRent ?? 0)}
                  </td>
                </tr>
                <tr>
                  <td className="p-2 border border-border-soft">চিকিৎসা ভাতা (Medical)</td>
                  <td className="p-2 border border-border-soft text-right font-mono font-bold">
                    {formatTaka(comp.medicalAllowance ?? 0)}
                  </td>
                </tr>
                <tr>
                  <td className="p-2 border border-border-soft">অন্যান্য ভাতা (Other)</td>
                  <td className="p-2 border border-border-soft text-right font-mono font-bold">
                    {formatTaka(comp.otherAllowance ?? 0)}
                  </td>
                </tr>
                <tr className="bg-surface-tint font-black text-primary">
                  <td className="p-2 border border-border-soft">মোট নির্ধারিত বেতন (Base Salary)</td>
                  <td className="p-2 border border-border-soft text-right font-mono">
                    {formatTaka(salary?.baseSalary ?? 0)}
                  </td>
                </tr>
              </tbody>
            </table>

            <table className="w-full border-collapse text-xs border border-border-soft">
              <thead>
                <tr className="bg-rose-50 text-rose-900">
                  <th className="p-2 text-left border border-border-soft">কর্তনের খাত (Deductions)</th>
                  <th className="p-2 text-right border border-border-soft">পরিমাণ (৳)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-2 border border-border-soft">
                    দৈনিক বেতনের হার (Daily Rate)
                  </td>
                  <td className="p-2 border border-border-soft text-right font-mono font-bold">
                    {formatTaka(Math.round(salary?.dailyRate ?? 0))}
                  </td>
                </tr>
                <tr>
                  <td className="p-2 border border-border-soft">
                    অনুপস্থিতি কর্তন ({toBn(salary?.absentDays ?? 0)} দিন)
                  </td>
                  <td className="p-2 border border-border-soft text-right font-mono font-bold text-rose-700">
                    {formatTaka(
                      Math.round((salary?.dailyRate ?? 0) * (salary?.absentDays ?? 0)),
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="p-2 border border-border-soft">
                    বিলম্বজনিত কর্তন ({toBn(salary?.lateConvertedAbsents ?? 0)} দিন)
                  </td>
                  <td className="p-2 border border-border-soft text-right font-mono font-bold text-amber-800">
                    {formatTaka(
                      Math.round(
                        (salary?.dailyRate ?? 0) * (salary?.lateConvertedAbsents ?? 0),
                      ),
                    )}
                  </td>
                </tr>
                <tr className="bg-rose-50 font-black text-rose-900">
                  <td className="p-2 border border-border-soft">মোট কর্তন (Total Deduction)</td>
                  <td className="p-2 border border-border-soft text-right font-mono">
                    - {formatTaka(salary?.totalDeductionAmount ?? 0)}
                  </td>
                </tr>
                <tr className="bg-primary text-white font-black">
                  <td className="p-2.5 border border-primary">নিট প্রদেয় বেতন (Net Payable)</td>
                  <td className="p-2.5 border border-primary text-right font-mono text-sm">
                    {formatTaka(salary?.netPayableSalary ?? 0)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Signatures & Institutional Footer */}
      <div className="pt-10 space-y-6">
        <div className="grid grid-cols-3 gap-6 text-center text-xs pt-6">
          <div className="border-t border-slate-400 pt-1.5 font-bold text-slate-700">
            স্টাফের স্বাক্ষর
          </div>
          <div className="border-t border-slate-400 pt-1.5 font-bold text-slate-700">
            হিসাবরক্ষক / অ্যাকাউন্টস
          </div>
          <div className="border-t border-slate-400 pt-1.5 font-bold text-slate-700">
            প্রিন্সিপাল / কর্তৃপক্ষ
          </div>
        </div>
        <div className="pt-2 border-t border-border-soft/60">
          <PrintSocialFooter />
        </div>
      </div>
    </div>
  );
}
