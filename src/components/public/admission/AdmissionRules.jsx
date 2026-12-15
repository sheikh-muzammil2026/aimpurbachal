import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Home,
  ScrollText,
  Users,
} from "lucide-react";
import siteConfig from "@/config/siteConfig";

export default function AdmissionRules() {
  const guardianSection = siteConfig.prospectus.policies.sections.find(
    (s) => s.id === "visiting-guardian-rules",
  );

  // Exclude the hostel-specific visiting-hours item (index 0), which lives on /hostel#rules
  const generalGuardianRules = (guardianSection?.items || []).slice(1);

  return (
    <div className="site-container">
      {/* Section Heading */}
      <div className="text-center mb-10">
        <span className="badge-accent mb-3">
          <ScrollText className="w-3.5 h-3.5" />
          <span>Guardian Guidelines &amp; Academic Terms</span>
        </span>
        <h2 className="heading-primary dark:text-accent-soft">
          অভিভাবকদের জন্য জ্ঞাতব্য বিষয় ও প্রাতিষ্ঠানিক নিয়মাবলী
        </h2>
        <div className="w-24 h-1 bg-accent mx-auto mt-4 rounded-full relative">
          <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-primary rotate-45 border border-border-soft" />
        </div>
      </div>

      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-surface-card border border-border-soft rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 pb-4 mb-5 border-b border-border-soft/60">
            <span className="w-10 h-10 rounded-xl bg-surface-tint border border-border-soft flex items-center justify-center text-primary dark:text-accent-soft shrink-0">
              <Users className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-lg font-extrabold text-primary dark:text-accent-soft">
                অভিভাবক ও শিক্ষার্থীদের পালনীয় সাধারণ শর্তাবলী
              </h3>
              <p className="text-xs font-medium text-text-muted">
                Attendance, Homework, Weekly Schedule &amp; Institutional Discipline
              </p>
            </div>
          </div>

          <ul className="space-y-3.5">
            {generalGuardianRules.map((rule, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-subtle border border-border-soft/70 text-sm text-text-body font-medium leading-relaxed"
              >
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 pt-5 border-t border-border-soft/60 flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/hostel#rules"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-primary dark:text-accent-soft hover:text-accent transition-colors"
            >
              <Home className="w-4 h-4 text-accent" />
              <span>আবাসিক ছাত্রদের নিয়মাবলী ও সাক্ষাতের সময় দেখুন</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/admission/form"
              className="btn-primary text-xs sm:text-sm py-2.5 px-5"
            >
              <GraduationCap className="w-4 h-4" />
              <span>অনলাইন ভর্তি ফরম পূরণ করুন</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
