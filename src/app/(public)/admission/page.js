import Link from "next/link";
import { ArrowRight, GraduationCap } from "lucide-react";
import siteConfig, { getSiteMetadata } from "@/config/siteConfig";
import FeeStructure from "@/components/public/admission/FeeStructure";
import AdmissionRequirements from "@/components/public/admission/AdmissionRequirements";
import AdmissionRules from "@/components/public/admission/AdmissionRules";
import HashScrollHandler from "@/components/layout/HashScrollHandler";

export const metadata = getSiteMetadata({ title: "ভর্তি তথ্য | Admission" });

const HASH_ALIAS = {
  timeline: "fees",
  test: "process",
  requirements: "process",
  rules: "terms",
};

export default function AdmissionPage() {
  return (
    <div className="page-wrapper scroll-smooth">
      <HashScrollHandler legacyAliases={HASH_ALIAS} />

      {/* Top Admission Hero Header */}
      <section className="py-10 sm:py-12 border-b border-border-soft/40 bg-surface-card">
        <div className="site-container">
          <div className="rounded-3xl bg-brand-gradient text-white p-7 sm:p-10 shadow-lg border border-border-soft/30 text-center max-w-5xl mx-auto">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-surface-tint mb-4">
              <GraduationCap className="w-4 h-4 text-accent-soft" />
              <span>
                ভর্তি নির্দেশিকা •{" "}
                {siteConfig.prospectus.departments.programModes.join(", ")}
              </span>
            </span>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white leading-snug">
              {siteConfig.name.headerBn} — ভর্তি তথ্য ও ফি কাঠামো
            </h1>
            <p className="text-sm sm:text-base text-surface-tint/90 mt-3 max-w-2xl mx-auto leading-relaxed">
              শ্রেণিভিত্তিক বয়সসীমা, একাডেমিক ও আবাসিক ফি, আবেদনের প্রয়োজনীয় কাগজপত্র, প্রাতিষ্ঠানিক ইউনিফর্ম এবং অভিভাবকদের জ্ঞাতব্য নিয়মাবলী।
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
              <Link
                href={siteConfig.admissionConfig.formRoute || "/admission/form"}
                className="btn-primary text-sm"
              >
                <GraduationCap className="w-4 h-4" />
                <span>অনলাইন ভর্তি আবেদন ফরম</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#fees"
                className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-xs sm:text-sm transition-colors"
              >
                বয়সসীমা ও ফি
              </a>
              <a
                href="#process"
                className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-xs sm:text-sm transition-colors"
              >
                কাগজপত্র ও ইউনিফর্ম
              </a>
              <a
                href="#terms"
                className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-xs sm:text-sm transition-colors"
              >
                অভিভাবকদের নিয়মাবলী
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 1. Class-Wise Age & Academic Fee Structure (#fees) */}
      <section
        id="fees"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-surface-subtle"
      >
        <FeeStructure />
      </section>

      {/* 2. Admission Requirements & Uniform (#process / #requirements) */}
      <section
        id="process"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-surface-card"
      >
        <div id="requirements" className="scroll-mt-24" />
        <AdmissionRequirements />
      </section>

      {/* 3. General Guardian & Academic Rules (#terms / #rules) */}
      <section
        id="terms"
        className="py-12 sm:py-16 scroll-mt-24 bg-surface-subtle"
      >
        <div id="rules" className="scroll-mt-24" />
        <AdmissionRules />
      </section>
    </div>
  );
}
