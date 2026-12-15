"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  GraduationCap,
  HandHeart,
  Languages,
  Library,
  MapPin,
  MonitorPlay,
  Quote,
  ShieldCheck,
  Sparkles,
  Target,
  UserCheck,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import siteConfig from "@/config/siteConfig";
import { PrincipalSignature } from "@/components/shared/print/PrintSignatures";

const HOME_HIGHLIGHTS = [
  {
    icon: GraduationCap,
    tag: "দক্ষ শিক্ষকমণ্ডলী",
    title: "বিদেশি বিশ্ববিদ্যালয় থেকে ডিগ্রিপ্রাপ্ত শিক্ষক",
    description:
      "বিদেশি বিশ্ববিদ্যালয় থেকে ডিগ্রিপ্রাপ্ত, অভিজ্ঞ ও আন্তরিক শিক্ষকমণ্ডলী দ্বারা মাতৃ স্নেহে ধৈর্যসহকারে পাঠদান।",
  },
  {
    icon: Languages,
    tag: "দ্বিভাষিক দক্ষতা",
    title: "আরবি ও ইংরেজি ভার্সনে ক্লাস",
    description:
      "আরবি ও ইংরেজি ক্লাস আরবি ও ইংরেজি ভার্সনে প্রদান এবং আরবি, বাংলা ও ইংরেজি হস্তলিপির নিয়মিত অনুশীলন।",
  },
  {
    icon: MonitorPlay,
    tag: "ডিজিটাল শিক্ষা",
    title: "মাল্টিমিডিয়া ক্লাসরুম ও কম্পিউটার প্রশিক্ষণ",
    description:
      "মাল্টিমিডিয়া ক্লাসরুমের সুবিধা, প্রতি ক্লাসেই পূর্ব পাঠের পর্যালোচনা এবং শিক্ষার্থীদের কম্পিউটার প্রশিক্ষণের বিশেষ ব্যবস্থা।",
  },
  {
    icon: ShieldCheck,
    tag: "নিরাপদ ক্যাম্পাস",
    title: "সিসি ক্যামেরা ও সার্বক্ষণিক নিরাপত্তা প্রহরী",
    description:
      "সার্বক্ষণিক সিসি ক্যামেরা দ্বারা পর্যবেক্ষণ, নিরাপত্তা প্রহরী, আইপিএস/জেনারেটর এবং নিজস্ব পরিবহনের সু-ব্যবস্থা।",
  },
  {
    icon: Library,
    tag: "প্রতিভা বিকাশ",
    title: "আলাদা পাঠাগার ও সাপ্তাহিক বক্তৃতা প্রশিক্ষণ",
    description:
      "উন্মুক্ত পড়াশোনার জন্য আলাদা পাঠাগার, প্রতি শনিবার বাধ্যতামূলক আঞ্জুমানে বক্তৃতা প্রশিক্ষণ এবং শিক্ষা সফরের ব্যবস্থা।",
  },
  {
    icon: HandHeart,
    tag: "মানবিক সহায়তা",
    title: "এতিমদের জন্য সম্পূর্ণ ফ্রি ব্যবস্থা",
    description:
      "বিভিন্ন স্পন্সরের মাধ্যমে এতিম শিক্ষার্থীদের জন্য সম্পূর্ণ ফ্রি পড়ালেখা ও আবাসনের ব্যবস্থা।",
  },
];

