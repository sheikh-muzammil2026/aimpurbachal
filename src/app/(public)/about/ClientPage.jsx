// app/about/page.js
"use client";

import { useEffect, useState } from "react";
import Profile from "@/components/public/about/Profile";
import Founder from "@/components/public/about/Founder";
import Vision from "@/components/public/about/Vision";
import Committee from "@/components/public/about/Committee";
import Features from "@/components/public/about/Features";
import Roadmap from "@/components/public/about/Roadmap";
import Policies from "@/components/public/about/Policies";
import Faculty from "@/components/public/about/Faculty";
import Staff from "@/components/public/about/Staff";
import Roster from "@/components/public/about/Roster";

export default function AboutPage({ initialData = {} }) {
  const initialFaculty = Array.isArray(initialData?.faculty?.data)
    ? initialData.faculty.data
    : Array.isArray(initialData?.faculty)
      ? initialData.faculty
      : [];
  const initialStaffs = Array.isArray(initialData?.staffs?.data)
    ? initialData.staffs.data
    : Array.isArray(initialData?.staffs)
      ? initialData.staffs
      : [];
  const [aboutData] = useState({
    profile: null,
    founder: null,
    vision: null,
    committee: null,
    features: null,
    roadmap: null,
    policies: null,
    faculty: null,
    staff: null,
    roster: null,
  });

  const scrollToHash = (targetHash) => {
    if (typeof window === "undefined") return;
    const hash = targetHash || window.location.hash;
    if (hash) {
      const id = hash.replace("#", "");
      if (id === "profile") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const element = document.getElementById(id);
      if (element) {
        requestAnimationFrame(() => {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
    }
  };

  const handleSectionLoaded = (sectionId) => {
    if (typeof window === "undefined") return;
    const currentHash = window.location.hash?.replace("#", "");
    if (currentHash === sectionId) {
      // Allow slight delay for DOM heights and child components to settle
      setTimeout(() => {
        scrollToHash();
      }, 50);
    }
  };

  useEffect(() => {
    // Scroll immediately on mount and after initial mount
    scrollToHash();
    const timer = setTimeout(scrollToHash, 250);
    window.addEventListener("hashchange", scrollToHash);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", scrollToHash);
    };
  }, []);

  return (
    <div className="page-wrapper scroll-smooth">
      {/* প্রতিটি সেকশনে scroll-mt-24 ক্লাসটি যুক্ত করা হয়েছে */}
      <section
        id="profile"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-white"
      >
        <Profile data={aboutData?.profile} />
      </section>

      <section
        id="founder"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-surface-tint/50"
      >
        <Founder data={aboutData?.founder} />
      </section>

      <section
        id="vision"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-white"
      >
        <Vision data={aboutData?.vision} />
      </section>

      <section
        id="committee"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-surface-tint/50"
      >
        <Committee data={aboutData?.committee} />
      </section>

      <section
        id="features"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-white"
      >
        <Features data={aboutData?.features} />
      </section>

      <section
        id="roadmap"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-surface-tint/50"
      >
        <Roadmap data={aboutData?.roadmap} />
      </section>

      <section
        id="policies"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-white"
      >
        <Policies data={aboutData?.policies} />
      </section>

      {/* নতুন ৩টি সেকশন যুক্ত করা হলো */}
      <section
        id="faculty"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-surface-tint/50"
      >
        <Faculty
          initialTeachers={initialFaculty}
          data={aboutData?.faculty}
          onLoaded={handleSectionLoaded}
        />
      </section>

      <section
        id="staff"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-surface-card"
      >
        <Staff
          initialStaffs={initialStaffs}
          data={aboutData?.staff}
          onLoaded={handleSectionLoaded}
        />
      </section>

      <section id="roster" className="py-12 sm:py-16 scroll-mt-24 bg-surface-tint/50">
        <Roster data={aboutData?.roster} />
      </section>
    </div>
  );
}
