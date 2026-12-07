import Link from "next/link";
import { ShieldAlert, Home, LayoutDashboard } from "lucide-react";
import { getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";

function getDashboardLink(role) {
  switch (role) {
    case "admin":
    case "superadmin":
      return "/dashboard/admin";
    case "teacher":
      return "/dashboard/teacher";
    case "staff":
      return "/dashboard/staff";
    case "accountant":
      return "/dashboard/accountant/finance";
    case "parent":
      return "/dashboard/parent";
    case "student":
      return "/dashboard/student";
    default:
      return "/";
  }
}

function getRoleDisplayName(role) {
  switch (role) {
    case "admin":
    case "superadmin":
      return "অ্যাডমিন (Admin)";
    case "teacher":
      return "শিক্ষক (Teacher)";
    case "staff":
      return "স্টাফ (Staff)";
    case "accountant":
      return "হিসাবরক্ষক (Accountant)";
    case "parent":
      return "অভিভাবক (Parent)";
    case "student":
      return "শিক্ষার্থী (Student)";
    default:
      return role;
  }
}

export default async function UnauthorizedPage() {
  const user = await getServerAuthUser();
  const userRole = (user?.role || "user").toLowerCase();

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-surface-card dark:bg-surface-dark-elevated rounded-3xl p-6 sm:p-8 border border-border-soft/40 shadow-xl text-center space-y-6">
        <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-3xl bg-danger/10 border border-danger/30 flex items-center justify-center text-danger shadow-inner">
          <ShieldAlert className="w-9 h-9 sm:w-11 sm:h-11" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase bg-danger/10 text-danger">
            403 • অ্যাক্সেস সংরক্ষিত
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-primary dark:text-text-on-primary tracking-tight">
            অননুমোদিত প্রবেশাধিকার
          </h1>
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            দুঃখিত, এই পেজ বা ফিচারটি ব্যবহারের অনুমতি আপনার অ্যাকাউন্টে নেই।
          </p>
        </div>

        {user && (
          <div className="p-3.5 rounded-2xl bg-surface-tint/60 dark:bg-surface-dark border border-border-soft/40 text-xs text-text-body space-y-1">
            <p>
              বর্তমান ব্যবহারকারী:{" "}
              <strong className="text-primary dark:text-text-on-primary">
                {user.name || user.email}
              </strong>
            </p>
            <p>
              বর্তমান ভূমিকা (Role):{" "}
              <span className="font-semibold text-accent">
                {getRoleDisplayName(userRole)}
              </span>
            </p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href={getDashboardLink(userRole)}
            className="w-full sm:w-auto btn-navy text-xs sm:text-sm"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>আপনার ড্যাশবোর্ডে ফিরে যান</span>
          </Link>

          <Link
            href="/"
            className="w-full sm:w-auto btn-secondary text-xs sm:text-sm"
          >
            <Home className="w-4 h-4" />
            <span>মূল ওয়েবসাইট</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
