import { AlertCircle, Banknote, Receipt, Table2 } from "lucide-react";
import siteConfig from "@/config/siteConfig";

export default function FeeStructure() {
  const { feeStructure } = siteConfig.prospectus;

  return (
    <div className="site-container">
      {/* Section Heading */}
      <div className="text-center mb-10 sm:mb-12">
        <span className="badge-accent mb-3">
          <Table2 className="w-3.5 h-3.5" />
          <span>{feeStructure.subtitleEn}</span>
        </span>
        <h2 className="heading-primary dark:text-accent-soft">
          {feeStructure.titleBn}
        </h2>
        <div className="w-24 h-1 bg-accent mx-auto mt-4 rounded-full relative">
          <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-primary rotate-45 border border-border-soft" />
        </div>
      </div>

      {/* Responsive Horizontally Scrollable Fee Table */}
      <div className="bg-surface-card border border-border-soft rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-sm">
            <thead>
              <tr className="bg-primary text-white">
                {feeStructure.headers.map((header, idx) => (
                  <th
                    key={header}
                    className={`px-4 py-3.5 font-bold whitespace-nowrap border-b border-primary-dark/40 ${
                      idx <= 1 ? "text-left" : "text-center"
                    }`}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft/40">
              {feeStructure.rows.map((row) => (
                <tr
                  key={row.className}
                  className="odd:bg-surface-card even:bg-surface-subtle hover:bg-surface-tint/60 transition-colors"
                >
                  <td className="px-4 py-3 font-extrabold text-primary dark:text-accent-soft whitespace-nowrap">
                    {row.className}
                  </td>
                  <td className="px-4 py-3 text-text-body font-medium whitespace-nowrap">
                    {row.age}
                  </td>
                  <td className="px-4 py-3 text-center text-text-body font-semibold whitespace-nowrap">
                    {row.sessionNew}
                  </td>
                  <td className="px-4 py-3 text-center text-text-muted font-medium whitespace-nowrap">
                    {row.sessionOld}
                  </td>
                  <td className="px-4 py-3 text-center text-text-body font-semibold whitespace-nowrap">
                    {row.monthlyNew}
                  </td>
                  <td className="px-4 py-3 text-center font-extrabold text-primary dark:text-accent-soft bg-surface-tint/40 whitespace-nowrap">
                    {row.totalNew}
                  </td>
                  <td className="px-4 py-3 text-center font-bold text-text-body whitespace-nowrap">
                    {row.totalOld}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Additional Fees Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {feeStructure.additionalFees.map((fee) => (
          <div
            key={fee.label}
            className="bg-surface-card border border-border-soft rounded-xl p-4 shadow-2xs flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-surface-tint border border-border-soft flex items-center justify-center text-primary dark:text-accent-soft shrink-0">
                <Receipt className="w-4 h-4" />
              </span>
              <span className="text-xs sm:text-sm font-bold text-text-body leading-snug">
                {fee.label}
              </span>
            </div>
            <span className="text-base sm:text-lg font-black text-primary dark:text-accent-soft whitespace-nowrap">
              {fee.amount}
            </span>
          </div>
        ))}
      </div>

      {/* Late Fee Policy Notice */}
      <div className="mt-5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/70 p-4 sm:p-5 flex items-start gap-3.5">
        <span className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
          <AlertCircle className="w-5 h-5" />
        </span>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300 mb-1 flex items-center gap-1.5">
            <Banknote className="w-3.5 h-3.5" />
            <span>বেতন ও আবাসিক ফি পরিশোধের নিয়মাবলী</span>
          </p>
          <p className="text-xs sm:text-sm font-semibold text-amber-950 dark:text-amber-100 leading-relaxed">
            {feeStructure.lateFeeNote}
          </p>
        </div>
      </div>
    </div>
  );
}
