import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  Bus,
  GraduationCap,
  HandHeart,
  Home,
  MapPin,
  ShieldCheck,
  Stethoscope,
  UtensilsCrossed,
} from "lucide-react";
import siteConfig from "@/config/siteConfig";

const RESIDENTIAL_HIGHLIGHTS = [
  {
    icon: UtensilsCrossed,
    titleBn: "আবাসিক খাবার ব্যবস্থা",
    badgeBn: "মাসিক ৪০০০/-",
    descriptionBn:
      "আবাসিক ছাত্রদের জন্য সুশৃঙ্খল ও স্বাস্থ্যসম্মত খাবারের ব্যবস্থা। আবাসিক খাবার বাবদ মাসিক ৪০০০/- টাকা নির্ধারিত।",
  },
  {
    icon: Stethoscope,
    titleBn: "সার্বক্ষণিক প্রাথমিক চিকিৎসা",
    badgeBn: "২৪/৭ স্বাস্থ্যসেবা",
    descriptionBn:
      "আবাসিক ছাত্রদের সার্বক্ষণিক প্রাথমিক চিকিৎসার সু-ব্যবস্থা ও নিবিড় তদারকি।",
  },
  {
    icon: ShieldCheck,
    titleBn: "সিসি ক্যামেরা ও নিরাপত্তা প্রহরী",
    badgeBn: "নিরাপদ ক্যাম্পাস",
    descriptionBn:
      "সার্বক্ষণিক সিসি ক্যামেরা দ্বারা পর্যবেক্ষণ এবং সার্বক্ষণিক নিরাপত্তা প্রহরীর সু-ব্যবস্থা।",
  },
  {
    icon: Bus,
    titleBn: "আইপিএস / জেনারেটর ও পরিবহন",
    badgeBn: "নিরবচ্ছিন্ন সুবিধা",
    descriptionBn:
      "বিদ্যুৎ বিভ্রাটে নিরবচ্ছিন্ন পড়াশোনার জন্য আইপিএস / জেনারেটর সুবিধা এবং নিজস্ব পরিবহনের ব্যবস্থা।",
  },
  {
    icon: MapPin,
    titleBn: "নিরিবিলি ও স্বাস্থ্যকর পরিবেশ",
    badgeBn: "দক্ষিণ শ্যামলী, হবিগঞ্জ",
    descriptionBn:
      "কোলাহলমুক্ত, মনোরম ও প্রাকৃতিক পরিবেশে ঘেরা দক্ষিণ শ্যামলী আবাসিক এলাকায় অবস্থিত ক্যাম্পাস।",
  },
  {
    icon: HandHeart,
    titleBn: "এতিমদের জন্য সম্পূর্ণ ফ্রি",
    badgeBn: "স্পন্সর সহায়তা",
    descriptionBn:
      "বিভিন্ন স্পন্সরের মাধ্যমে এতিম শিক্ষার্থীদের জন্য সম্পূর্ণ ফ্রি পড়ালেখা ও আবাসনের ব্যবস্থা।",
  },
];

export function HostelAbout() {
  const { guardianAndVision, feeStructure } = siteConfig.prospectus;

  return (
    <div className="site-container space-y-10">
      {/* Top Residential Hero Card */}
      <div className="rounded-3xl bg-brand-gradient-dark text-white p-7 sm:p-10 shadow-xl border border-border-soft/30 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-accent/20 blur-3xl" />

        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-4">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-amber-200">
            <Home className="w-4 h-4 text-gold-accent" />
            <span>আবাসিক • ডে-কেয়ার • Residential Facilities</span>
          </span>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white leading-snug">
            আস-সালাম আইডিয়াল মাদ্রাসা (এইম) — আবাসন ব্যবস্থা
          </h1>

          <p className="text-sm sm:text-base text-slate-100 leading-relaxed max-w-3xl mx-auto">
            {guardianAndVision.locationFeature.text}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/admission/form"
              className="btn-primary text-xs sm:text-sm"
            >
              <GraduationCap className="w-4 h-4" />
              <span>আবাসিক ভর্তির আবেদন</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#rules"
              className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-xs sm:text-sm transition-colors"
            >
              আবাসিক নিয়মাবলী ও সাক্ষাতের সময়
            </a>
          </div>
        </div>
      </div>

      {/* Residential Facilities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {RESIDENTIAL_HIGHLIGHTS.map((item) => {
          const IconComponent = item.icon;
          return (
            <div
              key={item.titleBn}
              className="bg-surface-card border border-border-soft rounded-2xl p-6 shadow-2xs hover:border-accent hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <span className="w-11 h-11 rounded-xl bg-surface-tint border border-border-soft flex items-center justify-center text-primary dark:text-accent-soft shrink-0">
                  <IconComponent className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-surface-subtle text-primary dark:text-accent-soft border border-border-soft">
                  {item.badgeBn}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-primary dark:text-accent-soft mb-2">
                {item.titleBn}
              </h2>
              <p className="text-sm text-text-body leading-relaxed">
                {item.descriptionBn}
              </p>
            </div>
          );
        })}
      </div>

      {/* Meal Fee & Late Fee Notice */}
      <div className="rounded-2xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/70 p-5 flex items-start gap-3.5">
        <span className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
          <AlertCircle className="w-5 h-5" />
        </span>
        <div>
          <p className="text-xs sm:text-sm font-extrabold text-amber-900 dark:text-amber-300 mb-1 flex items-center gap-1.5">
            <Banknote className="w-4 h-4" />
            <span>আবাসিক খাবার বাবদ: ৪০০০/- (মাসিক ফি পরিশোধের নিয়ম)</span>
          </p>
          <p className="text-xs sm:text-sm font-semibold text-amber-950 dark:text-amber-100 leading-relaxed">
            {feeStructure.lateFeeNote}
          </p>
        </div>
      </div>
    </div>
  );
}
