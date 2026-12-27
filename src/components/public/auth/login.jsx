"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { toast } from "react-toastify";
import { Eye, EyeOff, X } from "lucide-react";
import siteConfig from "@/config/siteConfig";

export default function LoginPage({ onClose }) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // If already logged in, redirect to the appropriate dashboard
  useEffect(() => {
    if (!isPending && session?.user) {
      const userRole = (session.user.role || "student").toLowerCase();
      const target =
        userRole === "admin"
          ? "/dashboard/admin"
          : userRole === "teacher"
          ? "/dashboard/teacher"
          : userRole === "staff"
          ? "/dashboard/staff"
          : userRole === "accountant"
          ? "/dashboard/accountant"
          : userRole === "parent"
          ? "/dashboard/parent"
          : "/dashboard/student";
      router.replace(target);
    }
  }, [session, isPending, router]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);

      const { data, error } = await authClient.signIn.email({
        email: formData.email,
        password: formData.password,
      });

      if (data && !error) {
        toast.success("স্বাগতম! লগইন সফল হয়েছে।");

        const userRole = (data?.user?.role || "student").toLowerCase();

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
            if (
              userRole === "admin" ||
              callbackUrl.startsWith(`/dashboard/${userRole}`) ||
              callbackUrl.startsWith("/dashboard/profile-settings") ||
              callbackUrl.startsWith("/dashboard/shared")
            ) {
              targetUrl = callbackUrl;
            }
          } else {
            targetUrl = callbackUrl;
          }
        }

        if (!targetUrl) {
          if (userRole === "admin") {
            targetUrl = "/dashboard/admin";
          } else if (userRole === "teacher") {
            targetUrl = "/dashboard/teacher";
          } else if (userRole === "staff") {
            targetUrl = "/dashboard/staff";
          } else if (userRole === "accountant") {
            targetUrl = "/dashboard/accountant";
          } else if (userRole === "parent") {
            targetUrl = "/dashboard/parent";
          } else if (userRole === "student") {
            targetUrl = "/dashboard/student";
          } else {
            targetUrl = "/dashboard";
          }
        }

        // 2. Broadcast auth sync event across tabs and components (like sidebar)
        try {
          const channel = new BroadcastChannel("aim-auth-sync");
          channel.postMessage({ type: "ROLE_UPDATED" });
          channel.close();
        } catch (_) {}
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("aim-auth-sync"));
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

      if (error) {
        toast.error(
          error.message || "ভুল ইমেইল বা পাসওয়ার্ড। আবার চেষ্টা করুন।",
        );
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
              {/* ইমেইল ইনপুট */}
              <div>
                <label className="block text-xs font-bold text-primary mb-1.5">
                  ইমেইল ঠিকানা
                </label>
                <input
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="example@domain.com"
                  className="w-full px-3.5 py-2.5 border border-border-soft rounded-xl bg-white text-text-body focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent text-sm transition-all"
                />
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
