import { CACHE_TAGS } from "@/lib/serverData";

/**
 * Maps an Express API endpoint path to all Next.js Data Cache tags and routes
 * that must be invalidated after a successful mutation (POST / PUT / PATCH / DELETE).
 * Shared between Server Actions (`expressAction.js`) and the Express webhook (`/api/revalidate`).
 */
export function resolveRevalidationTargets(apiPath) {
  const clean = String(apiPath || "").split("?")[0].toLowerCase();
  const paths = new Set();
  const tags = new Set();

  if (clean.includes("/notices") || clean.includes("/class-notices")) {
    tags.add(CACHE_TAGS.NOTICES);
    tags.add(CACHE_TAGS.TICKER);
    paths.add("/");
    paths.add("/notices");
    paths.add("/dashboard/admin");
    paths.add("/dashboard/admin/notice");
    paths.add("/dashboard/staff/notices");
    paths.add("/dashboard/parent");
    paths.add("/dashboard/parent/notices");
    paths.add("/dashboard/teacher/class-notices");
  }

  if (clean.includes("/class-teachers")) {
    paths.add("/dashboard/admin/teachers-management/class-teachers");
    paths.add("/dashboard/teacher/class-notices");
    paths.add("/dashboard/shared/academics/exam-results/results/class-wise-result");
  }

  if (clean.includes("/gallery")) {
    tags.add(CACHE_TAGS.GALLERY);
    paths.add("/");
    paths.add("/gallery");
    paths.add("/dashboard/shared/gallery");
    paths.add("/dashboard/shared/gallery/list");
  }

  if (clean.includes("/admission-settings")) {
    tags.add(CACHE_TAGS.ADMISSION_SETTINGS);
    paths.add("/admission");
    paths.add("/admission/form");
  }

  if (clean.includes("/admission")) {
    tags.add(CACHE_TAGS.ADMISSION_SETTINGS);
    paths.add("/admission");
    paths.add("/admission/form");
    paths.add("/dashboard/admin");
    paths.add("/dashboard/admin/admission");
    paths.add("/dashboard/admin/students-management");
  }

  if (clean.includes("/students")) {
    paths.add("/dashboard/admin");
    paths.add("/dashboard/admin/students-management");
    paths.add("/dashboard/admin/students-management/inactive");
    paths.add("/dashboard/admin/students-management/parents");
    paths.add("/dashboard/admin/students-management/id-card");
    paths.add("/dashboard/admin/students-management/certificates");
    paths.add("/dashboard/admin/students-management/attendance-report");
    paths.add("/dashboard/parent");
    paths.add("/dashboard/parent/child-profile");
    paths.add("/dashboard/parent/attendance");
  }

  if (clean.includes("/shop")) {
    paths.add("/dashboard/shop");
    paths.add("/dashboard/shop/products");
    paths.add("/dashboard/shop/stock-in");
    paths.add("/dashboard/shop/sell");
    paths.add("/dashboard/shop/vouchers");
    paths.add("/dashboard/shop/accounts");
  }

  if (clean.includes("/finance")) {
    paths.add("/dashboard/admin");
    paths.add("/dashboard/accountant/finance");
    paths.add("/dashboard/accountant/finance/category-management");
    paths.add("/dashboard/parent");
    paths.add("/dashboard/parent/payments");
    paths.add("/dashboard/parent/results");
    paths.add("/dashboard/parent/admit-card");
  }

  if (clean.includes("/marks") || clean.includes("/results")) {
    tags.add(CACHE_TAGS.RESULTS);
    paths.add("/");
    paths.add("/results");
    paths.add("/dashboard/admin");
    paths.add("/dashboard/shared/academics/exam-results/results/input");
    paths.add("/dashboard/shared/academics/exam-results/results/class-wise-result");
    paths.add("/dashboard/shared/academics/exam-results/results/individual-result");
    paths.add("/dashboard/parent/results");

    // Invalidate specific student result tag if path includes /results/student/:id
    const studentMatch = clean.match(/\/results\/student\/([^/]+)/i);
    if (studentMatch?.[1]) {
      tags.add(`result-${decodeURIComponent(studentMatch[1])}`);
    }
  }

  if (
    clean.includes("/seat-plan") ||
    clean.includes("/admit-card") ||
    clean.includes("/exams")
  ) {
    tags.add(CACHE_TAGS.EXAMS);
    tags.add(CACHE_TAGS.ROUTINES);
    paths.add("/academics/routine/class-wise");
    paths.add("/dashboard/shared/academics/exam-results/exam/seat-plan/hall-map");
    paths.add("/dashboard/shared/academics/exam-results/exam/seat-plan/seat-entry");
    paths.add("/dashboard/shared/academics/exam-results/exam/seat-plan/seat-stickers");
    paths.add("/dashboard/shared/academics/exam-results/exam/seat-plan/Hall&Class-wise-summary");
    paths.add("/dashboard/shared/academics/exam-results/exam/admit-card");
  }

  if (clean.includes("/routine")) {
    tags.add(CACHE_TAGS.ROUTINES);
    tags.add(CACHE_TAGS.EXAMS);
    paths.add("/academics/routine/class-wise");
    paths.add("/dashboard/shared/academics/class-routine");
    paths.add("/dashboard/shared/academics/exam-results/exam/routine");
    paths.add("/dashboard/parent/routines");
  }

  if (clean.includes("/syllabus")) {
    tags.add(CACHE_TAGS.SYLLABUS);
    tags.add(CACHE_TAGS.PARENT_FEEDBACK);
    paths.add("/academics");
    paths.add("/results");
    paths.add("/parent-feedback");
  }

  if (
    clean.includes("/teacher") ||
    clean.includes("/faculty") ||
    clean.includes("/attendance") ||
    clean.includes("/leave-applications")
  ) {
    tags.add(CACHE_TAGS.FACULTY);
    tags.add(CACHE_TAGS.TEACHERS);
    paths.add("/");
    paths.add("/about");
    paths.add("/academics");
    paths.add("/teachers");
    paths.add("/dashboard/admin");
    paths.add("/dashboard/admin/teachers-management/attendance");
    paths.add("/dashboard/admin/teachers-management/teachers-id-card");
    paths.add("/dashboard/admin/teachers-management/leave-applications");
    paths.add("/dashboard/teacher");
    paths.add("/dashboard/teacher/teachers-attendance");
    paths.add("/dashboard/teacher/leave-application");
  }

  if (clean.includes("/staff")) {
    tags.add(CACHE_TAGS.STAFF);
    paths.add("/about");
    paths.add("/staffs");
    paths.add("/dashboard/admin");
    paths.add("/dashboard/admin/staff-management");
    paths.add("/dashboard/admin/staff-management/attendance");
    paths.add("/dashboard/admin/staff-management/staff-id-card");
    paths.add("/dashboard/staff");
    paths.add("/dashboard/staff/attendance");
    paths.add("/dashboard/staff/id-card");
  }

  if (clean.includes("/fatwa")) {
    tags.add(CACHE_TAGS.FATWA);
    paths.add("/fatwa");
  }

  if (clean.includes("/parent-feedback")) {
    tags.add(CACHE_TAGS.PARENT_FEEDBACK);
    paths.add("/parent-feedback");
    paths.add("/dashboard/admin/parent-management");
  }

  if (clean.includes("/parent/")) {
    paths.add("/dashboard/parent");
    paths.add("/dashboard/parent/attendance");
    paths.add("/dashboard/parent/child-profile");
    paths.add("/dashboard/parent/notices");
    paths.add("/dashboard/parent/payments");
    paths.add("/dashboard/parent/results");
    paths.add("/dashboard/parent/routines");
  }

  if (clean.includes("/admin/users") || clean.includes("/user/")) {
    tags.add(CACHE_TAGS.FACULTY);
    tags.add(CACHE_TAGS.TEACHERS);
    tags.add(CACHE_TAGS.STAFF);
    paths.add("/dashboard/admin/administration");
    paths.add("/dashboard/profile-settings");
  }

  return {
    paths: Array.from(paths),
    tags: Array.from(tags),
  };
}
