import {
  Award,
  BookOpenCheck,
  Bus,
  Dumbbell,
  Globe,
  GraduationCap,
  HandHeart,
  HeartHandshake,
  Languages,
  Laptop,
  Library,
  Mic,
  MonitorPlay,
  PenTool,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from "lucide-react";
import siteConfig from "@/config/siteConfig";

const ICON_MAP = {
  GraduationCap,
  Languages,
  MonitorPlay,
  PenTool,
  Laptop,
  HeartHandshake,
  Award,
  Mic,
  Library,
  ShieldCheck,
  Bus,
  Stethoscope,
  Dumbbell,
  Globe,
  Users,
  HandHeart,
};

export default function Features() {
  const { features } = siteConfig.prospectus;
  const { academicGroup, campusGroup } = features;

  return (
    <div className="site-container">
      {/* Section Heading */}
      <div className="text-center mb-10 sm:mb-12">
        <span className="badge-accent mb-3">

          <span>{features.subtitleEn}</span>
        </span>
        <h2 className="heading-primary">{features.titleBn}</h2>
        <div className="w-24 h-1 bg-accent mx-auto mt-4 rounded-full relative">
          <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-primary rotate-45 border border-border-soft" />
        </div>
      </div>

      <div className="space-y-10">
        {/* Category 1: Academic & Teaching Methodology */}
        <div className="bg-surface-card border border-border-soft rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 pb-4 mb-6 border-b border-border-soft/60">
            <span className="w-11 h-11 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-xs">
              <BookOpenCheck className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold text-primary dark:text-accent-soft">
                {academicGroup.titleBn}
              </h3>
              <p className="text-xs font-medium text-text-muted">
                {academicGroup.subtitleEn}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {academicGroup.items.map((item, idx) => {
              const IconComponent = ICON_MAP[item.iconName] || BookOpenCheck;
              return (
                <div
                  key={idx}
                  className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-subtle border border-border-soft/70 hover:border-accent transition-colors"
                >
                  <span className="w-9 h-9 rounded-lg bg-surface-tint border border-border-soft flex items-center justify-center text-primary dark:text-accent-soft shrink-0 mt-0.5">
                    <IconComponent className="w-4 h-4" />
                  </span>
                  <p className="text-sm text-text-body font-medium leading-relaxed">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Category 2: Campus, Security & Student Care */}
        <div className="bg-surface-card border border-border-soft rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 pb-4 mb-6 border-b border-border-soft/60">
            <span className="w-11 h-11 rounded-xl bg-brand-secondary text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold text-primary dark:text-accent-soft">
                {campusGroup.titleBn}
              </h3>
              <p className="text-xs font-medium text-text-muted">
                {campusGroup.subtitleEn}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {campusGroup.items.map((item, idx) => {
              const IconComponent = ICON_MAP[item.iconName] || ShieldCheck;
              return (
                <div
                  key={idx}
                  className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-subtle border border-border-soft/70 hover:border-accent transition-colors"
                >
                  <span className="w-9 h-9 rounded-lg bg-surface-tint border border-border-soft flex items-center justify-center text-brand-secondary dark:text-accent-soft shrink-0 mt-0.5">
                    <IconComponent className="w-4 h-4" />
                  </span>
                  <p className="text-sm text-text-body font-medium leading-relaxed">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
