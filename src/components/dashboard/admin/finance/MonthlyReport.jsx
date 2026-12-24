"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect, useCallback } from "react";
import { Printer, Calendar, RefreshCw, Loader2 } from "lucide-react";
import { MdEmail, MdInstallMobile } from "react-icons/md";
import Image from "next/image";
import siteConfig from "@/config/siteConfig";
import PrintInstitutionalHeader from "@/components/print/PrintInstitutionalHeader";
import PrintSocialFooter from "@/components/print/PrintSocialFooter";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000";

// Aggregate transactions list into income/expense breakdowns (pure helper defined outside)
const aggregateTransactions = (txList) => {
  let totalIncome = 0;
  let totalExpense = 0;
  let advanceAdjustedExpense = 0;
  const incomeMap = {};
  const expenseMap = {};

  txList.forEach((tx) => {
    if (tx.type === "income") {
      const amount = tx.totalIncome || 0;
      totalIncome += amount;
      tx.items?.forEach((item) => {
        incomeMap[item.head] =
          (incomeMap[item.head] || 0) + (parseFloat(item.amount) || 0);
      });
    } else if (tx.type === "expense") {
      const amount = tx.totalExpense || 0;
      if (tx.advanceId) {
        advanceAdjustedExpense += amount;
      } else {
        totalExpense += amount;
      }
      tx.items?.forEach((item) => {
        expenseMap[item.head] =
          (expenseMap[item.head] || 0) + (parseFloat(item.amount) || 0);
      });
    }
  });

  const incomeBreakdown = Object.entries(incomeMap)
    .map(([head, amount]) => ({ head, amount }))
    .sort((a, b) => b.amount - a.amount);

  const expenseBreakdown = Object.entries(expenseMap)
    .map(([head, amount]) => ({ head, amount }))
    .sort((a, b) => b.amount - a.amount);

  const netBalance = totalIncome - totalExpense;

  return {
    totalIncome,
    totalExpense,
    advanceAdjustedExpense,
    categoryExpenseTotal: totalExpense + advanceAdjustedExpense,
    netBalance,
    incomeBreakdown,
    expenseBreakdown,
  };
};

