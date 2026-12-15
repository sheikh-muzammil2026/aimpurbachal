import Link from "next/link";
import { ArrowRight, CalendarDays, FileCheck2 } from "lucide-react";

export default function RoutineSection() {
  return (
    <div className="site-container">
      <div className="text-center mb-8 sm:mb-10 space-y-3">
        <span className="badge-accent">
          <CalendarDays className="w-3.5 h-3.5" />
          <span>Class &amp; Examination Schedule</span>
        </span>
        <h2 className="heading-primary dark:text-accent-soft">
          ক্লাস ও পরীক্ষার রুটিন
        </h2>
        <p className="text-sm text-text-muted max-w-2xl mx-auto">
          শ্রেণিভিত্তিক পরীক্ষার সময়সূচি এবং প্রকাশিত ফলাফল সরাসরি অনলাইনে দেখুন।
        </p>
        <div className="w-24 h-1 bg-accent mx-auto mt-3 rounded-full relative">
          <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-primary rotate-45 border border-border-soft" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        <div className="bg-surface-card border border-border-soft rounded-2xl p-6 sm:p-7 shadow-sm flex flex-col justify-between">
          <div>
            <span className="w-12 h-12 rounded-xl bg-surface-tint border border-border-soft flex items-center justify-center text-primary dark:text-accent-soft mb-4">
              <CalendarDays className="w-6 h-6" />
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-primary dark:text-accent-soft mb-2">
              শ্রেণিভিত্তিক পরীক্ষার রুটিন
            </h3>
            <p className="text-sm text-text-body leading-relaxed">
              চলতি শিক্ষাবর্ষের সাময়িক, মডেল টেস্ট ও বার্ষিক পরীক্ষার সর্বশেষ অনুমোদিত রুটিন শ্রেণি ও বিভাগ অনুযায়ী দেখুন।
            </p>
          </div>
          <div className="mt-6">
            <Link
              href="/academics/routine/class-wise"
              className="btn-primary text-xs sm:text-sm py-2.5 px-5"
            >
              <span>পরীক্ষার রুটিন দেখুন</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="bg-surface-card border border-border-soft rounded-2xl p-6 sm:p-7 shadow-sm flex flex-col justify-between">
          <div>
            <span className="w-12 h-12 rounded-xl bg-surface-tint border border-border-soft flex items-center justify-center text-accent mb-4">
              <FileCheck2 className="w-6 h-6" />
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-primary dark:text-accent-soft mb-2">
              অনলাইন ফলাফল ও নম্বরপত্র
            </h3>
            <p className="text-sm text-text-body leading-relaxed">
              শিক্ষার্থীর আইডি দিয়ে সাময়িক পরীক্ষা, ক্লাস টেস্ট (CT), মডেল টেস্ট এবং চূড়ান্ত সমন্বিত নম্বরপত্র সরাসরি যাচাই করুন।
            </p>
          </div>
          <div className="mt-6">
            <Link
              href="/results"
              className="btn-secondary text-xs sm:text-sm py-2.5 px-5"
            >
              <span>ফলাফল পোর্টাল দেখুন</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
