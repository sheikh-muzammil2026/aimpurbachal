import { HostelAbout } from "@/components/public/hostel/HostelIntro";
import HostelRules from "@/components/public/hostel/HostelRules";
import HashScrollHandler from "@/components/shared/HashScrollHandler";
import { getSiteMetadata } from "@/config/siteConfig";

export const metadata = getSiteMetadata({ title: "আবাসন ব্যবস্থা | Hostel" });

const LEGACY_HASH_ALIAS = {
  directors: "about",
  chart: "about",
  routine: "rules",
};

export default function HostelPage() {
  return (
    <div className="page-wrapper scroll-smooth">
      <HashScrollHandler
        topHashes={["about"]}
        legacyAliases={LEGACY_HASH_ALIAS}
      />

      {/* 1. Residential Overview & Facilities (#about) */}
      <section
        id="about"
        className="py-10 sm:py-14 scroll-mt-24 border-b border-border-soft/40 bg-surface-card"
      >
        <HostelAbout />
      </section>

      {/* 2. Mandatory Residential Rules & Visiting Policy (#rules) */}
      <section
        id="rules"
        className="py-12 sm:py-16 scroll-mt-24 bg-surface-subtle"
      >
        <HostelRules />
      </section>
    </div>
  );
}
