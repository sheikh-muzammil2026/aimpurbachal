"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import TeacherCard from "@/components/shared/TeacherCard";
import PersonDetailsModal from "@/components/shared/PersonDetailsModal";

export default function ClassTeachers({ initialTeachers = [] }) {
  const teachersList = useMemo(() => {
    if (Array.isArray(initialTeachers?.data)) return initialTeachers.data;
    if (Array.isArray(initialTeachers)) return initialTeachers;
    return [];
  }, [initialTeachers]);

  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const previewTeachers = teachersList.slice(0, 6);

  const handleOpenDetails = (teacher) => {
    setSelectedTeacher(teacher);
    setModalOpen(true);
  };

  return (
    <div className="site-container">
      <div className="text-center mb-10 space-y-3">
        <span className="badge-accent">
          <Users className="w-3.5 h-3.5" />
          <span>Academic Faculty Directory</span>
        </span>
        <h2 className="heading-primary dark:text-accent-soft">
          আমাদের শিক্ষকমণ্ডলী
        </h2>
        <p className="text-sm text-text-muted max-w-2xl mx-auto">
          বিদেশি বিশ্ববিদ্যালয় থেকে ডিগ্রিপ্রাপ্ত, অভিজ্ঞ ও আন্তরিক শিক্ষকমণ্ডলী যাঁরা পাঠদান ও নৈতিক পরিচর্যায় নিয়োজিত।
        </p>
        <div className="w-24 h-1 bg-accent mx-auto mt-3 rounded-full relative">
          <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-primary rotate-45 border border-border-soft" />
        </div>
      </div>

      {previewTeachers.length === 0 ? (
        <div className="max-w-2xl mx-auto text-center py-10 px-6 bg-surface-card rounded-2xl border border-dashed border-border-soft space-y-4">
          <p className="text-sm text-text-muted font-medium">
            শিক্ষকমণ্ডলীর পূর্ণাঙ্গ তালিকা দেখতে আমাদের ডেডিকেটেড শিক্ষক পেজ ভিজিট করুন।
          </p>
          <Link
            href="/teachers"
            className="btn-primary inline-flex text-xs sm:text-sm py-2.5 px-5"
          >
            <span>সকল শিক্ষক দেখুন</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {previewTeachers.map((teacher, idx) => (
              <TeacherCard
                key={teacher._id || teacher.id || teacher.email || idx}
                teacher={teacher}
                onSelect={handleOpenDetails}
              />
            ))}
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/teachers"
              className="btn-navy inline-flex text-xs sm:text-sm py-2.5 px-6"
            >
              <span>সকল শিক্ষকমণ্ডলী দেখুন</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </>
      )}

      <PersonDetailsModal
        person={selectedTeacher}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        type="teacher"
      />
    </div>
  );
}
