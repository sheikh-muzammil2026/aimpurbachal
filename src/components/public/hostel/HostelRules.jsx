import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Home,
  ScrollText,
  Users,
} from "lucide-react";
import siteConfig from "@/config/siteConfig";

export default function HostelRules() {
  const residentialSection = siteConfig.prospectus.policies.sections.find(
    (s) => s.id === "residential-rules",
  );
  const guardianSection = siteConfig.prospectus.policies.sections.find(
    (s) => s.id === "visiting-guardian-rules",
  );

  const residentialDuties = residentialSection?.items || [];
  const visitingRule = guardianSection?.items?.[0] || "";
  const disciplinaryRule =
    guardianSection?.items?.[guardianSection.items.length - 1] || "";

  return (
    <div className="site-container">
      {/* Section Heading */}
      <div className="text-center mb-10 sm:mb-12">
        <span className="badge-accent mb-3">
          <ScrollText className="w-3.5 h-3.5" />
          <span>Residential Discipline &amp; Visiting Policy</span>
        </span>
        <h2 className="heading-primary dark:text-accent-soft">
          আবাসিক ছাত্রদের অবশ্য করণীয় ও সাক্ষাতের নিয়মাবলী
        </h2>
        <div className="w-24 h-1 bg-accent mx-auto mt-4 rounded-full relative">
          <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-primary rotate-45 border border-border-soft" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left: Mandatory Rules for Residential Students */}
        <div className="lg:col-span-7 bg-surface-card border border-border-soft rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 pb-4 mb-5 border-b border-border-soft/60">
            <span className="w-11 h-11 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
              <Home className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold text-primary dark:text-accent-soft">
                আবাসিক ছাত্রদের অবশ্য করণীয়
              </h3>
              <p className="text-xs font-medium text-text-muted">
                Mandatory Duties &amp; Code of Conduct
              </p>
            </div>
          </div>

          <ul className="space-y-3.5">
            {residentialDuties.map((rule, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-subtle border border-border-soft/70 text-sm text-text-body font-medium leading-relaxed"
              >
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right: Visiting Rules & Disciplinary Notice */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="flex-1 bg-surface-card border border-border-soft rounded-2xl p-6 sm:p-7 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 pb-4 mb-4 border-b border-border-soft/60">
                <span className="w-11 h-11 rounded-xl bg-accent text-white flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-lg font-extrabold text-primary dark:text-accent-soft">
                    আবাসিক ছাত্রদের সাথে সাক্ষাতের নিয়মাবলী
                  </h3>
                  <p className="text-xs font-medium text-text-muted">
                    Guardian Visiting Hours &amp; Gate Policy
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-tint border border-border-soft text-xs font-extrabold text-primary dark:text-accent-soft mb-4">
                <Clock className="w-3.5 h-3.5 text-accent" />
                <span>সাক্ষাতের সময়: শুধু আসর থেকে মাগরিব পর্যন্ত</span>
              </div>

              <p className="text-sm text-text-body leading-relaxed font-medium">
                {visitingRule}
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-border-soft/60">
              <Link
                href="/admission#fees"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-primary dark:text-accent-soft hover:text-accent transition-colors"
              >
                <span>সম্পূর্ণ একাডেমিক ও আবাসিক ফি দেখুন</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {disciplinaryRule && (
            <div className="rounded-2xl bg-rose-50/90 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800 p-5 flex items-start gap-3">
              <span className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-rose-800 dark:text-rose-300 mb-1">
                  বিশেষ সতর্কতা (শৃঙ্খলাবিধি)
                </p>
                <p className="text-xs sm:text-sm font-semibold text-rose-950 dark:text-rose-100 leading-relaxed">
                  {disciplinaryRule}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
