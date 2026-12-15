import { CheckCircle2, FileCheck2, Shirt, Snowflake } from "lucide-react";
import siteConfig from "@/config/siteConfig";

export default function AdmissionRequirements() {
  const admissionDocsSection = siteConfig.prospectus.policies.sections.find(
    (s) => s.id === "admission-docs",
  );
  const uniformSection = siteConfig.prospectus.policies.sections.find(
    (s) => s.id === "uniform",
  );

  return (
    <div className="site-container">
      {/* Section Heading */}
      <div className="text-center mb-10 sm:mb-12">
        <span className="badge-accent mb-3">
          <FileCheck2 className="w-3.5 h-3.5" />
          <span>Admission Documents &amp; Dress Code</span>
        </span>
        <h2 className="heading-primary dark:text-accent-soft">
          ভর্তি প্রক্রিয়া, প্রয়োজনীয় কাগজপত্র ও ইউনিফর্ম
        </h2>
        <div className="w-24 h-1 bg-accent mx-auto mt-4 rounded-full relative">
          <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-primary rotate-45 border border-border-soft" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Required Documents Card */}
        {admissionDocsSection && (
          <div className="lg:col-span-6 bg-surface-card border border-border-soft rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 pb-4 mb-5 border-b border-border-soft/60">
                <span className="w-11 h-11 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-primary dark:text-accent-soft">
                    {admissionDocsSection.titleBn}
                  </h3>
                  <p className="text-xs font-medium text-text-muted">
                    {admissionDocsSection.titleEn}
                  </p>
                </div>
              </div>

              <ul className="space-y-3.5">
                {admissionDocsSection.items.map((doc, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-subtle border border-border-soft/70 text-sm text-text-body font-medium leading-relaxed"
                  >
                    <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Institutional Uniform Card */}
        {uniformSection && (
          <div className="lg:col-span-6 bg-surface-card border border-border-soft rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 pb-4 mb-5 border-b border-border-soft/60">
                <span className="w-11 h-11 rounded-xl bg-accent text-white flex items-center justify-center shrink-0">
                  <Shirt className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-primary dark:text-accent-soft">
                    {uniformSection.titleBn}
                  </h3>
                  <p className="text-xs font-medium text-text-muted">
                    {uniformSection.titleEn}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {uniformSection.items.map((uniformItem) => (
                  <div
                    key={uniformItem.group}
                    className="rounded-xl bg-surface-subtle border border-border-soft p-4 sm:p-5"
                  >
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary text-white text-xs font-bold mb-3">
                      <Shirt className="w-3.5 h-3.5" />
                      <span>{uniformItem.group}</span>
                    </div>
                    <p className="text-sm text-text-body leading-relaxed font-medium">
                      {uniformItem.details}
                    </p>
                    <div className="mt-3 pt-2.5 border-t border-border-soft/60 inline-flex items-center gap-2 text-xs font-bold text-primary dark:text-accent-soft">
                      <Snowflake className="w-4 h-4 text-accent shrink-0" />
                      <span>{uniformItem.winter}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
