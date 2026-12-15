import { cache } from "react";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

/**
 * Canonical Next.js Data Cache tags shared between Server Component readers
 * and on-demand mutation / webhook invalidation.
 */
export const CACHE_TAGS = {
  NOTICES: "notices",
  TICKER: "ticker",
  FACULTY: "faculty",
  TEACHERS: "teachers",
  STAFF: "staff",
  GALLERY: "gallery",
  SYLLABUS: "syllabus",
  ADMISSION_SETTINGS: "admission-settings",
  FATWA: "fatwa",
  PARENT_FEEDBACK: "parent-feedback",
  EXAMS: "exams",
  ROUTINES: "routines",
  RESULTS: "results",
};

// ============================================================================
// PUBLIC / SEMI-STATIC DATA (Cached via Next.js Data Cache + ISR + Tags)
// ============================================================================

export const getPublicTickerNotices = cache(async () => {
  const tickerRes = await expressGet("/api/notices/ticker", {
    revalidate: 60,
    tags: [CACHE_TAGS.NOTICES, CACHE_TAGS.TICKER],
    fallback: { success: false, tickerNotices: [] },
  });

  if (Array.isArray(tickerRes?.tickerNotices)) {
    return tickerRes.tickerNotices;
  }
  return tickerRes?.latestNotice ? [tickerRes.latestNotice] : [];
});

export const getPublicNotices = cache(async (limit = 50) =>
  expressGet("/api/notices", {
    params: { status: "active", limit },
    revalidate: 60,
    tags: [CACHE_TAGS.NOTICES],
    fallback: null,
  }),
);

export const getPublicFaculty = cache(async () =>
  expressGet("/api/faculty", {
    revalidate: 300,
    tags: [CACHE_TAGS.FACULTY, CACHE_TAGS.TEACHERS],
    fallback: { success: false, data: [] },
  }),
);

export const getPublicTeachers = cache(async () =>
  expressGet("/api/teachers", {
    revalidate: 300,
    tags: [CACHE_TAGS.TEACHERS, CACHE_TAGS.FACULTY],
    fallback: null,
  }),
);

export const getPublicStaffs = cache(async () =>
  expressGet("/api/staffs", {
    revalidate: 300,
    tags: [CACHE_TAGS.STAFF],
    fallback: null,
  }),
);

export const getPublicGallery = cache(async () =>
  expressGet("/api/gallery", {
    revalidate: 120,
    tags: [CACHE_TAGS.GALLERY],
    fallback: { success: false, photos: [], videos: [] },
  }),
);

export const getPublicSyllabus = cache(async () =>
  expressGet("/api/syllabus", {
    revalidate: 300,
    tags: [CACHE_TAGS.SYLLABUS],
    fallback: { success: false, data: [], classSubjects: {} },
  }),
);

export const getPublicAdmissionSettings = cache(async () =>
  expressGet("/api/admission-settings", {
    revalidate: 60,
    tags: [CACHE_TAGS.ADMISSION_SETTINGS],
    fallback: null,
  }),
);

export const getPublicFatwaSources = cache(async () =>
  expressGet("/api/assistant/fatwa/sources", {
    revalidate: 3600,
    tags: [CACHE_TAGS.FATWA],
    fallback: null,
  }),
);

export const getPublicParentFeedbackMeta = cache(async () =>
  expressGet("/api/parent-feedback/meta", {
    revalidate: 300,
    tags: [CACHE_TAGS.SYLLABUS, CACHE_TAGS.PARENT_FEEDBACK],
    fallback: null,
  }),
);

export const getPublicExams = cache(async () =>
  expressGet("/api/admit-cards/exams", {
    revalidate: 120,
    tags: [CACHE_TAGS.EXAMS, CACHE_TAGS.ROUTINES],
    fallback: null,
  }),
);

export const getPublicExamRoutine = cache(async (examTitle, division) => {
  if (!examTitle) return null;
  return expressGet("/api/admin/routine", {
    params: { examTitle, division: division || "all" },
    revalidate: 120,
    tags: [CACHE_TAGS.ROUTINES],
    fallback: null,
  });
});

export const getPublicStudentResult = cache(
  async (studentId, { year = "", examType = "term1" } = {}) => {
    if (!studentId) return null;
    return expressGet(`/api/results/student/${encodeURIComponent(studentId)}`, {
      params: { year, examType },
      revalidate: 60,
      tags: [CACHE_TAGS.RESULTS, `result-${studentId}`],
      fallback: null,
    });
  },
);

// ============================================================================
// AUTHENTICATED PER-REQUEST DEDUPLICATED HELPERS
// ============================================================================

/**
 * Fetches and merges the live user profile from Express once per server render pass.
 * Shared across DashboardLayout and profile/dashboard pages without duplicate calls.
 */
export const getLiveUserProfile = cache(async () => {
  const sessionUser = await getServerAuthUser();
  if (!sessionUser?.email) return sessionUser;

  const meRes = await expressGet("/api/user/me", {
    params: { email: sessionUser.email },
    user: sessionUser,
    cache: "no-store",
    fallback: null,
  });

  if (meRes?.success && meRes?.user) {
    return {
      ...sessionUser,
      ...meRes.user,
    };
  }
  return sessionUser;
});
