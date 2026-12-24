import EducationLevels from "@/components/public/academics/EducationLevels";
import {
  CoCurricular,
  Syllabus,
} from "@/components/public/academics/SyllabusAndCoCurricular";
import ClassTeachers from "@/components/public/academics/ClassTeachers";
import RoutineSection from "@/components/public/academics/RoutineSection";
import HashScrollHandler from "@/components/layout/HashScrollHandler";
import { getSiteMetadata } from "@/config/siteConfig";
import { getPublicSyllabus, getPublicTeachers } from "@/lib/serverData";

export const metadata = getSiteMetadata({
  title: "শিক্ষা কার্যক্রম | Academics",
});

const HASH_ALIAS = {
  departments: "levels",
  methodology: "co-curricular",
  "exam-routine": "class-routine",
};

export default async function AcademicsPage() {
  const [syllabus, teachers] = await Promise.all([
    getPublicSyllabus(),
    getPublicTeachers(),
  ]);

  return (
    <div className="page-wrapper scroll-smooth">
      <HashScrollHandler topHashes={["levels"]} legacyAliases={HASH_ALIAS} />

      {/* 1. All 6 Authentic Academic Departments (#departments / #levels) */}
      <section
        id="levels"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-surface-card"
      >
        <div id="departments" className="scroll-mt-24" />
        <EducationLevels />
      </section>

      {/* 2. Teaching Methodology & Co-Curricular Activities (#methodology / #co-curricular) */}
      <section
        id="co-curricular"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-surface-subtle"
      >
        <div id="methodology" className="scroll-mt-24" />
        <CoCurricular />
      </section>

      {/* 3. Live DB-Backed Class-Wise Syllabus (#syllabus) */}
      <section
        id="syllabus"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-surface-card"
      >
        <Syllabus initialSyllabus={syllabus} />
      </section>

      {/* 4. Live DB-Backed Teachers Directory (#teachers) */}
      <section
        id="teachers"
        className="py-12 sm:py-16 scroll-mt-24 border-b border-border-soft/40 bg-surface-subtle"
      >
        <ClassTeachers initialTeachers={teachers} />
      </section>

      {/* 5. Live Class / Exam Routine & Results Portal Links (#class-routine) */}
      <section
        id="class-routine"
        className="py-12 sm:py-16 scroll-mt-24 bg-surface-card"
      >
        <RoutineSection />
      </section>
    </div>
  );
}
