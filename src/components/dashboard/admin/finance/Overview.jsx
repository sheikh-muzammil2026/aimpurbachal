import React from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Scale, 
  Wallet,
  Coins,
  Search, 
  Printer, 
  Calendar, 
  RefreshCw, 
  ChevronLeft, 
  ChevronRight,
  Edit
} from 'lucide-react';

export default function Overview({
  summaryData,
  reportMonth,
  setReportMonth,
  reportYear,
  reportAccount = "all",
  setReportAccount,
  getMonthLabel,
  formatBanglaNumber,
  loading,
  fetchSummary,
  transactions,
  txPage,
  txTotalPages,
  setTxPage,
  txFilterType,
  setTxFilterType,
  txSearch,
  setTxSearch,
  txStartDate,
  setTxStartDate,
  txEndDate,
  setTxEndDate,
  onPrint,
  onEdit
}) {
  const periodLabel =
    reportMonth !== "all" ? getMonthLabel(reportMonth) : "সার্বিক";
  const fundBreakdown = Array.isArray(summaryData.fundBreakdown)
    ? summaryData.fundBreakdown
    : [];

  return (
    <div className="space-y-6 print:hidden">
      {/* 5 Core Rolling Balance KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {/* 1. Opening Balance */}
        <div className="bg-white p-5 rounded-2xl border border-indigo-900/10 shadow-xs hover:shadow-md transition-all group">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-extrabold text-indigo-700 tracking-wider uppercase">
                প্রারম্ভিক ব্যালেন্স ({periodLabel})
              </p>
              <h3 className="text-xl sm:text-2xl font-black text-indigo-950 mt-1.5">
                ৳ {formatBanglaNumber((summaryData.openingBalance || 0).toLocaleString('bn-BD'))}
              </h3>
            </div>
            <div className="p-3 bg-indigo-50 rounded-2xl group-hover:bg-indigo-100 transition-colors shrink-0">
              <Wallet className="w-5 h-5 text-indigo-700" />
            </div>
          </div>
          <div className="mt-3 text-[10px] sm:text-[11px] font-bold text-indigo-600 flex items-center justify-between">
            <span>📅 পূর্ববর্তী মাসের সমাপনী জের</span>
          </div>
        </div>

        {/* 2. Total Income */}
        <div className="bg-white p-5 rounded-2xl border border-emerald-900/10 shadow-xs hover:shadow-md transition-all group">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-extrabold text-slate-500 tracking-wider uppercase">
                চলতি আয় ({periodLabel})
              </p>
              <h3 className="text-xl sm:text-2xl font-black text-emerald-900 mt-1.5">
                ৳ {formatBanglaNumber((summaryData.totalIncome || 0).toLocaleString('bn-BD'))}
              </h3>
            </div>
            <div className="p-3 bg-emerald-50 rounded-2xl group-hover:bg-emerald-100 transition-colors shrink-0">
              <TrendingUp className="w-5 h-5 text-emerald-700" />
            </div>
          </div>
          <div className="mt-3 text-[10px] sm:text-[11px] font-bold text-emerald-800 flex items-center justify-between flex-wrap gap-1">
            <span>🎯 খাত: {formatBanglaNumber(summaryData.incomeBreakdown?.length || 0)} টি</span>
          </div>
        </div>

        {/* 3. Total Usable Fund / Available Balance (Opening Balance + Income) */}
        <div className="bg-white p-5 rounded-2xl border border-teal-900/10 shadow-xs hover:shadow-md transition-all group">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-extrabold text-teal-700 tracking-wider uppercase">
                মোট ব্যয়যোগ্য তহবিল
              </p>
              <h3 className="text-xl sm:text-2xl font-black text-teal-950 mt-1.5">
                ৳ {formatBanglaNumber(((summaryData.totalUsableFund ?? ((summaryData.openingBalance || 0) + (summaryData.totalIncome || 0))) || 0).toLocaleString('bn-BD'))}
              </h3>
            </div>
            <div className="p-3 bg-teal-50 rounded-2xl group-hover:bg-teal-100 transition-colors shrink-0">
              <Coins className="w-5 h-5 text-teal-700" />
            </div>
          </div>
          <div className="mt-3 text-[10px] sm:text-[11px] font-bold text-teal-700 flex items-center justify-between">
            <span>💡 প্রারম্ভিক জের + চলতি আয়</span>
          </div>
        </div>

        {/* 4. Total Expense */}
        <div className="bg-white p-5 rounded-2xl border border-rose-900/10 shadow-xs hover:shadow-md transition-all group">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-extrabold text-slate-500 tracking-wider uppercase">
                চলতি ব্যয় ({periodLabel})
              </p>
              <h3 className="text-xl sm:text-2xl font-black text-rose-900 mt-1.5">
                ৳ {formatBanglaNumber((summaryData.totalExpense || 0).toLocaleString('bn-BD'))}
              </h3>
            </div>
            <div className="p-3 bg-rose-50 rounded-2xl group-hover:bg-rose-100 transition-colors shrink-0">
              <TrendingDown className="w-5 h-5 text-rose-700" />
            </div>
          </div>
          <div className="mt-3 text-[10px] sm:text-[11px] font-bold text-rose-800 flex items-center justify-between flex-wrap gap-1">
            <span>🎯 খাত: {formatBanglaNumber(summaryData.expenseBreakdown?.length || 0)} টি</span>
          </div>
        </div>

        {/* 5. Net/Closing Balance */}
        <div className="bg-white p-5 rounded-2xl border border-emerald-900/10 shadow-xs hover:shadow-md transition-all group sm:col-span-2 lg:col-span-1 xl:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-extrabold text-slate-500 tracking-wider uppercase">
                সমাপনী উদ্বৃত্ত ({periodLabel})
              </p>
              <h3 className={`text-xl sm:text-2xl font-black mt-1.5 ${(summaryData.netBalance || 0) >= 0 ? 'text-blue-900' : 'text-amber-900'}`}>
                ৳ {formatBanglaNumber((summaryData.netBalance || 0).toLocaleString('bn-BD'))}
              </h3>
            </div>
            <div className={`p-3 rounded-2xl transition-colors shrink-0 ${(summaryData.netBalance || 0) >= 0 ? 'bg-blue-50 group-hover:bg-blue-100' : 'bg-amber-50 group-hover:bg-amber-100'}`}>
              <Scale className={`w-5 h-5 ${(summaryData.netBalance || 0) >= 0 ? 'text-blue-700' : 'text-amber-700'}`} />
            </div>
          </div>
          <div className="mt-3 text-[10px] sm:text-[11px] font-bold flex items-center justify-between flex-wrap gap-1">
            {(summaryData.netBalance || 0) >= 0 ? (
              <span className="text-blue-700">🟢 পরবর্তী মাসের প্রারম্ভিক জের</span>
            ) : (
              <span className="text-amber-700">🔴 ঘাটতি ব্যালেন্স</span>
            )}
          </div>
        </div>
      </div>

      {/* Fund-Wise Rolling Balance Table */}
      {fundBreakdown.length > 0 && (
        <div className="bg-white rounded-2xl border border-emerald-900/10 shadow-xs p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-black text-emerald-950 flex items-center gap-2">
                <span>🏦</span>
                <span>ফান্ড-ভিত্তিক মাসিক রোলিং ব্যালেন্স বিবরণী ({periodLabel})</span>
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                প্রতিটি ব্যাংক হিসাবের প্রারম্ভিক জের, চলতি আয়, ব্যয়যোগ্য তহবিল, ব্যয় এবং পরবর্তী মাসের জন্য স্বয়ংক্রিয় সমাপনী জের
              </p>
            </div>
            {reportAccount !== "all" && setReportAccount && (
              <button
                onClick={() => setReportAccount("all")}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 rounded-xl text-xs font-bold transition-colors self-start sm:self-auto"
              >
                সকল ফান্ড একসাথে দেখুন
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                  <th className="p-3 whitespace-nowrap">ফান্ডের নাম ও ব্যাংক হিসাব</th>
                  <th className="p-3 text-right whitespace-nowrap text-indigo-800">প্রারম্ভিক ব্যালেন্স</th>
                  <th className="p-3 text-right whitespace-nowrap text-emerald-800">+ চলতি আয়</th>
                  <th className="p-3 text-right whitespace-nowrap text-teal-800">= ব্যয়যোগ্য তহবিল</th>
                  <th className="p-3 text-right whitespace-nowrap text-rose-800">- চলতি ব্যয়</th>
                  <th className="p-3 text-right whitespace-nowrap text-blue-900">= সমাপনী উদ্বৃত্ত</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                {fundBreakdown.map((fund, idx) => {
                  const fundId = fund.accountNumber || fund.fundKey || "";
                  const isSelected = Boolean(fundId) && reportAccount === fundId;
                  return (
                    <tr
                      key={fund.fundKey || fund.accountNumber || idx}
                      onClick={() =>
                        setReportAccount &&
                        fundId &&
                        setReportAccount(isSelected ? "all" : fundId)
                      }
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-emerald-50/70 hover:bg-emerald-50"
                          : "hover:bg-slate-50/70"
                      }`}
                      title="এই ফান্ড অনুযায়ী ফিল্টার করতে ক্লিক করুন"
                    >
                      <td className="p-3">
                        <div className="font-black text-slate-900">
                          {fund.name}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                          <span>{fund.nameBn}</span>
                          {fund.accountNumber && (
                            <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-[10px] text-emerald-900 font-bold">
                              Acc: {fund.accountNumber}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 text-right font-bold text-indigo-950 whitespace-nowrap">
                        ৳ {formatBanglaNumber((fund.openingBalance || 0).toLocaleString("bn-BD"))}
                      </td>
                      <td className="p-3 text-right font-bold text-emerald-800 whitespace-nowrap">
                        ৳ {formatBanglaNumber((fund.totalIncome || 0).toLocaleString("bn-BD"))}
                      </td>
                      <td className="p-3 text-right font-black text-teal-900 bg-teal-50/30 whitespace-nowrap">
                        ৳ {formatBanglaNumber((fund.availableBalance || 0).toLocaleString("bn-BD"))}
                      </td>
                      <td className="p-3 text-right font-bold text-rose-800 whitespace-nowrap">
                        ৳ {formatBanglaNumber((fund.totalExpense || 0).toLocaleString("bn-BD"))}
                      </td>
                      <td className="p-3 text-right font-black text-blue-950 bg-blue-50/30 whitespace-nowrap">
                        ৳ {formatBanglaNumber((fund.closingBalance || 0).toLocaleString("bn-BD"))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100/90 border-t-2 border-slate-200 font-black text-slate-900">
                  <td className="p-3">সর্বমোট ({formatBanglaNumber(fundBreakdown.length)} টি ফান্ড)</td>
                  <td className="p-3 text-right text-indigo-950 whitespace-nowrap">
                    ৳ {formatBanglaNumber((summaryData.openingBalance || 0).toLocaleString("bn-BD"))}
                  </td>
                  <td className="p-3 text-right text-emerald-900 whitespace-nowrap">
                    ৳ {formatBanglaNumber((summaryData.totalIncome || 0).toLocaleString("bn-BD"))}
                  </td>
                  <td className="p-3 text-right text-teal-950 whitespace-nowrap">
                    ৳ {formatBanglaNumber(((summaryData.totalUsableFund ?? ((summaryData.openingBalance || 0) + (summaryData.totalIncome || 0))) || 0).toLocaleString("bn-BD"))}
                  </td>
                  <td className="p-3 text-right text-rose-900 whitespace-nowrap">
                    ৳ {formatBanglaNumber((summaryData.totalExpense || 0).toLocaleString("bn-BD"))}
                  </td>
                  <td className="p-3 text-right text-blue-950 whitespace-nowrap">
                    ৳ {formatBanglaNumber((summaryData.netBalance || 0).toLocaleString("bn-BD"))}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Zero data notification banner when selected month has no entries but DB has entries */}
      {summaryData.totalIncome === 0 &&
        summaryData.totalExpense === 0 &&
        (summaryData.overallIncome > 0 || summaryData.overallExpense > 0) && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
            <span>
              💡 নির্বাচিত মাস (<strong>{getMonthLabel(reportMonth)}</strong>)-এ এখনো কোনো আয় বা ব্যয়ের তথ্য এন্ট্রি হয়নি।
              ডাটাবেজে সংরক্ষিত মোট <strong>৳ {formatBanglaNumber((summaryData.overallIncome || 0).toLocaleString('bn-BD'))}</strong> আয় ও 
              <strong> ৳ {formatBanglaNumber((summaryData.overallExpense || 0).toLocaleString('bn-BD'))}</strong> ব্যয় দেখতে সব মাস নির্বাচন করুন।
            </span>
            {setReportMonth && (
              <button
                onClick={() => setReportMonth("all")}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg shrink-0 transition-colors shadow-xs"
              >
                সব মাস (সর্বমোট) দেখুন
              </button>
            )}
          </div>
        )}

      {/* Transactions History and Search */}
      <div className="bg-white rounded-2xl border border-emerald-900/10 shadow-xs p-4 sm:p-6 space-y-4 sm:space-y-6">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-emerald-955">লেনদেনের ইতিহাস</h3>
            <p className="text-xs text-slate-400 font-medium">আয় ও ব্যয়ের সাম্প্রতিক এন্ট্রিসমূহ</p>
          </div>

          {/* Filtering Controls */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 w-full xl:w-auto">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="রসিদ/ভাউচার নং বা দাতা/গ্রহীতা"
                value={txSearch}
                onChange={(e) => {
                  setTxSearch(e.target.value);
                  setTxPage(1);
                }}
                className="pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs w-full focus:outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700"
              />
            </div>

            {/* Filter Type */}
            <select
              value={txFilterType}
              onChange={(e) => {
                setTxFilterType(e.target.value);
                setTxPage(1);
              }}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-700 w-full sm:w-auto"
            >
              <option value="all">সকল লেনদেন</option>
              <option value="income">শুধুমাত্র আয় (Income)</option>
              <option value="expense">শুধুমাত্র ব্যয় (Expense)</option>
            </select>

            {/* Date range filter */}
            <div className="flex items-center gap-1.5 text-xs w-full sm:w-auto justify-between sm:justify-start">
              <input
                type="date"
                value={txStartDate}
                onChange={(e) => {
                  setTxStartDate(e.target.value);
                  setTxPage(1);
                }}
                className="px-2 py-1.5 border border-slate-200 rounded-lg text-xs w-full sm:w-auto"
              />
              <span className="text-slate-400 shrink-0">থেকে</span>
              <input
                type="date"
                value={txEndDate}
                onChange={(e) => {
                  setTxEndDate(e.target.value);
                  setTxPage(1);
                }}
                className="px-2 py-1.5 border border-slate-200 rounded-lg text-xs w-full sm:w-auto"
              />
            </div>

            <button 
              onClick={() => {
                setTxSearch('');
                setTxStartDate('');
                setTxEndDate('');
                setTxFilterType('all');
                setTxPage(1);
              }}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-600 transition-colors w-full sm:w-auto text-center"
              title="ফিল্টার মুছে ফেলুন"
            >
              মুছে ফেলুন
            </button>
          </div>
        </div>

        {/* Table Container */}
        <div className="overflow-x-auto rounded-xl border border-slate-100 -mx-4 sm:mx-0">
          <div className="inline-block min-w-full align-middle">
            <table className="min-w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-600 font-bold">
                  <th className="p-3 sm:p-4 text-center w-12 whitespace-nowrap">প্রকার</th>
                  <th className="p-3 sm:p-4 whitespace-nowrap">তারিখ</th>
                  <th className="p-3 sm:p-4 whitespace-nowrap">রসিদ/ভাউচার নং</th>
                  <th className="p-3 sm:p-4 whitespace-nowrap">নাম (দাতা/গ্রহীতা)</th>
                  <th className="p-3 sm:p-4 min-w-[150px]">খাত ও বিবরণ</th>
                  <th className="p-3 sm:p-4 text-right whitespace-nowrap">টাকার পরিমাণ</th>
                  <th className="p-3 sm:p-4 text-center whitespace-nowrap w-16">প্রিন্ট</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-slate-400">
                      কোনো লেনদেনের তথ্য পাওয়া যায়নি।
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx._id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-3 sm:p-4 text-center whitespace-nowrap">
                        {tx.type === 'income' ? (
                          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-full font-bold inline-block">আয়</span>
                        ) : (
                          <span className="px-2.5 py-1 bg-rose-50 text-rose-800 border border-rose-100 rounded-full font-bold inline-block">ব্যয়</span>
                        )}
                      </td>
                      <td className="p-3 sm:p-4 whitespace-nowrap">{formatBanglaNumber(tx.date)}</td>
                      <td className="p-3 sm:p-4 font-mono font-bold text-emerald-950 whitespace-nowrap">
                        <div>
                          {tx.type === 'income' ? tx.receiptNo : tx.voucherNo}
                        </div>
                        {tx.type === 'expense' && tx.advanceNo && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                            অগ্রিম সমন্বয় ({tx.advanceNo})
                          </span>
                        )}
                      </td>
                      <td className="p-3 sm:p-4 font-semibold text-slate-800 whitespace-nowrap">
                        {tx.type === 'income' ? tx.payerName : tx.receiverName}
                      </td>
                      <td className="p-3 sm:p-4">
                        <div className="text-slate-800 font-bold">
                          {tx.items.map(it => it.head).join(', ')}
                        </div>
                        {tx.accountNumber && (
                          <span className="inline-block text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 mt-1">
                            🏦 {tx.fundNameBn || tx.fundName || tx.accountNumber} ({tx.accountNumber.slice(-4)})
                          </span>
                        )}
                        {tx.description && (
                          <span className="text-[10px] text-slate-400 block font-normal mt-0.5">{tx.description}</span>
                        )}
                      </td>
                      <td className={`p-3 sm:p-4 text-right font-black text-sm whitespace-nowrap ${tx.type === 'income' ? 'text-emerald-800' : 'text-rose-800'}`}>
                        ৳ {formatBanglaNumber((tx.totalIncome || tx.totalExpense || 0).toLocaleString('bn-BD'))}
                      </td>
                      <td className="p-3 sm:p-4 text-center whitespace-nowrap flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => onPrint(tx)}
                          className="p-1 hover:bg-slate-100 rounded-lg text-emerald-800 transition-colors"
                          title="প্রিন্ট করুন"
                        >
                          <Printer className="w-4.5 h-4.5" />
                        </button>
                        {tx.status !== 'approved' && onEdit && (
                          <button
                            onClick={() => onEdit(tx)}
                            className="p-1 hover:bg-slate-105 rounded-lg text-blue-800 transition-colors"
                            title="সম্পাদনা করুন"
                          >
                            <Edit className="w-4.5 h-4.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {txTotalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 pt-4 gap-3">
            <p className="text-xs text-slate-500 font-bold">
              পৃষ্ঠা {formatBanglaNumber(txPage)} / {formatBanglaNumber(txTotalPages)}
            </p>
            <div className="flex items-center gap-1">
              <button
                disabled={txPage === 1}
                onClick={() => setTxPage(prev => Math.max(prev - 1, 1))}
                className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={txPage === txTotalPages}
                onClick={() => setTxPage(prev => Math.min(prev + 1, txTotalPages))}
                className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
