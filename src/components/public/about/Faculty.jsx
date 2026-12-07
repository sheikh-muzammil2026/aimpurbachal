"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { Pause, Play, ArrowRight } from "lucide-react";
import PersonDetailsModal from "@/components/shared/PersonDetailsModal";
import TeacherCard from "@/components/shared/TeacherCard";

export default function Faculty({ initialTeachers, data, onLoaded }) {
  const fallbackData = {
    title: "আমাদের শিক্ষকমণ্ডলী",
    subtitle: "দ্বীন ও আধুনিক শিক্ষার সমন্বয়ে শিক্ষার্থীদের গড়ে তুলছেন যাঁরা",
  };

  const facultyList = useMemo(() => {
    if (Array.isArray(initialTeachers) && initialTeachers.length > 0) {
      return initialTeachers;
    }
    if (Array.isArray(data?.list) && data.list.length > 0) {
      return data.list;
    }
    return [];
  }, [initialTeachers, data]);

  const [isPaused, setIsPaused] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    onLoaded?.("faculty");
  }, [onLoaded]);

  const activeTitle = data?.title || fallbackData.title;
  const activeSubtitle = data?.subtitle || fallbackData.subtitle;

  const trackItems = useMemo(() => {
    if (!facultyList || facultyList.length === 0) return [];
    let items = [...facultyList];
    while (items.length < 8) {
      items = [...items, ...facultyList];
    }
    return items;
  }, [facultyList]);

  const handleOpenDetails = (teacher) => {
    setSelectedTeacher(teacher);
    setModalOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <h2 className="heading-primary flex items-center justify-center gap-3">
          <span className="hidden sm:inline text-accent">❖</span>
          {activeTitle}
          <span className="hidden sm:inline text-accent">❖</span>
        </h2>
        <p className="text-sm text-text-muted mt-2">{activeSubtitle}</p>
        <div className="w-24 h-1 bg-accent mx-auto mt-4 rounded-full relative">
          <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-primary rotate-45 border border-border-soft" />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-5 text-xs text-text-muted">
          <Link
            href="/teachers"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-primary hover:bg-primary-hover text-text-on-primary transition-all shadow-sm group"
          >
            <span>সকল শিক্ষক দেখুন</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>

          {trackItems.length > 0 && (
            <>
              <span className="inline-flex items-center gap-1.5 bg-surface-tint text-primary px-3 py-1 rounded-full border border-border-soft">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                মাউস রাখলে স্ক্রলিং স্থগিত থাকবে
              </span>
              <button
                type="button"
                onClick={() => setIsPaused((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border border-border-soft bg-surface-card text-text-body hover:bg-surface-tint hover:text-primary transition-all cursor-pointer shadow-2xs"
                title={isPaused ? "স্ক্রলিং শুরু করুন" : "স্ক্রলিং বিরতি দিন"}
              >
                {isPaused ? (
                  <>
                    <Play className="w-3 h-3 text-accent fill-accent" />
                    <span>চালু করুন</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3 h-3 text-primary fill-primary" />
                    <span>বিরতি</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {trackItems.length === 0 ? (
        <div className="text-center py-12 bg-surface-card rounded-2xl border border-dashed border-border-soft p-8">
          <p className="text-text-muted">
            বর্তমানে কোনো শিক্ষকের তথ্য পাওয়া যায়নি। শীঘ্রই আপডেট করা হবে।
          </p>
        </div>
      ) : (
        <div className="relative w-full overflow-hidden py-4 group-marquee">
          <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-12 sm:w-28 bg-gradient-to-r from-surface-subtle to-transparent z-10" />
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-12 sm:w-28 bg-gradient-to-l from-surface-subtle to-transparent z-10" />

          <div
            className="flex w-max gap-6"
            style={{ animationPlayState: isPaused ? "paused" : "running" }}
          >
            <div
              className="flex shrink-0 gap-6 animate-marquee"
              style={{ animationPlayState: isPaused ? "paused" : undefined }}
            >
              {trackItems.map((teacher, index) => (
                <TeacherCard
                  key={`track1-${teacher.id || teacher.email || index}-${index}`}
                  teacher={teacher}
                  variant="marquee"
                  onSelect={handleOpenDetails}
                />
              ))}
            </div>

            <div
              className="flex shrink-0 gap-6 animate-marquee"
              aria-hidden="true"
              style={{ animationPlayState: isPaused ? "paused" : undefined }}
            >
              {trackItems.map((teacher, index) => (
                <TeacherCard
                  key={`track2-${teacher.id || teacher.email || index}-${index}`}
                  teacher={teacher}
                  variant="marquee"
                  onSelect={handleOpenDetails}
                />
              ))}
            </div>
          </div>
        </div>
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
