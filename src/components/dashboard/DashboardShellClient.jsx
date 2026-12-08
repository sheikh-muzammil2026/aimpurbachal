"use client";

import Sidebar from "@/components/dashboard/sidebar";
import Link from "next/link";
import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { DashboardUserProvider } from "@/context/DashboardUserContext";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import LinkPendingHint from "@/components/shared/LinkPendingHint";

export default function DashboardShellClient({ initialUser, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { language } = useLanguage();
  const [currentTime, setCurrentTime] = useState("");

  // Listen for cross-tab auth/permission sync and refresh Server Component tree cleanly
  useEffect(() => {
    let channel;
    try {
      channel = new BroadcastChannel("aim-auth-sync");
      channel.onmessage = (event) => {
        if (
          event.data?.type === "PERMISSIONS_UPDATED" ||
          event.data?.type === "ROLE_UPDATED" ||
          event.data?.type === "PROFILE_UPDATED"
        ) {
          router.refresh();
        }
      };
    } catch (_) {}

    const handleCustomSync = () => router.refresh();
    window.addEventListener("aim-auth-sync", handleCustomSync);
    window.addEventListener("storage", handleCustomSync);

    return () => {
      if (channel) channel.close();
      window.removeEventListener("aim-auth-sync", handleCustomSync);
      window.removeEventListener("storage", handleCustomSync);
    };
  }, [router]);

  // Initialize saved theme preference
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "light";
    if (savedTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  // Live localized date display
  useEffect(() => {
    const updateTime = () => {
      const options = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      };
      const today = new Date();
      const localeCode =
        language === "ar" ? "ar-SA" : language === "en" ? "en-US" : "bn-BD";
      setCurrentTime(today.toLocaleDateString(localeCode, options));
    };
    updateTime();
    const timer = setInterval(updateTime, 60000);
    return () => clearInterval(timer);
  }, [language]);

  // Redirect bare /dashboard route to role home cleanly if visited via client link
  useEffect(() => {
    if (
      (pathname === "/dashboard" || pathname === "/dashboard/") &&
      initialUser?.role
    ) {
      const role = String(initialUser.role).toLowerCase();
      const target =
        role === "admin" || role === "superadmin"
          ? "/dashboard/admin"
          : role === "teacher"
            ? "/dashboard/teacher"
            : role === "staff"
              ? "/dashboard/staff"
              : role === "accountant"
                ? "/dashboard/accountant/finance"
                : role === "parent"
                  ? "/dashboard/parent"
                  : "/dashboard/student";
      router.replace(target);
    }
  }, [pathname, initialUser?.role, router]);

  return (
    <DashboardUserProvider initialUser={initialUser}>
      <div className="flex h-[100dvh] bg-surface-tint/40 text-text-body antialiased font-sans w-full selection:bg-primary selection:text-text-on-primary overflow-hidden">
        <Sidebar initialUser={initialUser} />

      <div className="flex-1 flex flex-col min-w-0 h-[100dvh] overflow-hidden">
        <header className="relative bg-primary border-b border-border-soft/30 h-14 sm:h-16 px-3 sm:px-6 flex items-center justify-between gap-2 sticky top-0 z-30 shadow-md flex-shrink-0 print:hidden text-text-on-primary">
          <div className="pointer-events-none absolute top-0 inset-x-0 h-[1px] border-brand-divider" />

          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              href="/"
              className="relative flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-text-on-primary bg-white/10 hover:bg-accent border border-border-soft/40 rounded-xl transition-all shadow-xs shrink-0"
              title={
                language === "ar"
                  ? "العودة إلى الصفحة الرئيسية"
                  : language === "en"
                    ? "Back to Home Page"
                    : "মূল হোম পেজে ফিরে যান"
              }
            >
              <span>🏠</span>
              <LinkPendingHint className="absolute -top-0.5 -right-0.5" />
            </Link>

            <div className="flex flex-col min-w-0">
              <h2 className="font-black text-sm sm:text-base text-text-on-primary tracking-wide lg:block hidden truncate">
                {language === "ar"
                  ? "لوحة التحكم"
                  : language === "en"
                    ? "Control Panel"
                    : "কন্ট্রোল প্যানেল"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-2 bg-white/10 border border-border-soft/30 px-3 py-1.5 rounded-xl text-xs font-bold text-surface-tint">
              <span>📅</span>
              <span>
                {currentTime ||
                  (language === "ar"
                    ? "تاريخ اليوم"
                    : language === "en"
                      ? "Today's Date"
                      : "আজকের তারিখ")}
              </span>
            </div>

            <LanguageSwitcher />

            <Link
              href="/dashboard/profile-settings"
              className="relative p-1.5 sm:p-2 rounded-xl border border-border-soft/30 bg-white/10 hover:bg-accent text-text-on-primary transition-all focus:outline-hidden"
              title="প্রোফাইল সেটিংস"
            >
              <span className="text-sm">⚙️</span>
              <LinkPendingHint className="absolute -top-0.5 -right-0.5" />
            </Link>
          </div>
        </header>

          <main className="flex-1 overflow-y-auto overflow-x-hidden pb-24 sm:pb-20 lg:pb-10 px-3 sm:px-6 lg:px-8 py-4 sm:py-6 bg-surface-tint/40 scroll-smooth transition-colors duration-300">
            {children}
          </main>
        </div>
      </div>
    </DashboardUserProvider>
  );
}
