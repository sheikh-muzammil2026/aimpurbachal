/**
 * Centralized role normalization & dashboard home route resolver.
 * Supports both `superadmin` and `super_admin` seamlessly on the unified `/dashboard/admin`.
 */

export function normalizeRole(rawRole = "") {
  return String(rawRole || "").trim().toLowerCase();
}

export function isSuperAdminRole(rawRole = "") {
  const role = normalizeRole(rawRole);
  return role === "superadmin" || role === "super_admin";
}

export function isAdminOrSuperRole(rawRole = "") {
  const role = normalizeRole(rawRole);
  return (
    role === "admin" ||
    role === "superadmin" ||
    role === "super_admin" ||
    role === "administrator"
  );
}

export function getRoleDashboardPath(rawRole = "") {
  const role = normalizeRole(rawRole);
  if (!role) return "/";
  if (isAdminOrSuperRole(role)) return "/dashboard/admin";
  if (role === "teacher") return "/dashboard/teacher";
  if (role === "staff") return "/dashboard/staff";
  if (role === "accountant") return "/dashboard/accountant/finance";
  if (role === "parent" || role === "student") return "/dashboard/parent";
  return "/dashboard/parent";
}
