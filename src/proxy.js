import { NextResponse } from "next/server";
import { auth } from "./lib/auth";
import {
  isSuperAdminRole,
  isAdminOrSuperRole,
  getRoleDashboardPath,
} from "./lib/roleRouting";

export async function proxy(request) {
  const { pathname } = request.nextUrl;

  // 1. Allow the unauthorized page to be accessed without looping
  if (pathname === "/dashboard/unauthorized") {
    return NextResponse.next();
  }

  // 2. Quick cookie check for Better Auth session token
  const sessionToken =
    request.cookies.get("better-auth.session_token") ||
    request.cookies.get("__Secure-better-auth.session_token");

  const redirectToLogin = (clearInvalidCookies = false) => {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    const res = NextResponse.redirect(loginUrl);
    res.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, proxy-revalidate",
    );
    if (clearInvalidCookies) {
      const isHttps =
        request.nextUrl?.protocol === "https:" ||
        (request.headers.get("x-forwarded-proto") || "")
          .split(",")[0]
          .trim()
          .toLowerCase() === "https";
      for (const name of [
        "better-auth.session_token",
        "__Secure-better-auth.session_token",
        "better-auth.session_data",
        "__Secure-better-auth.session_data",
      ]) {
        res.cookies.set({
          name,
          value: "",
          path: "/",
          httpOnly: true,
          sameSite: "lax",
          secure: name.startsWith("__Secure-") || isHttps,
          maxAge: 0,
          expires: new Date(0),
        });
      }
    }
    return res;
  };

  if (!sessionToken) {
    return redirectToLogin(false);
  }

  // 3. Validate user session using Better Auth (bypass cookie cache if token invalidated in DB)
  let session = null;
  try {
    session = await auth.api.getSession({
      headers: request.headers,
      query: {
        disableCookieCache: true,
      },
    });
  } catch (error) {
    console.error("Proxy session verification error:", error);
  }

  const user = session?.user;
  if (!user) {
    return redirectToLogin(true);
  }

  // Check if account is banned
  if (user.isBanned || user.status === "banned") {
    return NextResponse.redirect(
      new URL("/login?error=account_banned", request.url),
    );
  }

  const userRole = (user.role || "student").toLowerCase();
  const isSuperAdmin = isSuperAdminRole(userRole);
  const isAdminOrSuper = isAdminOrSuperRole(userRole);
  const permissions = Array.isArray(user.permissions) ? user.permissions : [];

  // 4. Redirect bare /dashboard directly to the user's unified role dashboard
  if (pathname === "/dashboard" || pathname === "/dashboard/") {
    return NextResponse.redirect(
      new URL(getRoleDashboardPath(userRole), request.url),
      307,
    );
  }

  // 4b. Redirect legacy/alias Super Admin dashboard URLs to unified /dashboard/admin
  if (
    pathname === "/dashboard/super_admin" ||
    pathname.startsWith("/dashboard/super_admin/") ||
    pathname === "/dashboard/super-admin" ||
    pathname.startsWith("/dashboard/super-admin/") ||
    pathname === "/dashboard/superadmin" ||
    pathname.startsWith("/dashboard/superadmin/")
  ) {
    if (isAdminOrSuper) {
      const targetSuffix = pathname
        .replace(/^\/dashboard\/(super_admin|super-admin|superadmin)/i, "")
        .trim();
      const targetPath = targetSuffix
        ? `/dashboard/admin${targetSuffix}`
        : "/dashboard/admin";
      return NextResponse.redirect(new URL(targetPath, request.url), 307);
    }
    return NextResponse.redirect(
      new URL("/dashboard/unauthorized", request.url),
    );
  }

  // 5. Common pages accessible to all authenticated roles
  if (pathname.startsWith("/dashboard/profile-settings")) {
    return NextResponse.next();
  }

  // 6. Role and Permission access checks
  // Strictly Super Admin Only: Global CRUD Audit Logs
  if (pathname.startsWith("/dashboard/admin/audit-logs")) {
    if (isSuperAdmin) {
      return NextResponse.next();
    }
    return NextResponse.redirect(
      new URL("/dashboard/unauthorized", request.url),
    );
  }

  // Unified Student & Parent Portal: /dashboard/parent/* accessible to BOTH student and parent roles
  if (pathname.startsWith("/dashboard/parent")) {
    if (userRole === "parent" || userRole === "student") {
      return NextResponse.next();
    }
    return NextResponse.redirect(
      new URL("/dashboard/unauthorized", request.url),
    );
  }

  // Redirect /dashboard/student to the unified /dashboard/parent portal for both student and parent roles
  if (pathname.startsWith("/dashboard/student")) {
    if (userRole === "student" || userRole === "parent") {
      return NextResponse.redirect(new URL("/dashboard/parent", request.url));
    }
    return NextResponse.redirect(
      new URL("/dashboard/unauthorized", request.url),
    );
  }

  // Check /dashboard/staff routes (strictly accessible only to staff role)
  if (pathname.startsWith("/dashboard/staff")) {
    if (userRole === "staff") {
      return NextResponse.next();
    }
    return NextResponse.redirect(
      new URL("/dashboard/unauthorized", request.url),
    );
  }

  // Admins and superadmins have unrestricted access to all remaining routes (including /dashboard/teacher and /dashboard/teachers-attendance)
  if (isAdminOrSuper) {
    return NextResponse.next();
  }

  // Helper to determine if user has permission
  const hasPerm = (p) => permissions.includes(p);

  // Check /dashboard/admin routes
  if (pathname.startsWith("/dashboard/admin")) {
    // Strictly Admin-Only: Parent Portal cannot be accessed by any non-admin role or permission
    if (pathname.startsWith("/dashboard/admin/parent-portal")) {
      return NextResponse.redirect(
        new URL("/dashboard/unauthorized", request.url),
      );
    }

    // If not admin, check specific granted permissions
    if (
      pathname.startsWith("/dashboard/admin/admission") &&
      hasPerm("manage_admissions")
    ) {
      return NextResponse.next();
    }
    if (
      pathname.startsWith("/dashboard/admin/notice") &&
      hasPerm("manage_notices")
    ) {
      return NextResponse.next();
    }
    if (
      pathname.startsWith("/dashboard/admin/students-management") &&
      hasPerm("manage_users")
    ) {
      return NextResponse.next();
    }
    if (
      pathname.startsWith("/dashboard/admin/teachers-management") &&
      (hasPerm("manage_users") ||
        hasPerm("manage_teachers") ||
        hasPerm("manage_attendance"))
    ) {
      return NextResponse.next();
    }
    if (
      pathname.startsWith("/dashboard/admin/staff-management") &&
      (hasPerm("manage_users") || hasPerm("manage_staff"))
    ) {
      return NextResponse.next();
    }
    if (
      pathname.startsWith("/dashboard/admin/administration") &&
      (hasPerm("manage_roles") || hasPerm("manage_users"))
    ) {
      return NextResponse.next();
    }

    // Unauthorized attempt to access admin routes
    return NextResponse.redirect(
      new URL("/dashboard/unauthorized", request.url),
    );
  }

  // Check /dashboard/shop routes (accessible to admins/superadmins above and users with `shop_access`)
  if (pathname.startsWith("/dashboard/shop")) {
    if (hasPerm("shop_access")) {
      return NextResponse.next();
    }
    return NextResponse.redirect(
      new URL("/dashboard/unauthorized", request.url),
    );
  }

  // Check /dashboard/accountant routes
  if (pathname.startsWith("/dashboard/accountant")) {
    // Strictly isolated finance sub-pages (Admin/SuperAdmin already passed above;
    // accountants / manage_finance do NOT automatically inherit access)
    if (pathname.startsWith("/dashboard/accountant/finance/salary-deduction")) {
      if (hasPerm("finance_salary_deduction")) {
        return NextResponse.next();
      }
      return NextResponse.redirect(
        new URL("/dashboard/unauthorized", request.url),
      );
    }

    if (pathname.startsWith("/dashboard/accountant/finance/pending-vouchers")) {
      if (hasPerm("finance_pending_vouchers")) {
        return NextResponse.next();
      }
      return NextResponse.redirect(
        new URL("/dashboard/unauthorized", request.url),
      );
    }

    if (
      userRole === "accountant" ||
      hasPerm("manage_finance") ||
      hasPerm("accountant") ||
      hasPerm("accounts") ||
      hasPerm("finance")
    ) {
      return NextResponse.next();
    }
    return NextResponse.redirect(
      new URL("/dashboard/unauthorized", request.url),
    );
  }

  // Check /dashboard/teacher routes (accessible to teachers, admins, and users with teacher/academic permissions)
  if (pathname.startsWith("/dashboard/teacher")) {
    if (
      userRole === "teacher" ||
      hasPerm("manage_teachers") ||
      hasPerm("manage_academics") ||
      hasPerm("teacher")
    ) {
      return NextResponse.next();
    }
    return NextResponse.redirect(
      new URL("/dashboard/unauthorized", request.url),
    );
  }

  // Check /dashboard/attendance and /dashboard/teachers-attendance routes
  if (
    pathname.startsWith("/dashboard/attendance") ||
    pathname.startsWith("/dashboard/teachers-attendance")
  ) {
    if (
      userRole === "teacher" ||
      userRole === "accountant" ||
      hasPerm("manage_academics") ||
      hasPerm("manage_attendance") ||
      hasPerm("manage_teachers") ||
      hasPerm("teacher")
    ) {
      return NextResponse.next();
    }
    return NextResponse.redirect(
      new URL("/dashboard/unauthorized", request.url),
    );
  }

  // Check /dashboard/shared routes
  if (pathname.startsWith("/dashboard/shared")) {
    if (pathname.startsWith("/dashboard/shared/academics")) {
      if (
        userRole === "teacher" ||
        hasPerm("manage_academics") ||
        hasPerm("manage_teachers") ||
        hasPerm("teacher")
      ) {
        return NextResponse.next();
      }
      return NextResponse.redirect(
        new URL("/dashboard/unauthorized", request.url),
      );
    }
    if (pathname.startsWith("/dashboard/shared/gallery")) {
      if (userRole === "teacher" || hasPerm("manage_gallery")) {
        return NextResponse.next();
      }
      return NextResponse.redirect(
        new URL("/dashboard/unauthorized", request.url),
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/dashboard"],
};