export default function MonthlyReport({
  reportYear,
  setReportYear,
  reportMonth,
  setReportMonth,
  reportAccount = "all",
  setReportAccount,
  FUND_ACCOUNTS = [],
  summaryData, // parent monthly summary
  BANGAL_MONTHS,
  getMonthLabel,
  formatBanglaNumber,
  loading: parentLoading,
  fetchSummary,
  onPrintReport,
}) {
  const [subTab, setSubTab] = useState("monthly"); // daily, weekly, monthly
  const [localLoading, setLocalLoading] = useState(false);

  // Daily report states
  const todayStr = new Date().toISOString().split("T")[0];
  const [dailyDate, setDailyDate] = useState(todayStr);

  // Weekly report states
  const today = new Date();
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(today.getDate() - 6);
  const [weeklyStartDate, setWeeklyStartDate] = useState(
    sevenDaysAgo.toISOString().split("T")[0],
  );
  const [weeklyEndDate, setWeeklyEndDate] = useState(todayStr);

  // Local aggregated summary data for daily/weekly
  const [localSummaryData, setLocalSummaryData] = useState({
    openingBalance: 0,
    totalIncome: 0,
    totalUsableFund: 0,
    totalExpense: 0,
    netBalance: 0,
    fundBreakdown: [],
    incomeBreakdown: [],
    expenseBreakdown: [],
  });

  const fetchAndAggregate = useCallback(
    async (start, end) => {
      await Promise.resolve();
      try {
        setLocalLoading(true);
        const accParam =
          reportAccount && reportAccount !== "all"
            ? `&accountNumber=${encodeURIComponent(reportAccount)}`
            : "";
        const res = await serverRequest(
          `${API_BASE_URL}/api/finance/transactions?limit=2000&startDate=${start}&endDate=${end}${accParam}`,
        );
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          const aggregated = aggregateTransactions(data.data);
          setLocalSummaryData({
            ...aggregated,
            openingBalance: 0,
            totalUsableFund: aggregated.totalIncome,
            fundBreakdown: [],
          });
        } else {
          console.error(
            "Failed to fetch transactions for report:",
            data.message,
          );
        }
      } catch (err) {
        console.error("Error in report aggregation fetch:", err);
      } finally {
        setLocalLoading(false);
      }
    },
    [reportAccount],
  );

  // Refetch when report criteria change
  useEffect(() => {
    Promise.resolve().then(() => {
      if (subTab === "daily") {
        fetchAndAggregate(dailyDate, dailyDate);
      } else if (subTab === "weekly") {
        fetchAndAggregate(weeklyStartDate, weeklyEndDate);
      }
    });
  }, [subTab, dailyDate, weeklyStartDate, weeklyEndDate, fetchAndAggregate]);

  const activeData = subTab === "monthly" ? summaryData : localSummaryData;
  const isLoading = subTab === "monthly" ? parentLoading : localLoading;

  const handleLocalPrint = () => {
    let reportTitle = "";
    let reportPeriod = "";

    if (subTab === "daily") {
      reportTitle = "দৈনিক আয় ও ব্যয় বিবরণী";
      reportPeriod = `তারিখ: ${formatBanglaNumber(dailyDate)}`;
    } else if (subTab === "weekly") {
      reportTitle = "সাপ্তাহিক আয় ও ব্যয় বিবরণী";
      reportPeriod = `তারিখ সীমা: ${formatBanglaNumber(weeklyStartDate)} থেকে ${formatBanglaNumber(weeklyEndDate)}`;
    } else {
      reportTitle = "মাসিক আয় ও ব্যয় বিবরণী";
      reportPeriod = `মাস: ${getMonthLabel(reportMonth)} | বছর: ${formatBanglaNumber(reportYear)}`;
    }

    onPrintReport({
      type: "report",
      title: reportTitle,
      period: reportPeriod,
      data: activeData,
    });
  };

  return (
    <div className="space-y-6">
      {/* Controls for filtering/printing */}
      <div className="flex flex-col xl:flex-row justify-between items-stretch xl:items-center gap-4 bg-white p-4 rounded-xl border border-emerald-900/10 shadow-xs print:hidden">
        {/* Report Sub-Tabs Selection */}
        <div className="flex bg-slate-100 p-1 rounded-xl w-full xl:w-auto">
          {[
            { id: "daily", label: "📅 দৈনিক বিবরণী" },
            { id: "weekly", label: "📅 সাপ্তাহিক বিবরণী" },
            { id: "monthly", label: "📅 মাসিক বিবরণী" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id)}
              className={`flex-1 xl:flex-none py-1.5 px-4 text-xs font-bold rounded-lg transition-all ${
                subTab === tab.id
                  ? "bg-white text-emerald-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Dynamic Filters depending on Selected Tab */}
        <div className="flex flex-wrap items-center gap-3">
          {subTab === "daily" && (
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-600">তারিখ:</label>
              <input
                type="date"
                value={dailyDate}
                onChange={(e) => setDailyDate(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
              />
            </div>
          )}

          {subTab === "weekly" && (
            <div className="flex items-center gap-2 flex-wrap">
              <label className="text-xs font-bold text-slate-600">
                তারিখ সীমা:
              </label>
              <input
                type="date"
                value={weeklyStartDate}
                onChange={(e) => setWeeklyStartDate(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
              />
              <span className="text-xs text-slate-400 font-bold">থেকে</span>
              <input
                type="date"
                value={weeklyEndDate}
                onChange={(e) => setWeeklyEndDate(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
              />
            </div>
          )}

          {subTab === "monthly" && (
            <div className="flex flex-wrap items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
              <Calendar className="w-4 h-4 text-emerald-800 shrink-0" />
              {setReportAccount && (
                <select
                  value={reportAccount}
                  onChange={(e) => setReportAccount(e.target.value)}
                  className="text-xs font-bold text-emerald-900 bg-white px-2 py-0.5 rounded border border-emerald-200 focus:outline-none cursor-pointer"
                >
                  <option value="all">সকল ফান্ড</option>
                  {FUND_ACCOUNTS.map((f, idx) => (
                    <option
                      key={f.fundKey || f.accountNumber || idx}
                      value={f.accountNumber || f.fundKey || ""}
                    >
                      {f.nameBn}
                      {f.accountNumber ? ` (${f.accountNumber.slice(-4)})` : ""}
                    </option>
                  ))}
                </select>
              )}
              <select
                value={reportMonth}
                onChange={(e) => setReportMonth(e.target.value)}
                className="text-xs font-bold text-slate-700 bg-transparent border-none focus:outline-none cursor-pointer"
              >
                {BANGAL_MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <select
                value={reportYear}
                onChange={(e) => setReportYear(e.target.value)}
                className="text-xs font-bold text-slate-700 bg-transparent border-none focus:outline-none cursor-pointer"
              >
                {(siteConfig.finance.reportYearsBn || []).map((yr) => {
                  const engYear = yr.replace(/[০-৯]/g, (d) =>
                    "০১২৩৪৫৬৭৮৯".indexOf(d),
                  );
                  return (
                    <option key={engYear} value={engYear}>
                      {yr}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {/* Refresh Action */}
          <button
            onClick={() => {
              if (subTab === "monthly") fetchSummary();
              else
                fetchAndAggregate(
                  subTab === "daily" ? dailyDate : weeklyStartDate,
                  subTab === "daily" ? dailyDate : weeklyEndDate,
                );
            }}
            disabled={isLoading}
            className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 transition-colors border border-slate-200 shrink-0"
            title="রিফ্রেশ"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
            />
          </button>

          {/* Print Action */}
          <button
            onClick={handleLocalPrint}
            disabled={isLoading}
            className="px-4 py-2 bg-emerald-800 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
          >
            <Printer className="w-4 h-4" /> প্রিন্ট করুন
          </button>
        </div>
      </div>

      {/* Physical Report Sheet Container */}
      <div className="bg-white border border-slate-200 p-4 sm:p-6 md:p-12 rounded-2xl shadow-xs print:border-none print:shadow-none print:p-0 print:m-0 overflow-x-auto relative min-h-[300px]">
        {isLoading && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-10 rounded-2xl">
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="w-8 h-8 text-emerald-800 animate-spin" />
              <span className="text-xs text-slate-500 font-bold">
                ডাটা লোড হচ্ছে...
              </span>
            </div>
          </div>
        )}

        {/* Logo/Header */}
        <div className="text-center pb-6 sm:pb-8 border-b border-emerald-900/15">
          <PrintInstitutionalHeader
            bannerSrc={siteConfig.assets.bannerRoutine}
            containerClassName="flex items-center justify-between gap-2 border-b-2 border-gold-accent pb-2"
            logoWrapperClassName="w-20 h-20 md:w-45 md:h-45 print:!w-36 print:!h-36 rounded-full overflow-hidden flex-shrink-0 bg-transparent relative flex items-center justify-center -mr-3"
            logoWidth={200}
            logoHeight={200}
            logoClassName="w-full h-full object-cover scale-[1.08] transform-gpu"
            bannerWidth={1000}
            bannerHeight={400}
            bannerClassName="w-full h-auto max-h-45 object-fill mx-auto print:max-h-45"
          />
          <p className="text-sm text-slate-600 font-semibold mt-2">
            {siteConfig.address.bn}
          </p>
          <div className="flex items-center justify-center gap-2 mt-1 text-[8.5px] text-emerald-800 font-medium">
            <span className="flex items-center gap-0.5">
              <MdInstallMobile className="text-[10px] shrink-0" /> {siteConfig.contacts.phone}
            </span>
            <span className="text-slate-300">|</span>
            <span className="flex items-center gap-0.5">
              <MdEmail className="text-[10px] shrink-0" /> {siteConfig.contacts.email}
            </span>
          </div>
          <h3 className="text-[9px] sm:text-base font-black bg-slate-100 border border-slate-200 inline-block px-4 sm:px-6 py-1.5 rounded-full text-slate-700 mt-3 sm:mt-4 tracking-wide">
            {subTab === "daily"
              ? "দৈনিক"
              : subTab === "weekly"
                ? "সাপ্তাহিক"
                : "মাসিক"}{" "}
            আয় ও ব্যয় বিবরণী
          </h3>
          <p className="text-xs text-emerald-800 font-extrabold mt-3 tracking-wider">
            {subTab === "daily" && `তারিখ: ${formatBanglaNumber(dailyDate)}`}
            {subTab === "weekly" &&
              `তারিখ সীমা: ${formatBanglaNumber(weeklyStartDate)} থেকে ${formatBanglaNumber(weeklyEndDate)}`}
            {subTab === "monthly" &&
              `মাস: ${getMonthLabel(reportMonth)} | বছর: ${formatBanglaNumber(reportYear)}`}
          </p>
        </div>

        {/* Dual Column Sheet (Income vs Expense) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-slate-200 border-x border-b border-slate-200 mt-6 print:grid-cols-2">
          {/* Income Column */}
          <div className="bg-white p-4 sm:p-5 space-y-4">
            <h4 className="text-xs font-extrabold text-emerald-900 uppercase tracking-widest border-b-2 border-emerald-100 pb-2 flex items-center justify-between">
              <span>📥 আয়ের খাতসমূহ (Income Sector)</span>
              <span className="text-[10px] text-slate-400">টাকা (৳)</span>
            </h4>

            {activeData.incomeBreakdown?.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                কোনো আয়ের এন্ট্রি নেই
              </p>
            ) : (
              <div className="divide-y divide-slate-100 font-semibold text-slate-700 text-xs">
                {activeData.incomeBreakdown?.map((item, idx) => (
                  <div key={idx} className="flex justify-between py-2.5">
                    <span className="pr-4">{item.head}</span>
                    <span className="font-bold text-slate-900 whitespace-nowrap">
                      ৳{" "}
                      {formatBanglaNumber(item.amount.toLocaleString("bn-BD"))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Expense Column */}
          <div className="bg-white p-4 sm:p-5 space-y-4">
            <h4 className="text-xs font-extrabold text-rose-900 uppercase tracking-widest border-b-2 border-rose-100 pb-2 flex items-center justify-between">
              <span>📤 ব্যয়ের খাতসমূহ (Expense Sector)</span>
              <span className="text-[10px] text-slate-400">টাকা (৳)</span>
            </h4>

            {activeData.expenseBreakdown?.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                কোনো ব্যয়ের এন্ট্রি নেই
              </p>
            ) : (
              <div className="divide-y divide-slate-100 font-semibold text-slate-700 text-xs">
                {activeData.expenseBreakdown?.map((item, idx) => (
                  <div key={idx} className="flex justify-between py-2.5">
                    <span className="pr-4">{item.head}</span>
                    <span className="font-bold text-slate-900 whitespace-nowrap">
                      ৳{" "}
                      {formatBanglaNumber(item.amount.toLocaleString("bn-BD"))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Calculations / Summary Footer Row (5 Rolling Balance Figures) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px bg-slate-200 border-x border-b border-slate-200 text-xs font-black print:grid-cols-5">
          <div className="bg-indigo-50/50 p-3 sm:p-4 text-indigo-950 flex flex-col justify-between gap-1">
            <span className="text-[10px] text-indigo-700">
              প্রারম্ভিক ব্যালেন্স:
            </span>
            <span className="text-xs sm:text-sm whitespace-nowrap">
              ৳{" "}
              {formatBanglaNumber(
                (activeData.openingBalance || 0).toLocaleString("bn-BD"),
              )}
            </span>
          </div>
          <div className="bg-emerald-50/50 p-3 sm:p-4 text-emerald-950 flex flex-col justify-between gap-1">
            <span className="text-[10px] text-emerald-700">+ সর্বমোট আয়:</span>
            <span className="text-xs sm:text-sm whitespace-nowrap">
              ৳{" "}
              {formatBanglaNumber(
                (activeData.totalIncome || 0).toLocaleString("bn-BD"),
              )}
            </span>
          </div>
          <div className="bg-teal-50/50 p-3 sm:p-4 text-teal-950 flex flex-col justify-between gap-1">
            <span className="text-[10px] text-teal-700">
              = মোট ব্যয়যোগ্য তহবিল:
            </span>
            <span className="text-xs sm:text-sm whitespace-nowrap">
              ৳{" "}
              {formatBanglaNumber(
                (
                  (activeData.totalUsableFund ??
                    (activeData.openingBalance || 0) +
                      (activeData.totalIncome || 0)) ||
                  0
                ).toLocaleString("bn-BD"),
              )}
            </span>
          </div>
          <div className="bg-rose-50/50 p-3 sm:p-4 text-rose-950 flex flex-col justify-between gap-1">
            <span className="text-[10px] text-rose-700">- সর্বমোট ব্যয়:</span>
            <span className="text-xs sm:text-sm whitespace-nowrap">
              ৳{" "}
              {formatBanglaNumber(
                (activeData.totalExpense || 0).toLocaleString("bn-BD"),
              )}
            </span>
          </div>
          <div
            className={`p-3 sm:p-4 flex flex-col justify-between gap-1 ${(activeData.netBalance || 0) >= 0 ? "bg-blue-50/60 text-blue-950" : "bg-amber-50/60 text-amber-950"}`}
          >
            <span className="text-[10px]">= সমাপনী উদ্বৃত্ত:</span>
            <span className="text-xs sm:text-sm whitespace-nowrap">
              ৳{" "}
              {formatBanglaNumber(
                (activeData.netBalance || 0).toLocaleString("bn-BD"),
              )}
            </span>
          </div>
        </div>

        {/* Fund-Wise Monthly Balance Table */}
        {subTab === "monthly" &&
          Array.isArray(activeData.fundBreakdown) &&
          activeData.fundBreakdown.length > 0 && (
            <div className="mt-6">
              <h4 className="text-xs font-extrabold text-emerald-950 mb-2">
                🏦 ফান্ড-ভিত্তিক মাসিক রোলিং ব্যালেন্স বিবরণী
              </h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl print:rounded-none">
                <table className="min-w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                      <th className="p-2.5 border-r border-slate-200">
                        ফান্ড ও ব্যাংক হিসাব
                      </th>
                      <th className="p-2.5 border-r border-slate-200 text-right text-indigo-800">
                        প্রারম্ভিক জের
                      </th>
                      <th className="p-2.5 border-r border-slate-200 text-right text-emerald-800">
                        + চলতি আয়
                      </th>
                      <th className="p-2.5 border-r border-slate-200 text-right text-teal-800">
                        = ব্যয়যোগ্য তহবিল
                      </th>
                      <th className="p-2.5 border-r border-slate-200 text-right text-rose-800">
                        - চলতি ব্যয়
                      </th>
                      <th className="p-2.5 text-right text-blue-900">
                        = সমাপনী উদ্বৃত্ত
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-semibold text-slate-700">
                    {activeData.fundBreakdown.map((f, idx) => (
                      <tr key={f.fundKey || f.accountNumber || idx}>
                        <td className="p-2.5 border-r border-slate-200">
                          <div className="font-bold text-slate-900">
                            {f.nameBn || f.name}
                          </div>
                          {f.accountNumber && (
                            <div className="text-[10px] font-mono text-slate-500">
                              Acc: {f.accountNumber}
                            </div>
                          )}
                        </td>
                        <td className="p-2.5 border-r border-slate-200 text-right font-bold text-indigo-950 whitespace-nowrap">
                          ৳{" "}
                          {formatBanglaNumber(
                            (f.openingBalance || 0).toLocaleString("bn-BD"),
                          )}
                        </td>
                        <td className="p-2.5 border-r border-slate-200 text-right font-bold text-emerald-800 whitespace-nowrap">
                          ৳{" "}
                          {formatBanglaNumber(
                            (f.totalIncome || 0).toLocaleString("bn-BD"),
                          )}
                        </td>
                        <td className="p-2.5 border-r border-slate-200 text-right font-black text-teal-900 whitespace-nowrap">
                          ৳{" "}
                          {formatBanglaNumber(
                            (f.availableBalance || 0).toLocaleString("bn-BD"),
                          )}
                        </td>
                        <td className="p-2.5 border-r border-slate-200 text-right font-bold text-rose-800 whitespace-nowrap">
                          ৳{" "}
                          {formatBanglaNumber(
                            (f.totalExpense || 0).toLocaleString("bn-BD"),
                          )}
                        </td>
                        <td className="p-2.5 text-right font-black text-blue-950 whitespace-nowrap">
                          ৳{" "}
                          {formatBanglaNumber(
                            (f.closingBalance || 0).toLocaleString("bn-BD"),
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        {/* Signature Area */}
        <div className="grid grid-cols-3 gap-2 sm:gap-6 pt-12 sm:pt-16 text-center text-[10px] sm:text-xs font-bold text-slate-500 mt-6 sm:mt-10 print:mt-14">
          <div className="border-t border-slate-300 pt-2 mx-1 sm:mx-4">
            <p>হিসাবরক্ষক</p>
            <span className="text-[9px] sm:text-[10px] text-slate-400 block font-normal mt-0.5 sm:mt-1">
              ক্যাশিয়ার / মুহাসিব
            </span>
          </div>
          <div className="border-t border-slate-300 pt-2 mx-1 sm:mx-4">
            <p>যাচাইকারী</p>
            <span className="text-[9px] sm:text-[10px] text-slate-400 block font-normal mt-0.5 sm:mt-1">
              অর্থ সম্পাদক
            </span>
          </div>
          <div className="border-t border-slate-300 pt-2 mx-1 sm:mx-4">
            <p>অনুমোদনকারী</p>
            <span className="text-[9px] sm:text-[10px] text-slate-400 block font-normal mt-0.5 sm:mt-1">
              প্রিন্সিপাল
            </span>
          </div>
        </div>

        {/* সোশ্যাল ও কন্টাক্ট ইনফো */}
        <PrintSocialFooter />
      </div>
    </div>
  );
}
