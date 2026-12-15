import Link from "next/link";
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Building2,
  CheckCircle2,
  GraduationCap,
  Languages,
  School,
  Sparkles,
} from "lucide-react";
import siteConfig from "@/config/siteConfig";

const ICON_MAP = {
  BookOpen,
  BookMarked,
  Sparkles,
  GraduationCap,
  School,
  Languages,
};

export default function FeaturedSections() {
  const { departments } = siteConfig.prospectus;
  const hifzDepartments = departments.items.filter(
    (item) => item.category === "hifz",
  );
  const academicDepartments = departments.items.filter(
    (item) => item.category === "academic" || item.category === "special",
  );

  const renderDepartmentCard = (dept) => {
    const IconComponent = ICON_MAP[dept.iconName] || BookOpen;
    return (
      <article
        key={dept.id}
        className="group bg-surface-card border border-border-soft rounded-2xl p-6 shadow-xs hover:shadow-lg hover:border-accent transition-all duration-300 flex flex-col justify-between relative overflow-hidden"
      >
        <div className="absolute top-0 inset-x-0 h-1 bg-brand-gradient-accent opacity-80 group-hover:opacity-100 transition-opacity" />

        <div>
          <div className="flex items-start justify-between gap-3 mb-4">
            <span className="w-11 h-11 rounded-xl bg-surface-tint border border-border-soft flex items-center justify-center text-primary dark:text-accent-soft group-hover:bg-primary group-hover:text-white transition-colors shrink-0">
              <IconComponent className="w-5 h-5" />
            </span>
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-surface-tint text-primary dark:text-accent-soft border border-border-soft">
              বিভাগ {dept.numberBn}
            </span>
          </div>

          <h4 className="text-lg font-extrabold text-primary dark:text-accent-soft leading-snug">
            {dept.titleBn}
          </h4>
          <p className="text-xs sm:text-sm font-bold text-accent mt-1">
            {dept.subLabelBn}
          </p>
          <p className="text-sm text-text-body leading-relaxed mt-3 text-justify">
            {dept.descriptionBn}
          </p>
        </div>

        <div className="mt-5 pt-3.5 border-t border-border-soft/50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {dept.modes.map((mode) => (
              <span
                key={mode}
                className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-surface-subtle text-primary dark:text-accent-soft border border-border-soft/80"
              >
                {mode}
              </span>
            ))}
          </div>
          <Link
            href="/academics"
            className="inline-flex items-center gap-1 text-xs font-bold text-primary dark:text-accent-soft hover:text-accent transition-colors"
          >
            <span>বিস্তারিত</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </article>
    );
  };

  return (
    <section className="relative py-16 sm:py-20 bg-surface-subtle border-b border-border-soft/40 transition-colors font-bornomala">
      <div className="site-container space-y-12">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="badge-accent">
            <Building2 className="w-3.5 h-3.5" />
            <span>{departments.subtitleEn}</span>
          </span>
          <h2 className="heading-primary dark:text-accent-soft">
            {departments.titleBn}
          </h2>
          <p className="text-sm sm:text-base text-text-muted">
            কুরআনুল কারীমের বিশুদ্ধ তিলাওয়াত, হিফজ এবং আধুনিক সাধারণ শিক্ষার সমন্বয়ে পরিচালিত ৬টি সুসংগঠিত বিভাগ।
          </p>

          {/* Program Modes */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            {departments.programModes.map((mode) => (
              <span
                key={mode}
                className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs sm:text-sm font-bold bg-primary text-white shadow-2xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-accent-soft" />
                <span>{mode}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Group 1: Hifz & Quran Departments (#hifz) */}
        <div id="hifz" className="scroll-mt-24 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-soft/60">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-lg sm:text-xl font-black text-primary dark:text-accent-soft">
                  কুরআন ও হিফজ বিভাগসমূহ
                </h3>
                <p className="text-xs font-medium text-text-muted">
                  Pre-Hifz, Hifzul Quran &amp; 6-Month Special Hifz Wing
                </p>
              </div>
            </div>
            <Link
              href="/academics#levels"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-primary dark:text-accent-soft hover:text-accent transition-colors"
            >
              <span>একাডেমিক পেজ দেখুন</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {hifzDepartments.map(renderDepartmentCard)}
          </div>
        </div>

        {/* Group 2: Academic & Special Language Departments (#academic) */}
        <div id="academic" className="scroll-mt-24 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border-soft/60">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-accent text-white flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-lg sm:text-xl font-black text-primary dark:text-accent-soft">
                  ইবতেদায়ী, মুতাওয়াসসিতা ও বিশেষ কোর্স
                </h3>
                <p className="text-xs font-medium text-text-muted">
                  Ibtedayi (Play–Class 5), Mutawassita (Class 6–10) &amp; Special Arabic Course
                </p>
              </div>
            </div>
            <Link
              href="/admission"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-primary dark:text-accent-soft hover:text-accent transition-colors"
            >
              <span>বয়সসীমা ও ফি দেখুন</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {academicDepartments.map(renderDepartmentCard)}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/admission/form"
            className="btn-primary text-xs sm:text-sm py-3 px-6"
          >
            <GraduationCap className="w-4 h-4" />
            <span>অনলাইন ভর্তি আবেদন করুন</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/academics"
            className="btn-secondary text-xs sm:text-sm py-3 px-5"
          >
            <span>সকল বিভাগ ও পাঠদান পদ্ধতি</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
