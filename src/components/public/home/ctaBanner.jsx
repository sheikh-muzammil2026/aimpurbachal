import Link from "next/link";
import {
  ArrowRight,
  Award,
  GraduationCap,
  HandHeart,
  Landmark,
  PhoneCall,
  Shield,
  Smartphone,
  UserCheck,
} from "lucide-react";
import siteConfig from "@/config/siteConfig";

export default function HomeCtaBanner() {
  const { governingBody, donationAndContact } = siteConfig.prospectus;
  const { donation } = donationAndContact;

  const previewLeaders = governingBody.members.filter((m) =>
    ["president", "principal", "vice-principal"].includes(m.id),
  );

  return (
    <section className="py-16 sm:py-20 bg-surface-card border-t border-border-soft/40 transition-colors font-bornomala">
      <div className="site-container space-y-12">
        {/* Part 1: Leadership / Governing Body Preview */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="badge-accent mb-2.5">
                <Shield className="w-3.5 h-3.5" />
                <span>{governingBody.subtitleEn}</span>
              </span>
              <h2 className="heading-primary dark:text-accent-soft">
                {governingBody.titleBn}
              </h2>
            </div>
            <Link
              href="/about#committee"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-primary dark:text-accent-soft hover:text-accent transition-colors"
            >
              <span>সম্পূর্ণ পরিচালনা পর্ষদ দেখুন</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {previewLeaders.map((leader) => {
              const IconComponent =
                leader.id === "president"
                  ? Award
                  : leader.id === "principal"
                    ? GraduationCap
                    : UserCheck;
              const isPresident = leader.id === "president";

              return (
                <div
                  key={leader.id}
                  className={`rounded-2xl p-6 border transition-all flex flex-col justify-between ${
                    isPresident
                      ? "bg-brand-gradient-dark text-white border-gold-accent/40 shadow-md"
                      : "bg-surface-subtle text-text-body border-border-soft hover:border-accent shadow-xs"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <span
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                          isPresident
                            ? "bg-white/10 border border-gold-accent/40 text-amber-200"
                            : "bg-surface-card border border-border-soft text-primary dark:text-accent-soft"
                        }`}
                      >
                        <IconComponent className="w-5 h-5" />
                      </span>
                      <span
                        className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                          isPresident
                            ? "bg-gold-accent/20 text-amber-200 border border-gold-accent/40"
                            : "bg-surface-tint text-primary dark:text-accent-soft border border-border-soft"
                        }`}
                      >
                        {leader.roleBn}
                      </span>
                    </div>

                    <h3
                      className={`text-lg sm:text-xl font-black ${
                        isPresident
                          ? "text-white"
                          : "text-primary dark:text-text-body"
                      }`}
                    >
                      {leader.nameBn}
                    </h3>
                    {leader.credentialBn ? (
                      <p
                        className={`text-xs sm:text-sm mt-1.5 font-medium ${
                          isPresident ? "text-accent-soft" : "text-text-muted"
                        }`}
                      >
                        {leader.credentialBn}
                      </p>
                    ) : (
                      <p
                        className={`text-xs mt-1.5 font-medium ${
                          isPresident ? "text-slate-300" : "text-text-muted"
                        }`}
                      >
                        {leader.roleEn} • {siteConfig.name.short}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Part 2: Admission CTA & Zakat / Orphan Fund Split Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Admission CTA Card */}
          <div className="lg:col-span-7 relative rounded-3xl bg-brand-gradient text-white p-7 sm:p-10 border border-border-soft/30 shadow-xl overflow-hidden flex flex-col justify-between">
            <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-accent/25 blur-3xl" />
            <div className="relative z-10 space-y-4">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-surface-tint">
                <GraduationCap className="w-3.5 h-3.5 text-accent-soft" />
                <span>ভর্তি চলছে • আবাসিক, অনাবাসিক ও ডে-কেয়ার</span>
              </span>

              <h2 className="text-2xl sm:text-3xl font-black text-white leading-snug">
                দ্বীনি ও আধুনিক শিক্ষার সমন্বয়ে আপনার সন্তানের উজ্জ্বল ভবিষ্যৎ গড়ুন
              </h2>

              <p className="text-sm sm:text-base text-surface-tint/90 leading-relaxed">
                প্রি-হিফজ, হিফজ, ইবতেদায়ী (প্লে–৫ম), মুতাওয়াসসিতা (৬ষ্ঠ–৯ম) ও আরবি ভাষা বিশেষ কোর্সে ভর্তি সংক্রান্ত বিস্তারিত তথ্য ও অনলাইন আবেদন।
              </p>
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-3 pt-6">
              <Link
                href={siteConfig.admissionConfig.formRoute || "/admission/form"}
                className="btn-primary text-sm"
              >
                <GraduationCap className="w-4 h-4" />
                <span>অনলাইন ভর্তি আবেদন</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/admission"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 text-white font-bold text-sm transition-colors"
              >
                <span>ভর্তি ফি ও নিয়মাবলী</span>
              </Link>
            </div>
          </div>

          {/* Zakat / Orphan Fund Highlight Card */}
          <div className="lg:col-span-5 relative rounded-3xl bg-brand-gradient-dark text-white p-7 sm:p-8 border border-gold-accent/40 shadow-xl overflow-hidden flex flex-col justify-between">
            <div className="pointer-events-none absolute -bottom-16 -left-16 w-56 h-56 rounded-full bg-gold-accent/15 blur-3xl" />
            <div className="relative z-10 space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-xl bg-gold-accent/20 border border-gold-accent/40 flex items-center justify-center text-amber-200 shrink-0">
                  <HandHeart className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-white">
                    {donation.titleBn}
                  </h3>
                  <p className="text-xs text-accent-soft font-semibold">
                    {donation.titleEn}
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                {donation.appealBn}
              </p>

              <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-amber-200 font-bold">
                  <Landmark className="w-4 h-4 shrink-0" />
                  <span>{donation.bankFull}</span>
                </div>
                <p className="font-mono font-bold text-white pl-6">
                  Ac No: {donation.accountNumber}
                </p>
                <div className="flex items-center gap-2 text-slate-100 font-semibold pt-1 border-t border-white/10">
                  <Smartphone className="w-4 h-4 text-accent-soft shrink-0" />
                  <span>
                    bKash / Nagad: {donation.mobileBankingNumber} ({donation.mobileBankingNumberBn})
                  </span>
                </div>
              </div>
            </div>

            <div className="relative z-10 pt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gold-accent hover:bg-amber-500 text-slate-950 font-extrabold text-xs sm:text-sm transition-colors"
              >
                <PhoneCall className="w-4 h-4" />
                <span>যাকাত ও যোগাযোগ বিস্তারিত</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