export default function WhyChooseUs() {
  const { language } = useLanguage();
  const isArabic = language === "ar";
  const langKey = language === "en" || language === "ar" ? language : "bn";

  const { principalMessage, guardianAndVision } = siteConfig.prospectus;
  const { aimObjective, locationFeature } = guardianAndVision;
  const { principal } = principalMessage;

  const badgeLabel =
    principalMessage.badge[langKey] || principalMessage.badge.bn;
  const headingLabel =
    principalMessage.heading[langKey] || principalMessage.heading.bn;
  const principalName = principal.name[langKey] || principal.name.bn;
  const principalDesignation =
    principal.designation[langKey] || principal.designation.bn;
  const institutionName =
    langKey === "en"
      ? siteConfig.name.headerEn
      : langKey === "ar"
        ? siteConfig.name.ar
        : siteConfig.name.headerBn;

  const ctaLabels = {
    about:
      langKey === "en"
        ? "About the Institution"
        : langKey === "ar"
          ? "تعرف على المؤسسة"
          : "প্রতিষ্ঠান সম্পর্কে বিস্তারিত",
    vision:
      langKey === "en"
        ? "Aim & Objectives"
        : langKey === "ar"
          ? "الأهداف والرسالة"
          : "লক্ষ্য ও উদ্দেশ্য",
  };

  return (
    <section
      id="features"
      dir={isArabic ? "rtl" : "ltr"}
      className="relative py-16 sm:py-20 bg-surface-card border-b border-border-soft/40 transition-colors scroll-mt-24 font-bornomala"
    >
      <div className="site-container space-y-14">
        {/* Part 1: Editorial Principal's Bani Showcase + Aim & Location */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Principal's Bani Editorial Card (7 Cols) */}
          <div className="lg:col-span-7 relative rounded-2xl bg-surface-tint/65 dark:bg-surface-subtle border border-border-soft shadow-sm overflow-hidden flex flex-col justify-between">
            {/* Top Brand Accent Bar */}
            <div className="h-1.5 w-full bg-brand-gradient-accent" />

            {/* Subtle Decorative Watermark Quote */}
            <Quote
              aria-hidden="true"
              className={`pointer-events-none select-none absolute top-10 ${isArabic ? "left-6" : "right-6"
                } w-24 h-24 text-primary/[0.05] dark:text-accent/[0.08]`}
            />

            <div className="relative z-10 p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6">
              {/* Top Pill Badge & Editorial Header */}
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-card border border-border-soft text-primary dark:text-accent-soft text-xs font-extrabold shadow-2xs">
                  <Award className="w-3.5 h-3.5 text-accent shrink-0" />
                  <span>{badgeLabel}</span>
                </div>
                <h2 className="heading-secondary text-xl sm:text-2xl text-primary dark:text-accent-soft leading-snug">
                  {headingLabel}
                </h2>
              </div>

              {/* Two-Part Editorial Layout: Principal Profile + Message Body */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 sm:gap-6 items-start">
                {/* 1. Principal Profile Column (4 Cols) */}
                <div className="sm:col-span-4 rounded-2xl bg-surface-card border border-border-soft p-4 sm:p-5 text-center shadow-2xs flex flex-col items-center">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl p-1 bg-gradient-to-tr from-primary via-accent to-border-soft shadow-md mb-3.5">
                    <div className="w-full h-full rounded-[13px] bg-surface-tint dark:bg-surface-subtle overflow-hidden flex items-center justify-center">
                      {principal.photo ? (
                        <Image
                          src={principal.photo}
                          alt={principalName}
                          width={112}
                          height={112}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-primary dark:text-accent-soft">
                          <UserCheck className="w-10 h-10 text-accent mb-1" />
                          <span className="text-[10px] font-extrabold tracking-widest uppercase text-primary/70 dark:text-accent-soft/80">
                            {siteConfig.name.short}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <h3 className="text-sm sm:text-base font-black text-primary dark:text-text-body leading-snug">
                    {principalName}
                  </h3>
                  <span className="inline-flex items-center mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-surface-tint text-primary dark:text-accent-soft border border-border-soft">
                    {principalDesignation}
                  </span>
                  <p className="text-[11px] font-semibold text-text-muted mt-2 leading-snug">
                    {institutionName}
                  </p>
                </div>

                {/* 2. Message Body Column (8 Cols) */}
                <div className="sm:col-span-8 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
                        <Quote className="w-3.5 h-3.5" />
                      </span>
                      <p className="text-base sm:text-lg font-extrabold text-primary dark:text-accent-soft">
                        {principalMessage.greeting}
                      </p>
                    </div>

                    <p className="text-sm sm:text-[15px] text-text-body leading-relaxed text-justify">
                      {principalMessage.body}
                    </p>
                  </div>

                  {/* Clean Signature Footer */}
                  <div className="pt-3.5 border-t border-border-soft/70 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-xs sm:text-sm font-black text-primary dark:text-accent-soft">
                        {principalName}
                      </p>
                      <p className="text-[11px] font-semibold text-text-muted">
                        {principalDesignation}, {institutionName}
                      </p>
                    </div>


                  </div>
                </div>
              </div>

              {/* Card Action Footer */}
              <div className="pt-4 border-t border-border-soft/60 flex flex-wrap items-center gap-3">
                <Link
                  href="/about"
                  className="btn-navy text-xs sm:text-sm py-2.5 px-5"
                >
                  <span>{ctaLabels.about}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
                <Link
                  href="/about#vision"
                  className="btn-secondary text-xs sm:text-sm py-2.5 px-4"
                >
                  <span>{ctaLabels.vision}</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column: Aim & Objective + Campus Location (5 Cols) */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Aim & Objective */}
            <div className="flex-1 bg-brand-gradient text-white rounded-2xl p-6 shadow-md border border-border-soft/30">
              <div className="flex items-center gap-3 mb-3">
                <span className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-amber-200 shrink-0">
                  <Target className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-lg font-extrabold text-white">
                    {aimObjective.titleBn}
                  </h3>
                  <p className="text-xs text-accent-soft">
                    {aimObjective.titleEn}
                  </p>
                </div>
              </div>
              <p className="text-sm sm:text-base text-slate-100 leading-relaxed font-medium">
                {aimObjective.text}
              </p>
            </div>

            {/* Campus Location Feature */}
            <div className="flex-1 bg-surface-subtle border border-border-soft rounded-2xl p-6 shadow-xs">
              <div className="flex items-center gap-3 mb-3">
                <span className="w-10 h-10 rounded-xl bg-surface-tint border border-border-soft flex items-center justify-center text-primary dark:text-accent-soft shrink-0">
                  <MapPin className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-lg font-extrabold text-primary dark:text-accent-soft">
                    {locationFeature.titleBn}
                  </h3>
                  <p className="text-xs text-text-muted">
                    {locationFeature.addressLine}
                  </p>
                </div>
              </div>
              <p className="text-sm text-text-body leading-relaxed">
                {locationFeature.text}
              </p>
            </div>
          </div>
        </div>

        {/* Part 2: Verified Teaching & Campus Highlights */}
        <div>
          <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
            <span className="badge-accent">
              <Sparkles className="w-3.5 h-3.5" />
              <span>পাঠদান পদ্ধতি ও বিশেষ সুবিধাসমূহ</span>
            </span>
            <h2 className="heading-primary dark:text-accent-soft">
              আমাদের মূল বৈশিষ্ট্য ও ক্যাম্পাস সুবিধা
            </h2>
            <p className="text-sm text-text-muted">
              কুরআন-সুন্নাহর সঠিক পথনির্দেশনা, আধুনিক পাঠদান পদ্ধতি ও নিরাপদ ক্যাম্পাস পরিবেশের সমন্বয়।
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {HOME_HIGHLIGHTS.map((item) => {
              const IconComponent = item.icon;
              return (
                <div
                  key={item.title}
                  className="group bg-surface-subtle border border-border-soft rounded-2xl p-6 hover:border-accent hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <span className="w-11 h-11 rounded-xl bg-surface-card border border-border-soft flex items-center justify-center text-accent group-hover:bg-primary group-hover:text-white transition-colors">
                        <IconComponent className="w-5 h-5" />
                      </span>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-surface-card border border-border-soft text-primary dark:text-accent-soft">
                        {item.tag}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-primary dark:text-accent-soft mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-text-body leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/about#features"
              className="btn-secondary text-xs sm:text-sm py-2.5 px-5"
            >
              <span>সকল সুবিধাসমূহ দেখুন</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
            <Link
              href="/academics"
              className="btn-primary text-xs sm:text-sm py-2.5 px-5"
            >
              <span>শিক্ষা কার্যক্রম দেখুন</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
