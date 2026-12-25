"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import siteConfig from "@/config/siteConfig";
import {
  LayoutDashboard,
  GraduationCap,
  Wallet,
  Users,
  Menu,
  X,
  ChevronDown,
  Sparkles,
  CalendarCheck,
  UserCheck,
  Shield,
  Settings,
  MessageSquareQuote,
  Frame,
  ClipboardList,
  CreditCard,
  FileText,
  ShoppingBag,
} from "lucide-react";
import { IoNotificationsCircle } from "react-icons/io5";
import LinkPendingHint from "@/components/common/LinkPendingHint";

export default function Sidebar({ initialUser = null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [openDropdown, setOpenDropdown] = useState(null);
  const [openNestedSubmenus, setOpenNestedSubmenus] = useState({});

  const isNodeActive = (node, currentPath) => {
    if (!node) return false;
    if (
      node.href &&
      (currentPath === node.href ||
        currentPath.startsWith(node.href.split("?")[0] + "/"))
    ) {
      return true;
    }
    if (node.href && currentPath.split("?")[0] === node.href.split("?")[0]) {
      return true;
    }
    if (node.submenu && Array.isArray(node.submenu)) {
      return node.submenu.some((child) => isNodeActive(child, currentPath));
    }
    if (node.dropdown && Array.isArray(node.dropdown)) {
      return node.dropdown.some((child) => isNodeActive(child, currentPath));
    }
    return false;
  };

  const isSubmenuOpen = (title, node) => {
    if (openNestedSubmenus[title] !== undefined) {
      return openNestedSubmenus[title];
    }
    return isNodeActive(node, pathname);
  };

  const toggleNestedSubmenu = (title, node) => {
    const currentlyOpen = isSubmenuOpen(title, node);
    setOpenNestedSubmenus((prev) => ({
      ...prev,
      [title]: !currentlyOpen,
    }));
  };

  // বটম মেনুর ড্রয়ার স্টেট ট্র্যাকিং
  const [activeMobileDrawer, setActiveMobileDrawer] = useState(null); // 'full' (অন্যান্য) অথবা নির্দিষ্ট item object

  // Better Auth সেশন ও SSR-supplied initialUser (zero client-side fetch)
  const { data: session, isPending: sessionPending, refetch } =
    authClient.useSession();
  const liveUser = initialUser;
  const isPending = sessionPending && !liveUser;

  useEffect(() => {
    const authSyncChannel = siteConfig.storageKeys.authSyncChannel;
    const authSyncTimestampKey = siteConfig.storageKeys.authSyncTimestampKey;
    let channel;
    try {
      channel = new BroadcastChannel(authSyncChannel);
      channel.onmessage = (event) => {
        if (
          event.data?.type === "PERMISSIONS_UPDATED" ||
          event.data?.type === "ROLE_UPDATED"
        ) {
          if (typeof refetch === "function") refetch();
        }
      };
    } catch (_) {}

    const handleCustomSync = () => {
      if (typeof refetch === "function") refetch();
    };
    const handleStorageSync = (event) => {
      if (
        (event.key === authSyncChannel || event.key === authSyncTimestampKey) &&
        typeof refetch === "function"
      ) {
        refetch();
      }
    };

    window.addEventListener(authSyncChannel, handleCustomSync);
    window.addEventListener("storage", handleStorageSync);

    return () => {
      if (channel) channel.close();
      window.removeEventListener(authSyncChannel, handleCustomSync);
      window.removeEventListener("storage", handleStorageSync);
    };
  }, [refetch]);

  const user = liveUser || session?.user;
  const userRole = (
    liveUser?.role ||
    session?.user?.role ||
    "user"
  ).toLowerCase();
  const userPermissions =
    Array.isArray(liveUser?.permissions) && liveUser.permissions.length > 0
      ? liveUser.permissions
      : Array.isArray(session?.user?.permissions)
        ? session.user.permissions
        : Array.isArray(liveUser?.permissions)
          ? liveUser.permissions
          : [];
  const userName = user?.name || "অতিথি ব্যবহারকারী";
  const avatarLetter = user?.name ? user.name.charAt(0) : "ই";

  const getDashboardHref = (role) => {
    switch (role) {
      case "admin":
      case "superadmin":
      case "super_admin":
        return "/dashboard/admin";
      case "teacher":
        return "/dashboard/teacher";
      case "staff":
        return "/dashboard/staff";
      case "accountant":
        return "/dashboard/accountant/finance";
      case "parent":
      case "student":
        return "/dashboard/parent";
      default:
        return "/dashboard/parent";
    }
  };

  const menuConfig = [
    {
      id: "admin-dashboard",
      title: userRole === "teacher" ? "ড্যাশবোর্ড ও সিভি ফরম" : "ড্যাশবোর্ড",
      icon: "🕌",
      lucideIcon: <LayoutDashboard className="w-5 h-5" />,
      href: getDashboardHref(userRole),
      roles: [
        "admin",
        "teacher",
        "staff",
        "accountant",
        "parent",
        "student",
        "user",
      ],
    },

    {
      id: "academics",
      title: "শিক্ষা কার্যক্রম",
      icon: "📚",
      lucideIcon: <GraduationCap className="w-5 h-5" />,
      roles: ["admin", "teacher"],
      permissions: ["manage_academics"],
      dropdown: [
        {
          title: "ক্লাস রুটিন",
          href: "/dashboard/shared/academics/class-routine",
        },
        {
          title: "পরীক্ষা ও ফলাফল",
          submenu: [
            {
              title: "পরীক্ষা",
              submenu: [
                {
                  title: "পরীক্ষা রুটিন",
                  href: "/dashboard/shared/academics/exam-results/exam/routine",
                },
                {
                  title: "উপস্থিতি স্বাক্ষরপত্র",
                  href: "/dashboard/shared/academics/exam-results/exam/attendance-sheet",
                },
                {
                  title: "এডমিট কার্ড",
                  href: "/dashboard/shared/academics/exam-results/exam/admit-card",
                },
                {
                  title: "সীট প্ল্যান",
                  submenu: [
                    {
                      title: "সীট এন্ট্রি",
                      href: "/dashboard/shared/academics/exam-results/exam/seat-plan/seat-entry",
                    },
                    {
                      title: "হল ভিত্তিক ছাত্র সংখ্যা",
                      href: "/dashboard/shared/academics/exam-results/exam/seat-plan/Hall&Class-wise-summary",
                    },
                    {
                      title: "হলের ম্যাপ",
                      href: "/dashboard/shared/academics/exam-results/exam/seat-plan/hall-map",
                    },
                    {
                      title: "আসন স্টিকার",
                      href: "/dashboard/shared/academics/exam-results/exam/seat-plan/seat-stickers",
                    },
                  ],
                },
              ],
            },
            {
              title: "ফলাফল",
              submenu: [
                {
                  title: "ইনপুট রেজাল্ট",
                  href: "/dashboard/shared/academics/exam-results/results/input",
                },
                {
                  title: "ক্লাসভিত্তিক ফলাফল",
                  href: "/dashboard/shared/academics/exam-results/results/class-wise-result",
                },
                {
                  title: "ব্যক্তিগত ফলাফল",
                  href: "/dashboard/shared/academics/exam-results/results/individual-result",
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "admission",
      title: "ভর্তি আবেদন",
      icon: "📝",
      lucideIcon: <Sparkles className="w-5 h-5" />,
      href: "/dashboard/admin/admission",
      roles: ["admin"],
      permissions: ["manage_admissions"],
    },
    {
      id: "gallery",
      title: "গ্যালারি",
      icon: "🖼️",
      lucideIcon: <Frame className="w-5 h-5" />,
      roles: ["admin", "teacher"],
      permissions: ["manage_gallery"],
      dropdown: [
        { title: "গ্যালারি নিয়ন্ত্রণ", href: "/dashboard/shared/gallery" },
        {
          title: "ফটো এবং ভিডিও লিস্ট",
          href: "/dashboard/shared/gallery/list",
        },
      ],
    },

    {
      id: "students-management",
      title: "শিক্ষার্থী ব্যবস্থাপনা",
      icon: "👥",
      lucideIcon: <Users className="w-5 h-5" />,
      roles: ["admin"],
      permissions: ["manage_users", "manage_students"],
      dropdown: [
        {
          title: "সকল শিক্ষার্থী তালিকা",
          href: "/dashboard/admin/students-management",
        },

        {
          title: "শিক্ষার্থীর আইডি কার্ড জেনারেটর",
          href: "/dashboard/admin/students-management/id-card",
        },
        {
          title: "প্রসঙ্গ / ছাড়পত্র (TC & Character Cert)",
          href: "/dashboard/admin/students-management/certificates",
        },
        {
          title: "অভিভাবকের তথ্য ও যোগাযোগ",
          href: "/dashboard/admin/students-management/parents",
        },
        {
          title: "শিক্ষার্থীর উপস্থিতি রিপোর্ট",
          href: "/dashboard/admin/students-management/attendance-report",
        },

        {
          title: "ঝরে পড়া / নিষ্ক্রিয় শিক্ষার্থী",
          href: "/dashboard/admin/students-management/inactive",
        },
      ],
    },
    {
      id: "teachers-management",
      title: "শিক্ষক ব্যবস্থাপনা",
      icon: "🕌",
      lucideIcon: <UserCheck className="w-5 h-5" />,
      roles: ["admin"],
      permissions: [
        "manage_users",
        "manage_teachers",
        "manage_attendance",
        "teacher_attendance",
      ],
      dropdown: [
        {
          title: "এডমিন সিভি",
          href: "/dashboard/teacher",
        },
        {
          title: "এডমিন হাজিরা",
          href: "/dashboard/teacher/teachers-attendance",
        },
        {
          title: "শিক্ষক আইডি কার্ড তৈরি",
          href: "/dashboard/admin/teachers-management/teachers-id-card",
        },
        {
          title: "শিক্ষক উপস্থিতি রিপোর্ট",
          href: "/dashboard/admin/teachers-management/attendance",
        },
        {
          title: "ছুটির আবেদন ব্যবস্থাপনা",
          href: "/dashboard/admin/teachers-management/leave-applications",
        },
        {
          title: "শ্রেণি শিক্ষক নির্ধারণ",
          href: "/dashboard/admin/teachers-management/class-teachers",
        },
      ],
    },
    {
      id: "staff-management",
      title: "স্টাফ ব্যবস্থাপনা",
      icon: "👥",
      lucideIcon: <Users className="w-5 h-5" />,
      roles: ["admin"],
      permissions: ["manage_users", "manage_staff", "manage_attendance"],
      dropdown: [
        {
          title: "সকল স্টাফ তালিকা",
          href: "/dashboard/admin/staff-management",
        },
        {
          title: "স্টাফ আইডি কার্ড তৈরি",
          href: "/dashboard/admin/staff-management/staff-id-card",
        },
        {
          title: "স্টাফ উপস্থিতি রিপোর্ট",
          href: "/dashboard/admin/staff-management/attendance",
        },
      ],
    },

    {
      id: "finance",
      title: "হিসাব বিভাগ",
      icon: "💰",
      lucideIcon: <Wallet className="w-5 h-5" />,
      roles: ["admin", "accountant"],
      permissions: [
        "manage_finance",
        "accountant",
        "accounts",
        "finance",
        "finance_pending_vouchers",
        "finance_salary_deduction",
      ],
      dropdown: [
        {
          title: "আয়-ব্যয়-রসিদ",
          href: "/dashboard/accountant/finance",
          requiresBaseFinance: true,
        },
        {
          title: "খাত তৈরি",
          href: "/dashboard/accountant/finance/category-management",
          requiresBaseFinance: true,
        },
        {
          title: "পেন্ডিং ভাউচার",
          href: "/dashboard/accountant/finance/pending-vouchers",
          requiredPermission: "finance_pending_vouchers",
        },
        {
          title: "বেতন কর্তন রিপোর্ট",
          href: "/dashboard/accountant/finance/salary-deduction",
          requiredPermission: "finance_salary_deduction",
        },
      ],
    },
    {
      id: "aim-shop",
      title: "AIM Shop",
      icon: "🛒",
      lucideIcon: <ShoppingBag className="w-5 h-5" />,
      roles: ["admin"],
      permissions: ["shop_access"],
      dropdown: [
        {
          title: "Overview (ড্যাশবোর্ড)",
          href: "/dashboard/shop",
        },
        {
          title: "Sell / New Voucher (বিক্রয়)",
          href: "/dashboard/shop/sell",
        },
        {
          title: "Vouchers (ভাউচার তালিকা)",
          href: "/dashboard/shop/vouchers",
        },
        {
          title: "Products (পণ্য তালিকা)",
          href: "/dashboard/shop/products",
        },
        {
          title: "Stock In (স্টক-ইন)",
          href: "/dashboard/shop/stock-in",
        },
        {
          title: "Accounts (হিসাব ও লাভ-ক্ষতি)",
          href: "/dashboard/shop/accounts",
        },
      ],
    },
    {
      id: "parent-corner",
      title: "শিক্ষার্থী ও অভিভাবক কর্নার",
      icon: <GraduationCap className="w-4 h-4" />,
      lucideIcon: <GraduationCap className="w-5 h-5" />,
      roles: ["parent", "student"],
      dropdown: [
        { title: "পোর্টাল ড্যাশবোর্ড", href: "/dashboard/parent" },
        { title: "ভর্তি প্রোফাইল", href: "/dashboard/parent/child-profile" },
        { title: "ফি ও ভাউচার", href: "/dashboard/parent/payments" },
        { title: "পরীক্ষার রুটিন", href: "/dashboard/parent/routines" },
        { title: "পরীক্ষার ফলাফল", href: "/dashboard/parent/results" },
        { title: "প্রবেশপত্র (Admit Card)", href: "/dashboard/parent/admit-card" },
        { title: "ডিজিটাল হাজিরা", href: "/dashboard/parent/attendance" },
        { title: "অফিসিয়াল নোটিশ", href: "/dashboard/parent/notices" },
      ],
    },
    {
      id: "teacher-id-card",
      title: "আমার আইডি কার্ড",
      icon: <CreditCard className="w-4 h-4" />,
      lucideIcon: <CreditCard className="w-5 h-5" />,
      href: "/dashboard/teacher/id-card",
      roles: ["teacher"],
    },
    {
      id: "teacher-leave-application",
      title: "ছুটির আবেদন",
      icon: <FileText className="w-4 h-4" />,
      lucideIcon: <FileText className="w-5 h-5" />,
      href: "/dashboard/teacher/leave-application",
      roles: ["teacher"],
    },
    {
      id: "teacher-class-notices",
      title: "শ্রেণি নোটিশ বোর্ড",
      icon: <IoNotificationsCircle />,
      lucideIcon: <IoNotificationsCircle className="w-5 h-5" />,
      href: "/dashboard/teacher/class-notices",
      roles: ["teacher"],
    },
    {
      id: "notice-board",
      title: "নোটিশ বোর্ড",
      icon: <IoNotificationsCircle />,
      href: "/dashboard/admin/notice",
      roles: ["admin"],
    },
    {
      id: "parent-management",
      title: "অভিভাবক ব্যবস্থাপনা",
      icon: "💬",
      lucideIcon: <MessageSquareQuote className="w-5 h-5" />,
      href: "/dashboard/admin/parent-management",
      roles: ["admin"],
    },
    {
      id: "staff-corner",
      title: "স্টাফ কর্নার",
      icon: "👤",
      lucideIcon: <Users className="w-5 h-5" />,
      roles: ["staff"],
      dropdown: [
        { title: "স্টাফ ড্যাশবোর্ড", href: "/dashboard/staff" },
        {
          title: "ডিজিটাল হাজিরা (২ টার্ম)",
          href: "/dashboard/staff/attendance",
        },
        { title: "স্টাফ আইডি কার্ড", href: "/dashboard/staff/id-card" },
        { title: "স্টাফ নোটিশ ও সার্কুলার", href: "/dashboard/staff/notices" },
      ],
    },
    {
      id: "profile-settings",
      title: "প্রোফাইল সেটিংস",
      icon: "⚙️",
      lucideIcon: <Settings className="w-5 h-5" />,
      href: "/dashboard/profile-settings",
      roles: [
        "admin",
        "teacher",
        "staff",
        "accountant",
        "parent",
        "student",
        "user",
      ],
    },

    {
      id: "administration",
      title: "প্রশাসনিক বিভাগ",
      icon: "🛡️",
      lucideIcon: <Shield className="w-5 h-5" />,
      href: "/dashboard/admin/administration",
      roles: ["admin"],
      permissions: ["manage_roles", "manage_users"],
    },
    {
      id: "superadmin-audit-logs",
      title: "অডিট লগ (Audit Logs)",
      icon: <ClipboardList className="w-4 h-4" />,
      lucideIcon: <ClipboardList className="w-5 h-5" />,
      href: "/dashboard/admin/audit-logs",
      roles: ["superadmin", "super_admin"],
    },
  ];

  const isItemAllowed = (item) => {
    const isSuper = userRole === "superadmin" || userRole === "super_admin";
    // Audit Logs strictly isolated to Super Admin only (regular admins cannot see it)
    if (item.id === "superadmin-audit-logs") {
      return isSuper;
    }
    // Parent Portal is strictly isolated to Admin role only
    if (item.id === "parent-portal") {
      return userRole === "admin" || isSuper;
    }
    // Unified Student & Parent Corner is strictly isolated to student and parent roles
    if (item.id === "parent-corner") {
      return userRole === "parent" || userRole === "student";
    }
    if (item.id === "staff-corner") {
      return userRole === "staff";
    }
    // Avoid duplicate /dashboard/teacher link when user's primary role is already "teacher"
    if (item.id === "teacher-cv-profile" && userRole === "teacher") {
      return false;
    }
    // Admin already has full Notice Board and Teacher ID Card Generator
    if (
      (item.id === "teacher-class-notices" ||
        item.id === "teacher-id-card" ||
        item.id === "teacher-leave-application") &&
      (userRole === "admin" || isSuper)
    ) {
      return false;
    }

    // Admin has full access to all admin and shared menus
    if (userRole === "admin" || isSuper) return true;

    // Direct role match
    if (item.roles && item.roles.includes(userRole)) return true;

    // Direct permission match
    if (
      item.permissions &&
      item.permissions.some((p) => userPermissions.includes(p))
    ) {
      return true;
    }

    // Role-granted-as-permission match (e.g. if user is granted "accountant" permission)
    if (item.roles && item.roles.some((r) => userPermissions.includes(r))) {
      return true;
    }

    // Special aliases
    if (
      item.id === "finance" &&
      (userPermissions.includes("manage_finance") ||
        userPermissions.includes("accountant") ||
        userPermissions.includes("accounts") ||
        userPermissions.includes("finance"))
    )
      return true;
    if (
      item.id === "admission" &&
      userPermissions.includes("manage_admissions")
    )
      return true;
    if (
      item.id === "academics" &&
      (userPermissions.includes("manage_academics") ||
        userPermissions.includes("manage_teachers"))
    )
      return true;
    if (
      item.id === "teacher-cv-profile" &&
      (userPermissions.includes("manage_academics") ||
        userPermissions.includes("manage_teachers") ||
        userPermissions.includes("teacher"))
    )
      return true;
    if (
      item.id === "attendance" &&
      (userPermissions.includes("manage_academics") ||
        userPermissions.includes("manage_attendance") ||
        userPermissions.includes("manage_teachers"))
    )
      return true;
    if (
      item.id === "students-management" &&
      (userPermissions.includes("manage_users") ||
        userPermissions.includes("manage_students"))
    )
      return true;
    if (
      item.id === "teachers-management" &&
      (userPermissions.includes("manage_users") ||
        userPermissions.includes("manage_teachers") ||
        userPermissions.includes("manage_attendance") ||
        userPermissions.includes("teacher_attendance"))
    )
      return true;
    if (
      item.id === "staff-management" &&
      (userPermissions.includes("manage_users") ||
        userPermissions.includes("manage_staff") ||
        userPermissions.includes("manage_attendance"))
    )
      return true;
    if (
      item.id === "administration" &&
      (userPermissions.includes("manage_roles") ||
        userPermissions.includes("manage_users"))
    )
      return true;

    return false;
  };

  const isAdminOrSuper =
    userRole === "admin" ||
    userRole === "superadmin" ||
    userRole === "super_admin";
  const hasBaseFinanceAccess =
    isAdminOrSuper ||
    userRole === "accountant" ||
    userPermissions.includes("manage_finance") ||
    userPermissions.includes("accountant") ||
    userPermissions.includes("accounts") ||
    userPermissions.includes("finance");

  const isDropdownChildAllowed = (child) => {
    if (isAdminOrSuper) return true;
    if (child.requiredPermission) {
      return userPermissions.includes(child.requiredPermission);
    }
    if (child.requiresBaseFinance) {
      return hasBaseFinanceAccess;
    }
    return true;
  };

  // ইউজার রোল ও ডাইনামিক পারমিশন অনুযায়ী ফিল্টার করা মেনুসমূহ (সাব-আইটেম পারমিশনসহ)
  const allowedMenuItems =
    isPending && !liveUser
      ? []
      : menuConfig
          .filter(isItemAllowed)
          .map((item) => {
            if (!Array.isArray(item.dropdown)) return item;
            return {
              ...item,
              dropdown: item.dropdown.filter(isDropdownChildAllowed),
            };
          })
          .filter((item) => !item.dropdown || item.dropdown.length > 0);

  // ডাইনামিকালি রোল অনুযায়ী প্রথম ৪টি পারমিটেড মেনু নিয়ে বটম নেভিগেশন আইটেম তৈরি
  const mobileBottomNavItems = allowedMenuItems.slice(0, 4);

  useEffect(() => {
    if (!isPending) {
      allowedMenuItems.forEach((item) => {
        if (item.dropdown && isNodeActive(item, pathname)) {
          setOpenDropdown(item.id);
        }
      });
    }
  }, [pathname, isPending, userRole]);

  // ডেক্সটপ নেস্টেড সাবমেনু রেন্ডারার
  const renderDesktopSubmenu = (node, index, level = 0) => {
    if (node.submenu) {
      const isOpen = isSubmenuOpen(node.title, node);
      const isActive = isNodeActive(node, pathname);

      return (
        <div key={node.title || index} className="space-y-1">
          <button
            type="button"
            onClick={() => toggleNestedSubmenu(node.title, node)}
            className={`w-full flex items-center justify-between py-2 px-3 text-[11px] sm:text-xs rounded-lg transition-all duration-200 font-semibold ${isOpen || isActive
              ? "text-white bg-accent-hover/50 font-bold"
              : "text-border-soft hover:text-white hover:bg-accent-hover/20"
              }`}
            style={{ paddingLeft: `${12 + level * 8}px` }}
          >
            <span className="truncate">📂 {node.title}</span>
            <span
              className={`text-[8px] transition-transform duration-200 ml-1 ${isOpen ? "rotate-180" : ""
                }`}
            >
              ▼
            </span>
          </button>

          {isOpen && (
            <div className="pl-3 space-y-1 ml-2 overflow-hidden transition-all duration-200 border-l border-border-soft/40">
              {node.submenu.map((child, childIdx) =>
                renderDesktopSubmenu(child, childIdx, level + 1),
              )}
            </div>
          )}
        </div>
      );
    }

    const isChildActive = pathname === node.href;
    return (
      <Link
        key={node.href || index}
        href={node.href || "#"}
        prefetch={false}
        onMouseEnter={() => {
          if (node.href && node.href !== "#") {
            router.prefetch(node.href);
          }
        }}
        className={`flex items-center justify-between gap-2 py-1.5 px-3 text-[10px] sm:text-[11px] rounded-md transition-all duration-200 font-medium ${isChildActive
          ? "text-white font-bold bg-accent/50 border-l-2 border-white pl-2"
          : "text-border-soft hover:text-white hover:bg-accent-hover/20 hover:pl-4"
          }`}
        style={{ paddingLeft: `${12 + level * 6}px` }}
      >
        <span className="truncate">{level === 0 ? "✨" : "✦"} {node.title}</span>
        <LinkPendingHint />
      </Link>
    );
  };

  // মোবাইল অ্যাক্টিভ ড্রয়ার নেস্টেড সাবমেনু রেন্ডারার
  const renderMobileActiveSubmenu = (node, index, level = 0) => {
    if (node.submenu) {
      const isOpen = isSubmenuOpen(node.title, node);
      const isAnyChildActive = isNodeActive(node, pathname);

      return (
        <div key={node.title || index} className="space-y-1">
          <button
            type="button"
            onClick={() => toggleNestedSubmenu(node.title, node)}
            className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs font-bold transition-all ${isOpen || isAnyChildActive
              ? "bg-accent text-white border-white"
              : "bg-primary-hover/50 text-surface-tint border-border-soft/30"
              }`}
            style={{ paddingLeft: `${12 + level * 8}px` }}
          >
            <div className="flex items-center gap-3 truncate">
              <Sparkles className="w-3.5 h-3.5 text-border-soft flex-shrink-0" />
              <span className="truncate">📂 {node.title}</span>
            </div>
            <span
              className={`text-[8px] transition-transform duration-200 ml-1 ${isOpen ? "rotate-180" : ""
                }`}
            >
              ▼
            </span>
          </button>

          {isOpen && (
            <div className="pl-4 space-y-2 py-1 border-l border-border-soft/40 ml-2">
              {node.submenu.map((subChild, childIdx) =>
                renderMobileActiveSubmenu(subChild, childIdx, level + 1),
              )}
            </div>
          )}
        </div>
      );
    }

    const isChildActive = pathname === node.href;
    return (
      <Link
        key={node.href || index}
        href={node.href || "#"}
        onClick={() => setActiveMobileDrawer(null)}
        className={`flex items-center gap-3 p-2.5 rounded-lg border text-[11px] font-semibold transition-all ${isChildActive
          ? "bg-accent text-white border-white font-bold"
          : "bg-primary-hover/40 text-surface-tint border-border-soft/30 hover:bg-accent-hover/30"
          }`}
        style={{ paddingLeft: `${12 + level * 8}px` }}
      >
        <span>✦ {node.title}</span>
      </Link>
    );
  };

  // মোবাইল ফুল ড্রয়ার নেস্টেড সাবমেনু রেন্ডারার
  const renderMobileFullSubmenu = (node, index, level = 0) => {
    if (node.submenu) {
      const isOpen = isSubmenuOpen(node.title, node);
      const isAnyChildActive = isNodeActive(node, pathname);

      return (
        <div
          key={node.title || index}
          className="space-y-1 pl-4 pr-2 py-1 bg-primary-hover/40"
          style={{ paddingLeft: `${16 + level * 8}px` }}
        >
          <button
            type="button"
            onClick={() => toggleNestedSubmenu(node.title, node)}
            className={`w-full flex items-center justify-between p-2 text-xs font-bold transition-colors ${isOpen || isAnyChildActive ? "text-white" : "text-border-soft"
              }`}
          >
            <div className="flex items-center gap-2 truncate">
              <span className="truncate">📂 {node.title}</span>
            </div>
            <span
              className={`text-[8px] transition-transform duration-200 ml-1 ${isOpen ? "rotate-180" : ""
                }`}
            >
              ▼
            </span>
          </button>

          {isOpen && (
            <div className="pl-4 space-y-1 pb-1 border-l border-border-soft/40 ml-1">
              {node.submenu.map((subChild, childIdx) =>
                renderMobileFullSubmenu(subChild, childIdx, level + 1),
              )}
            </div>
          )}
        </div>
      );
    }

    const isChildActive = pathname === node.href;
    return (
      <Link
        key={node.href || index}
        href={node.href || "#"}
        onClick={() => setActiveMobileDrawer(null)}
        className={`flex items-center gap-2 p-2 text-[11px] font-medium transition-colors ${isChildActive
          ? "text-white font-bold bg-accent/50"
          : "text-border-soft hover:text-white"
          }`}
        style={{ paddingLeft: `${16 + level * 8}px` }}
      >
        <Sparkles className="w-2.5 h-2.5 text-border-soft flex-shrink-0" />
        <span>{node.title}</span>
      </Link>
    );
  };

  // বটম মেনু বাটনে ক্লিক হ্যান্ডলার
  const handleBottomNavItemClick = (item) => {
    if (item.dropdown && item.dropdown.length > 0) {
      // সাব-মেনু থাকলে নিজস্ব ড্রয়ার ওপেন করবে
      setActiveMobileDrawer(item);
    } else if (item.href) {
      // ড্রপডাউন না থাকলে ড্রয়ার বন্ধ করে পেজে নেভিগেট হবে (Link component দিয়ে অটো হবে)
      setActiveMobileDrawer(null);
    }
  };

  const displayRoleName = (role) => {
    switch (role) {
      case "superadmin":
      case "super_admin":
        return "Super Admin";
      case "admin":
        return "Admin";
      case "teacher":
        return "Teacher";
      case "staff":
        return "Staff";
      case "accountant":
        return "Accountant";
      case "parent":
        return "Parent";
      case "student":
        return "Student";
      default:
        return role;
    }
  };

  return (
    <>
      {/* ========================================================= */}
      {/* 1. DESKTOP SIDEBAR (বড় স্ক্রিনে দেখাবে: lg:flex)          */}
      {/* ========================================================= */}
      <aside className="hidden lg:flex sticky top-0 left-0 w-66 bg-primary text-gray-100 h-screen flex-col border-r border-border-soft/30 z-50 print:hidden">
        {/* ব্র্যান্ড লোগো */}
        <div className="p-4 border-b border-border-soft/30 flex items-center justify-between bg-primary-hover/60">
          <Link
            href="/"
            className="group flex items-center gap-2.5 focus:outline-none"
          >
            <div className="relative w-10 h-10 rounded-full border border-border-soft p-0.5 flex-shrink-0 flex items-center justify-center bg-white shadow-sm overflow-hidden">
              <Image
                src={siteConfig.assets.logo}
                alt={`${siteConfig.name.short} Logo`}
                width={40}
                height={40}
                sizes="40px"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div>
              <h2 className="font-black text-sm text-white tracking-wide">
                {siteConfig.name.bn}
              </h2>
              <p className="text-[10px] text-border-soft font-medium tracking-wider">
                {siteConfig.address.district}, {siteConfig.address.country}
              </p>
            </div>
          </Link>
        </div>

        {/* মেনু আইটেমসমূহ */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 scrollbar-thin scrollbar-thumb-accent-hover/60 scrollbar-track-transparent">
          {isPending ? (
            <div className="space-y-3 p-2 animate-pulse">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="h-9 bg-accent-hover/40 rounded-xl w-full"
                ></div>
              ))}
            </div>
          ) : (
            allowedMenuItems.map((item) => {
              const isDropdownOpen = openDropdown === item.id;
              const hasDropdown = !!item.dropdown;
              const isActive = pathname === item.href;

              return (
                <div key={item.id} className="space-y-1">
                  {hasDropdown ? (
                    <button
                      onClick={() =>
                        setOpenDropdown(isDropdownOpen ? null : item.id)
                      }
                      className={`w-full flex items-center justify-between px-3 py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 group/btn ${isDropdownOpen
                        ? "bg-accent text-white shadow-md border-l-4 border-white pl-2"
                        : "text-surface-tint/90 hover:bg-accent-hover/40 hover:text-white hover:translate-x-1"
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-base group-hover/btn:scale-110 transition-transform">
                          {item.icon}
                        </span>
                        <span className="font-semibold tracking-wide text-left">
                          {item.title}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] text-border-soft transition-transform duration-300 ${isDropdownOpen ? "rotate-180 text-white" : ""}`}
                      >
                        ▼
                      </span>
                    </button>
                  ) : (
                    <Link
                      href={item.href || "#"}
                      prefetch={false}
                      onMouseEnter={() => {
                        if (item.href && item.href !== "#") {
                          router.prefetch(item.href);
                        }
                      }}
                      className={`flex items-center justify-between gap-3 px-3 py-2.5 text-xs sm:text-sm rounded-xl transition-all duration-300 group/link ${isActive
                        ? "bg-accent text-white font-black shadow-md border-r-4 border-white scale-[1.02]"
                        : "text-surface-tint/90 hover:bg-accent-hover/40 hover:text-white hover:translate-x-1"
                        }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="text-base transform group-hover/link:scale-110 transition-transform">
                          {item.icon}
                        </span>
                        <span className="font-semibold tracking-wide truncate">
                          {item.title}
                        </span>
                      </span>
                      <LinkPendingHint />
                    </Link>
                  )}

                  {/* ড্রপডাউন মেনু — only mount nested Link elements when open to prevent idle prefetch storms */}
                  {hasDropdown && isDropdownOpen && (
                    <div className="pl-4 space-y-1 border-l-2 border-border-soft/40 ml-5 py-1 transition-all duration-200">
                      {item.dropdown.map((sub, subIdx) =>
                        renderDesktopSubmenu(sub, subIdx, 0),
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* ইউজার প্রোফাইল কার্ড */}
        {!isPending && user && (
          <div className="p-3 border-t border-border-soft/30 bg-primary-hover/60">
            <Link
              href="/dashboard/profile-settings"
              className="flex items-center gap-3 px-2 py-2 rounded-xl bg-primary/80 border border-border-soft/30 hover:bg-accent-hover/50 hover:border-white/40 transition-all group"
              title="প্রোফাইল সেটিংস"
            >
              <div className="w-8 h-8 rounded-full bg-accent text-white flex items-center justify-center font-black text-sm group-hover:scale-105 transition-transform shadow-xs">
                {user?.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.image}
                    alt="Profile"
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <span className="uppercase">{avatarLetter}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-white truncate group-hover:text-border-soft transition-colors">
                  {userName}
                </h4>
                <span className="inline-block text-[9px] font-extrabold bg-accent/25 text-border-soft border border-border-soft/30 px-2 py-0.5 rounded-md uppercase tracking-widest mt-0.5">
                  {displayRoleName(userRole)}
                </span>
              </div>
              <Settings className="w-3.5 h-3.5 text-border-soft opacity-75 group-hover:opacity-100 group-hover:rotate-90 transition-all" />
            </Link>
          </div>
        )}
      </aside>

      {/* ========================================================= */}
      {/* 2. MOBILE BOTTOM NAVBAR (ছোট স্ক্রিনে দেখাবে: lg:hidden)      */}
      {/* ========================================================= */}

      <div className="fixed bottom-0 left-0 right-0 z-50 bg-primary border-t-2 border-border-soft/40 shadow-2xl lg:hidden pb-safe print:hidden">
        <div className="flex justify-around items-center h-16 px-1">
          {/* রোল ভিত্তিক ৪টি স্পেসিফিক ডাইনামিক মেনু */}
          {mobileBottomNavItems.map((item) => {
            const hasDropdown = item.dropdown && item.dropdown.length > 0;
            const isDrawerActive = activeMobileDrawer?.id === item.id;
            const isRouteActive = item.href
              ? pathname === item.href
              : item.dropdown?.some((sub) => {
                if (sub.href) {
                  return pathname.startsWith(sub.href.split("?")[0]);
                }
                if (sub.submenu) {
                  return sub.submenu.some(
                    (child) =>
                      child.href &&
                      pathname.startsWith(child.href.split("?")[0]),
                  );
                }
                return false;
              });

            const Content = (
              <>
                {(isDrawerActive || isRouteActive) && (
                  <span className="absolute top-0 w-8 h-1 bg-accent rounded-full shadow-md" />
                )}
                <div
                  className={`transition-transform duration-300 ${isDrawerActive || isRouteActive ? "scale-110" : ""}`}
                >
                  {item.lucideIcon}
                </div>
                <span className="text-[10px] mt-1 tracking-tight font-medium truncate max-w-[70px]">
                  {item.title}
                </span>
              </>
            );

            if (hasDropdown) {
              return (
                <button
                  key={item.id}
                  onClick={() => handleBottomNavItemClick(item)}
                  className={`flex flex-col items-center justify-center flex-1 h-full transition-all duration-300 relative ${isDrawerActive || isRouteActive
                    ? "text-accent font-bold"
                    : "text-border-soft/80 hover:text-white"
                    }`}
                >
                  {Content}
                </button>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href || "#"}
                onClick={() => setActiveMobileDrawer(null)}
                className={`flex flex-col items-center justify-center flex-1 h-full transition-all duration-300 relative ${isRouteActive
                  ? "text-accent font-bold"
                  : "text-border-soft/80 hover:text-white"
                  }`}
              >
                {Content}
              </Link>
            );
          })}

          {/* 'অন্যান্য' মেনু বাটন (সব মেনুর সমন্বিত ড্রয়ার খুলবে) */}
          <button
            onClick={() =>
              setActiveMobileDrawer(
                activeMobileDrawer === "full" ? null : "full",
              )
            }
            className={`flex flex-col items-center justify-center flex-1 h-full transition-all duration-300 relative ${activeMobileDrawer === "full"
              ? "text-accent font-bold"
              : "text-border-soft/80 hover:text-white"
              }`}
          >
            {activeMobileDrawer === "full" && (
              <span className="absolute top-0 w-8 h-1 bg-accent rounded-full" />
            )}
            <div
              className={`p-1 rounded-lg transition-transform duration-300 ${activeMobileDrawer === "full" ? "rotate-90 text-accent" : ""}`}
            >
              {activeMobileDrawer === "full" ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </div>
            <span className="text-[10px] mt-0.5 font-medium">অন্যান্য</span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. DYNAMIC BOTTOM SHEET DRAWERS                           */}
      {/* ========================================================= */}

      {activeMobileDrawer && (
        <div
          className="fixed inset-0 z-40 bg-primary/60 backdrop-blur-xs lg:hidden transition-all duration-300"
          onClick={() => setActiveMobileDrawer(null)}
        >
          <div
            className="fixed bottom-16 left-0 right-0 max-h-[75vh] bg-primary rounded-t-3xl overflow-y-auto p-4 border-t border-border-soft/40 text-gray-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* ড্রয়ার গ্রিপ বার */}
            <div className="w-12 h-1.5 bg-border-soft/50 rounded-full mx-auto mb-3" />

            {/* ৩.১ নির্দিষ্ট মেনুর নিজ ড্রয়ার (Item-Specific Drawer) */}
            {typeof activeMobileDrawer === "object" &&
              activeMobileDrawer?.dropdown && (
                <div>
                  <div className="flex items-center justify-between border-b border-border-soft/30 pb-3 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{activeMobileDrawer.icon}</span>
                      <h3 className="font-bold text-white text-base">
                        {activeMobileDrawer.title}
                      </h3>
                    </div>
                    <button
                      onClick={() => setActiveMobileDrawer(null)}
                      className="text-border-soft hover:text-white"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 pb-4">
                    {activeMobileDrawer.dropdown.map((subItem, idx) =>
                      renderMobileActiveSubmenu(subItem, idx, 0),
                    )}
                  </div>
                </div>
              )}

            {/* ৩.২ 'অন্যান্য' সম্পূর্ণ মেনু ড্রয়ার (Full Menu Drawer) */}
            {activeMobileDrawer === "full" && (
              <div>
                {!isPending && session && (
                  <div className="bg-primary-hover/80 border border-border-soft/30 p-3 rounded-2xl mb-4 flex items-center justify-between shadow-inner">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-accent text-white font-bold flex items-center justify-center text-sm shadow-xs">
                        {avatarLetter.toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs text-white font-semibold">
                          {userName}
                        </p>
                        <p className="text-[10px] text-border-soft capitalize">
                          {displayRoleName(userRole)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="text-center font-bold text-white text-sm mb-3 pb-2 border-b border-border-soft/30">
                  সকল ড্যাশবোর্ড মেনুসমূহ
                </div>

                <div className="space-y-2 pb-6">
                  {allowedMenuItems.map((item) => {
                    const hasDropdown = !!item.dropdown;
                    const isDropdownOpen = openDropdown === item.id;
                    const isActive = pathname === item.href;

                    return (
                      <div
                        key={item.id}
                        className="bg-primary-hover/40 rounded-xl border border-border-soft/25 overflow-hidden"
                      >
                        {hasDropdown ? (
                          <div>
                            <button
                              onClick={() =>
                                setOpenDropdown(isDropdownOpen ? null : item.id)
                              }
                              className={`w-full flex justify-between items-center p-3 text-left font-medium transition-colors ${isDropdownOpen
                                ? "bg-accent text-white"
                                : "text-surface-tint"
                                }`}
                            >
                              <div className="flex items-center gap-3">
                                <span className="text-base">{item.icon}</span>
                                <span className="text-xs font-semibold">
                                  {item.title}
                                </span>
                              </div>
                              <ChevronDown
                                className={`w-4 h-4 text-border-soft transition-transform duration-300 ${isDropdownOpen ? "rotate-180 text-white" : ""}`}
                              />
                            </button>

                            {isDropdownOpen && (
                              <div className="bg-primary/90 border-t border-border-soft/30 divide-y divide-border-soft/20">
                                {item.dropdown.map((subItem, subIdx) =>
                                  renderMobileFullSubmenu(subItem, subIdx, 0),
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <Link
                            href={item.href || "#"}
                            onClick={() => setActiveMobileDrawer(null)}
                            className={`flex items-center gap-3 p-3 text-xs font-semibold transition-colors ${isActive
                              ? "text-white bg-accent"
                              : "text-surface-tint hover:text-white"
                              }`}
                          >
                            <span className="text-base">{item.icon}</span>
                            {item.title}
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
