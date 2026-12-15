"use client";

import { useState } from "react";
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

export default function EducationLevels() {
  const { departments } = siteConfig.prospectus;
  const [activeCategory, setActiveCategory] = useState("all");

  const filteredDepartments =
    activeCategory === "all"
      ? departments.items
      : departments.items.filter((item) => item.category === activeCategory);

  return (
    <div className="site-container">
      {/* Section Heading */}
      <div className="text-center mb-8 sm:mb-10">
        <span className="badge-accent mb-3">
          <Building2 className="w-3.5 h-3.5" />
          <span>{departments.subtitleEn}</span>
        </span>
        <h1 className="heading-primary dark:text-accent-soft">
          {departments.titleBn}
        </h1>
        <p className="text-sm text-text-muted mt-2 max-w-2xl mx-auto">
          কুরআন-সুন্নাহর বিশুদ্ধ শিক্ষা ও সমকালীন আধুনিক কারিকুলামের সমন্বয়ে পরিচালিত ৬টি সুসংগঠিত বিভাগ।
        </p>
        <div className="w-24 h-1 bg-accent mx-auto mt-4 rounded-full relative">
          <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-primary rotate-45 border border-border-soft" />
        </div>

        {/* Program Modes Banner */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <span className="text-xs sm:text-sm font-bold text-text-muted">
            পরিচালনা ব্যবস্থা:
          </span>
          {departments.programModes.map((mode) => (
            <span
              key={mode}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm font-bold bg-primary text-white shadow-2xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-accent-soft" />
              <span>{mode}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
        {departments.categories.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer border ${
                isActive
                  ? "bg-primary text-white border-primary shadow-sm"
                  : "bg-surface-card text-text-body border-border-soft hover:bg-surface-tint hover:text-primary dark:hover:text-accent-soft"
              }`}
            >
              {cat.labelBn}
            </button>
          );
        })}
      </div>

      {/* 6 Authentic Department Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDepartments.map((dept) => {
          const IconComponent = ICON_MAP[dept.iconName] || BookOpen;
          return (
            <article
              key={dept.id}
              className="group bg-surface-card border border-border-soft rounded-2xl p-6 shadow-sm hover:shadow-lg hover:border-accent transition-all duration-300 flex flex-col justify-between relative overflow-hidden"
            >
              <div className="absolute top-0 inset-x-0 h-1 bg-brand-gradient-accent opacity-80 group-hover:opacity-100 transition-opacity" />

              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-surface-tint border border-border-soft flex items-center justify-center text-primary dark:text-accent-soft group-hover:bg-primary group-hover:text-white transition-colors shrink-0">
                    <IconComponent className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-surface-tint text-primary dark:text-accent-soft border border-border-soft">
                    বিভাগ {dept.numberBn}
                  </span>
                </div>

                <h2 className="text-lg sm:text-xl font-extrabold text-primary dark:text-accent-soft leading-snug">
                  {dept.titleBn}
                </h2>
                <p className="text-xs sm:text-sm font-bold text-accent mt-1">
                  {dept.subLabelBn}
                </p>
                <p className="text-[11px] font-medium text-text-muted mt-0.5 mb-3">
                  {dept.titleEn}
                </p>

                <p className="text-sm text-text-body leading-relaxed text-justify">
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
                  href="/admission/form"
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary dark:text-accent-soft hover:text-accent transition-colors"
                >
                  <span>ভর্তি আবেদন</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
