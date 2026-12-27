"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { getRoleDashboardPath, isAdminOrSuperRole } from "@/lib/roleRouting";
import { toast } from "react-toastify";
import { Eye, EyeOff, X } from "lucide-react";
import siteConfig from "@/config/siteConfig";

export default function LoginPage({ onClose }) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [formData, setFormData] = useState({
    identifier: "",
    password: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const resolveRoleDashboard = (rawRole) => getRoleDashboardPath(rawRole);

  // If already logged in, verify live server session before redirecting (prevents logout bounce loops)
  useEffect(() => {
    if (isPending || !session?.user) return;
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("loggedOut") === "1") {
        return;
      }
    }

    let active = true;
    const verifyAndRedirect = async () => {
      try {
        const res = await fetch("/api/auth/get-session?disableCookieCache=true", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        if (!active || !res.ok) return;
        const fresh = await res.json().catch(() => null);
        if (active && fresh?.user) {
          router.replace(getRoleDashboardPath(fresh.user.role));
        }
      } catch (_) {}
    };

    verifyAndRedirect();
    return () => {
      active = false;
    };
  }, [session, isPending, router]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);

      const rawIdentifier = String(formData.identifier || "").trim();
      const isEmailLogin = rawIdentifier.includes("@");

      let loggedInUser = null;
      let authErrorMessage = null;

      if (isEmailLogin) {
        const { data, error } = await authClient.signIn.email({
          email: rawIdentifier,
          password: formData.password,
        });
        if (data && !error) {
          loggedInUser = data.user;
        } else {
          authErrorMessage =
            error?.message || "ভুল ইমেইল বা পাসওয়ার্ড। আবার চেষ্টা করুন।";
        }
      } else {
        const res = await fetch("/api/auth/student-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identifier: rawIdentifier,
            password: formData.password,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json?.success) {
          loggedInUser = json.user;
        } else {
          authErrorMessage =
            json?.message || "ভুল শিক্ষার্থী আইডি বা পাসওয়ার্ড। আবার চেষ্টা করুন।";
        }
      }

      if (loggedInUser) {
        if (loggedInUser.mustChangePassword) {
          toast.info(
            "লগইন সফল হয়েছে! নিরাপত্তার জন্য প্রোফাইল পেজ থেকে ডিফল্ট পাসওয়ার্ড পরিবর্তন করে নিন।",
          );
        } else {
          toast.success("স্বাগতম! লগইন সফল হয়েছে।");
        }

        const userRole = (loggedInUser?.role || "student").toLowerCase();
        const isAdminOrSuper = isAdminOrSuperRole(userRole);

        // 1. Check for callbackUrl query parameter
        let callbackUrl = null;
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          callbackUrl = params.get("callbackUrl");
        }

        let targetUrl = null;
        if (
          callbackUrl &&
          callbackUrl.startsWith("/") &&
          !callbackUrl.startsWith("//") &&
          !callbackUrl.startsWith("/login")
        ) {
          if (callbackUrl.startsWith("/dashboard")) {
            const normalizedCallback = callbackUrl.replace(
              /^\/dashboard\/(super_admin|super-admin|superadmin)(\/|$)/i,
              "/dashboard/admin$2",
            );
            const isStudentOrParentCallback =
              (userRole === "student" || userRole === "parent") &&
              (normalizedCallback.startsWith("/dashboard/parent") ||
                normalizedCallback.startsWith("/dashboard/student"));
            if (
              isAdminOrSuper ||
              isStudentOrParentCallback ||
              normalizedCallback.startsWith(`/dashboard/${userRole}`) ||
              normalizedCallback.startsWith("/dashboard/profile-settings") ||
              normalizedCallback.startsWith("/dashboard/shared")
            ) {
              targetUrl = normalizedCallback.startsWith("/dashboard/student")
                ? "/dashboard/parent"
                : normalizedCallback === "/dashboard" ||
                    normalizedCallback === "/dashboard/"
                  ? resolveRoleDashboard(userRole)
                  : normalizedCallback;
            }
          } else {
            targetUrl = callbackUrl;
          }
        }

        if (!targetUrl) {
          targetUrl = resolveRoleDashboard(userRole);
        }

        // 2. Broadcast auth sync event across tabs and components (like sidebar)
        const authSyncChannel = siteConfig.storageKeys.authSyncChannel;
        try {
          const channel = new BroadcastChannel(authSyncChannel);
          channel.postMessage({ type: "ROLE_UPDATED" });
          channel.close();
        } catch (_) {}
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event(authSyncChannel));
        }

        // 3. Ensure session cache is synced before navigating
        if (typeof authClient.getSession === "function") {
          try {
            await authClient.getSession();
          } catch (_) {}
        }

        // 4. Navigate to target dashboard and refresh router cache
        router.refresh();
        router.push(targetUrl);
        return;
      }

      if (authErrorMessage) {
        toast.error(authErrorMessage);
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error("Authentication lifecycle crash:", err);
      toast.error("লগইন করার সময় একটি অপ্রত্যাশিত সমস্যা হয়েছে।");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[820px] bg-surface-tint flex items-center justify-center py-12 sm:py-16">
      <div className="site-container flex items-center justify-center w-full">
        <div className="relative max-w-md w-full space-y-7 bg-white p-6 sm:p-8 rounded-2xl shadow-xl border border-border-soft text-text-body">
          {/* হোম / ক্লোজ বাটন */}
          <Link
            href="/"
            onClick={() => {
              if (typeof onClose === "function") onClose();
            }}
            className="absolute top-4 right-4 text-slate-400 hover:text-primary transition-colors p-1.5 rounded-full hover:bg-surface-tint cursor-pointer"
            title="হোম পেজে ফিরে যান"
            aria-label="হোম পেজে ফিরে যান"
          >
            <X className="w-5 h-5" />
          </Link>

          {/* হেডার ও লোগো */}
          <div className="text-center">
            <Link
              href="/"
              onClick={() => {
                if (typeof onClose === "function") onClose();
              }}
              className="inline-block group focus:outline-none"
              title="হোম পেজে ফিরে যান"
            >
              <div className="mx-auto inline-flex items-center justify-center rounded-xl px-3 py-1.5 bg-white shadow-md ring-1 ring-border-soft/80 border border-primary/20 transition-transform duration-200 group-hover:scale-105 group-hover:shadow-lg">
                <Image
                  src={siteConfig.assets.logo}
                  alt={`${siteConfig.name.short} Logo`}
                  width={180}
                  height={128}
                  className="h-14 sm:h-16 w-auto object-contain"
                  priority
                />
              </div>
            </Link>
            <h2 className="mt-4 text-2xl font-black text-primary">
              অ্যাকাউন্টে লগইন করুন
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 font-medium">
              {siteConfig.name.bn} ম্যানেজমেন্ট সিস্টেম
            </p>
          </div>

          <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-4">
              {/* ইমেইল অথবা শিক্ষার্থী আইডি ইনপুট */}
              <div>
                <label className="block text-xs font-bold text-primary mb-1.5">
                  ইমেইল অথবা শিক্ষার্থী আইডি (Student ID)
                </label>
                <input
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  required
                  value={formData.identifier}
                  onChange={handleChange}
                  placeholder="example@domain.com অথবা 0401"
                  className="w-full px-3.5 py-2.5 border border-border-soft rounded-xl bg-white text-text-body focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent text-sm transition-all"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  শিক্ষার্থী ও অভিভাবক সরাসরি শিক্ষার্থী আইডি দিয়ে লগইন করতে পারবেন। প্রথমবার লগইনের ডিফল্ট পাসওয়ার্ড হলো শিক্ষার্থী আইডি নম্বর।
                </p>
              </div>

              {/* পাসওয়ার্ড ইনপুট */}
              <div>
                <label className="block text-xs font-bold text-primary mb-1.5">
                  পাসওয়ার্ড
                </label>
                <div className="relative">
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="w-full pl-3.5 pr-10 py-2.5 border border-border-soft rounded-xl bg-white text-text-body focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent text-sm font-mono transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-primary cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4.5 w-4.5" />
                    ) : (
                      <Eye className="h-4.5 w-4.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* রিমেম্বার মি ও পাসওয়ার্ড রিসেট */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-accent focus:ring-accent border-border-soft rounded cursor-pointer"
                />
                <label
                  htmlFor="remember-me"
                  className="ml-2 block text-slate-700 font-medium cursor-pointer"
                >
                  মনে রাখুন
                </label>
              </div>

              <div>
                <Link
                  href="/forgot-password"
                  className="font-bold text-accent hover:text-primary hover:underline"
                >
                  পাসওয়ার্ড ভুলে গেছেন?
                </Link>
              </div>
            </div>

            {/* সাবমিট বাটন */}
            <div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 bg-accent hover:bg-accent-hover text-white text-sm font-bold rounded-xl shadow-md transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? "প্রবেশ করা হচ্ছে..." : "প্রবেশ করুন (Login)"}
              </button>
            </div>
          </form>

          {/* রেজিস্টার লিংক */}
          <div className="text-center pt-2 border-t border-border-soft/40">
            <p className="text-xs sm:text-sm text-slate-600">
              নতুন অ্যাকাউন্ট তৈরি করতে চান?{" "}
              <Link
                href="/register"
                className="font-bold text-accent hover:text-primary hover:underline ml-1"
              >
                এখানে রেজিস্ট্রেশন করুন
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
