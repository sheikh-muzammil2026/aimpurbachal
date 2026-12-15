import { Award, Briefcase, GraduationCap, Shield, UserCheck } from "lucide-react";
import siteConfig from "@/config/siteConfig";

export default function Committee() {
  const { governingBody } = siteConfig.prospectus;
  const topLeader = governingBody.members.find((m) => m.tier === "top");
  const executiveMembers = governingBody.members.filter(
    (m) => m.tier === "executive",
  );
  const adminMembers = governingBody.members.filter(
    (m) => m.tier === "administration",
  );

  return (
    <div className="site-container">
      {/* Section Heading */}
      <div className="text-center mb-10 sm:mb-12">
        <span className="badge-accent mb-3">
          <Shield className="w-3.5 h-3.5" />
          <span>{governingBody.subtitleEn}</span>
        </span>
        <h2 className="heading-primary">{governingBody.titleBn}</h2>
        <p className="text-sm text-text-muted mt-2 max-w-2xl mx-auto">
          {governingBody.subtitleBn}
        </p>
        <div className="w-24 h-1 bg-accent mx-auto mt-4 rounded-full relative">
          <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-primary rotate-45 border border-border-soft" />
        </div>
      </div>

      <div className="max-w-5xl mx-auto space-y-6">
        {/* Tier 1: President (সভাপতি) */}
        {topLeader && (
          <div className="flex justify-center">
            <div className="w-full max-w-md bg-brand-gradient-dark text-white rounded-2xl p-6 sm:p-7 shadow-lg border border-gold-accent/50 text-center relative overflow-hidden">
              <div className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full bg-gold-accent/15 blur-2xl" />
              <div className="relative z-10 flex flex-col items-center">
                <span className="w-14 h-14 rounded-2xl bg-white/10 border border-gold-accent/50 flex items-center justify-center text-gold-accent mb-4">
                  <Award className="w-7 h-7" />
                </span>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold bg-gold-accent/20 text-amber-200 border border-gold-accent/40 mb-2.5">
                  <span>{topLeader.roleBn}</span>
                  <span className="text-white/60">• {topLeader.roleEn}</span>
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-white">
                  {topLeader.nameBn}
                </h3>
                {topLeader.credentialBn && (
                  <p className="text-xs sm:text-sm text-accent-soft font-medium mt-1.5">
                    {topLeader.credentialBn}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Connector line on desktop */}
        <div className="hidden sm:flex justify-center">
          <div className="w-px h-6 bg-border-soft" />
        </div>

        {/* Tier 2: Executive Board (সেক্রেটারি ও কোষাধ্যক্ষ) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-3xl mx-auto">
          {executiveMembers.map((member) => (
            <div
              key={member.id}
              className="bg-surface-card border border-border-soft rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-accent transition-all text-center flex flex-col items-center"
            >
              <span className="w-12 h-12 rounded-xl bg-surface-tint border border-border-soft flex items-center justify-center text-primary dark:text-accent-soft mb-3.5">
                <Briefcase className="w-5 h-5" />
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-surface-tint text-primary dark:text-accent-soft border border-border-soft mb-2">
                <span>{member.roleBn}</span>
                <span className="text-text-muted font-medium">
                  • {member.roleEn}
                </span>
              </span>
              <h3 className="text-lg font-extrabold text-primary dark:text-text-body">
                {member.nameBn}
              </h3>
            </div>
          ))}
        </div>

        {/* Tier 3: Academic Administration (প্রিন্সিপাল ও ভাইস-প্রিন্সিপাল) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-3xl mx-auto">
          {adminMembers.map((member) => (
            <div
              key={member.id}
              className="bg-surface-card border border-border-soft border-t-4 border-t-primary rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-accent transition-all text-center flex flex-col items-center"
            >
              <span className="w-12 h-12 rounded-xl bg-primary/10 dark:bg-surface-tint border border-border-soft flex items-center justify-center text-primary dark:text-accent-soft mb-3.5">
                {member.id === "principal" ? (
                  <GraduationCap className="w-6 h-6" />
                ) : (
                  <UserCheck className="w-5 h-5" />
                )}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-primary text-white mb-2">
                <span>{member.roleBn}</span>
                <span className="text-white/75 font-medium">
                  • {member.roleEn}
                </span>
              </span>
              <h3 className="text-lg font-extrabold text-primary dark:text-text-body">
                {member.nameBn}
              </h3>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
