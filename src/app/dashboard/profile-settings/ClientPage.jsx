"use client";

import { serverRequest } from "@/lib/serverActionClient";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import siteConfig from "@/config/siteConfig";
import {
  broadcastProfileUpdate,
  parseProfileSyncStorageEvent,
} from "@/lib/profileSync";
import {
  User,
  Mail,
  Lock,
  Camera,
  CheckCircle,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";

const DEFAULT_AVATAR = siteConfig.assets.defaultAvatar;

export default function ProfileSettingsPage({
  initialData = {},
  initialUser = null,
}) {
  const router = useRouter();
  const fileInputRef = useRef(null);
  const { data: session, isPending, refetch } = authClient.useSession();
  const resolvedUser = initialData?.liveUser || session?.user || initialUser;
  const user = resolvedUser;

  // Name & Image state (hydrated immediately from SSR initialData)
  const [name, setName] = useState(resolvedUser?.name || "");
  const [image, setImage] = useState(resolvedUser?.image || "");
  const [hydratedEmail, setHydratedEmail] = useState(resolvedUser?.email || "");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: "", text: "" });

  // Email update state
  const [newEmail, setNewEmail] = useState("");
  const [sendingEmailOtp, setSendingEmailOtp] = useState(false);
  const [emailMsg, setEmailMsg] = useState({ type: "", text: "" });

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState({ type: "", text: "" });

  if (resolvedUser?.email && resolvedUser.email !== hydratedEmail) {
    setHydratedEmail(resolvedUser.email);
    setName(resolvedUser.name || "");
    setImage(resolvedUser.image || "");
  }

  // Listen for profile photo updates coming from /dashboard/teacher or other tabs
  useEffect(() => {
    const activeEmailLower = String(user?.email || "").trim().toLowerCase();
    const applySyncPayload = (payload) => {
      if (!payload || payload.type !== "PROFILE_UPDATED") return;
      if (payload.email && activeEmailLower && payload.email !== activeEmailLower) {
        return;
      }
      if (payload.image !== undefined) setImage(payload.image);
      if (payload.name !== undefined) setName(payload.name);
    };

    let channel;
    try {
      channel = new BroadcastChannel("aim-auth-sync");
      channel.onmessage = (event) => applySyncPayload(event.data);
    } catch (_) {}

    const handleCustom = (event) => applySyncPayload(event?.detail);
    const handleStorage = (event) =>
      applySyncPayload(parseProfileSyncStorageEvent(event));

    window.addEventListener("aim-auth-sync", handleCustom);
    window.addEventListener("storage", handleStorage);

    return () => {
      if (channel) channel.close();
      window.removeEventListener("aim-auth-sync", handleCustom);
      window.removeEventListener("storage", handleStorage);
    };
  }, [user?.email]);

  // Handle Image Upload via Server Action (zero hardcoded API keys)
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setProfileMsg({
        type: "error",
        text: "শুধুমাত্র ইমেজ ফাইল (JPG, PNG ইত্যাদি) আপলোড করা যাবে।",
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setProfileMsg({
        type: "error",
        text: "ছবির সাইজ ৩MB-র কম হতে হবে।",
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    try {
      setUploadingImage(true);
      setProfileMsg({ type: "", text: "" });

      const formData = new FormData();
      formData.append("image", file);

      const response = await serverRequest("/api/upload-image", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (data.success && data.data?.display_url) {
        setImage(data.data.display_url);
        setProfileMsg({
          type: "success",
          text: "ছবি সফলভাবে নির্বাচিত হয়েছে! সেভ করতে 'প্রোফাইল সংরক্ষণ করুন' বাটনে চাপুন।",
        });
      } else {
        setProfileMsg({
          type: "error",
          text: data.error?.message || data.message || "ছবি আপলোড ব্যর্থ হয়েছে।",
        });
      }
    } catch (err) {
      console.error("Image upload error:", err);
      setProfileMsg({
        type: "error",
        text: "ছবি আপলোড সার্ভারের সাথে যোগাযোগ ব্যর্থ হয়েছে।",
      });
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Save Profile (Name & Image — synced across user + teacher CV collections)
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setProfileMsg({ type: "error", text: "নাম খালি রাখা যাবে না।" });
      return;
    }

    try {
      setSavingProfile(true);
      setProfileMsg({ type: "", text: "" });

      const cleanName = name.trim();
      const cleanImage = image.trim();

      const res = await serverRequest("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id || user?._id,
          email: user?.email,
          name: cleanName,
          image: cleanImage,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setProfileMsg({
          type: "success",
          text: "প্রোফাইল সফলভাবে আপডেট ও সিঙ্ক করা হয়েছে!",
        });
        if (typeof refetch === "function") {
          await refetch({ query: { disableCookieCache: true } }).catch(() => {});
        }
        broadcastProfileUpdate({
          email: user?.email,
          image: cleanImage,
          name: cleanName,
        });
        router.refresh();
      } else {
        setProfileMsg({
          type: "error",
          text: data.message || "প্রোফাইল আপডেট ব্যর্থ হয়েছে।",
        });
      }
    } catch (err) {
      console.error("Save profile error:", err);
      setProfileMsg({
        type: "error",
        text: "সার্ভারে যোগাযোগ করতে সমস্যা হয়েছে।",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  // Request Email Update
  const handleRequestEmailUpdate = async (e) => {
    e.preventDefault();
    if (!newEmail.trim() || !newEmail.includes("@")) {
      setEmailMsg({
        type: "error",
        text: "একটি সঠিক নতুন ইমেইল ঠিকানা লিখুন।",
      });
      return;
    }

    if (newEmail.trim().toLowerCase() === user?.email?.toLowerCase()) {
      setEmailMsg({
        type: "error",
        text: "এটি আপনার বর্তমান ইমেইল। নতুন কোনো ইমেইল ঠিকানা দিন।",
      });
      return;
    }

    try {
      setSendingEmailOtp(true);
      setEmailMsg({ type: "", text: "" });

      const res = await serverRequest("/api/user/request-email-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id || user?._id,
          email: user?.email,
          newEmail: newEmail.trim().toLowerCase(),
        }),
      });

      const data = await res.json();
      if (data.success) {
        setEmailMsg({
          type: "success",
          text:
            data.message ||
            "নতুন ইমেইলে ভেরিফিকেশন লিংক পাঠানো হয়েছে। ইনবক্স চেক করুন।",
        });
      } else {
        setEmailMsg({
          type: "error",
          text: data.message || "ইমেইল ভেরিফিকেশন লিংক পাঠাতে ব্যর্থ হয়েছে।",
        });
      }
    } catch (err) {
      console.error("Email update error:", err);
      setEmailMsg({
        type: "error",
        text: "সার্ভারে যোগাযোগ করতে সমস্যা হয়েছে।",
      });
    } finally {
      setSendingEmailOtp(false);
    }
  };

  // Change Password
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      setPasswordMsg({
        type: "error",
        text: "বর্তমান পাসওয়ার্ড প্রদান করুন।",
      });
      return;
    }

    if (newPassword.length < 6) {
      setPasswordMsg({
        type: "error",
        text: "নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMsg({
        type: "error",
        text: "নতুন পাসওয়ার্ড ও কনফার্ম পাসওয়ার্ড মিলছে না।",
      });
      return;
    }

    try {
      setChangingPassword(true);
      setPasswordMsg({ type: "", text: "" });

      const res = await serverRequest("/api/user/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id || user?._id,
          email: user?.email,
          currentPassword,
          newPassword,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setPasswordMsg({
          type: "success",
          text: "পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!",
        });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setPasswordMsg({
          type: "error",
          text: data.message || "পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে।",
        });
      }
    } catch (err) {
      console.error("Change password error:", err);
      setPasswordMsg({
        type: "error",
        text: "সার্ভারে যোগাযোগ করতে সমস্যা হয়েছে।",
      });
    } finally {
      setChangingPassword(false);
    }
  };

  if (isPending && !user) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
        <span className="ml-3 text-sm font-semibold text-text-muted">
          প্রোফাইল তথ্য লোড হচ্ছে...
        </span>
      </div>
    );
  }

  return (
    <div className="dashboard-container space-y-8 pb-12 font-bornomala selection:bg-primary selection:text-white">
      {/* Header */}
      <div className="bg-primary rounded-2xl p-6 sm:p-8 text-white shadow-md border border-border-soft/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-white/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-tint/20 text-border-soft text-xs font-semibold backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>নিরাপত্তা ও সেটিংস</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              প্রোফাইল সেটিংস
            </h1>
            <p className="text-border-soft text-xs sm:text-sm">
              আপনার ব্যক্তিগত তথ্য, ছবি এবং নিরাপত্তা সেটিংস পরিচালনা করুন
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/10 text-xs">
            <ShieldCheck className="w-4 h-4 text-border-soft" />
            <span className="font-semibold capitalize">
              রোল: {user?.role || "ব্যবহারকারী"}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Avatar Card & Basic Info */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-border-soft/40 shadow-xs text-center">
            <div className="relative inline-block mx-auto mb-4">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full ring-4 ring-border-soft/40 overflow-hidden bg-surface-tint flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image || DEFAULT_AVATAR}
                  alt={name || "Profile"}
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith(DEFAULT_AVATAR)) {
                      e.currentTarget.src = DEFAULT_AVATAR;
                    }
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
              <label
                htmlFor="avatar-upload"
                className="absolute bottom-1 right-1 p-2.5 rounded-full bg-accent hover:bg-accent-hover text-white shadow-lg cursor-pointer transition-all transform hover:scale-105"
                title="ছবি পরিবর্তন করুন"
              >
                {uploadingImage ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
              </label>
              <input
                ref={fileInputRef}
                id="avatar-upload"
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploadingImage}
                onChange={handleImageUpload}
              />
            </div>

            {image && (
              <div className="mb-3">
                <button
                  type="button"
                  onClick={() => {
                    setImage("");
                    setProfileMsg({
                      type: "success",
                      text: "ছবি সরানো হয়েছে। স্থায়ী করতে 'প্রোফাইল সংরক্ষণ করুন' বাটনে চাপুন।",
                    });
                  }}
                  disabled={uploadingImage || savingProfile}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-subtle hover:bg-surface-tint text-danger border border-border-soft/60 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ছবি মুছুন</span>
                </button>
              </div>
            )}

            <h2 className="text-lg font-bold text-slate-800">
              {name || "নাম প্রদান করুন"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {user?.email}
            </p>
            <div className="inline-block mt-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-surface-tint text-primary border border-border-soft uppercase tracking-wider">
              {user?.role || "User"}
            </div>

            <p className="text-[11px] text-slate-400 mt-4">
              সর্বোচ্চ ৩MB পর্যন্ত ছবি অনুমোদিত।
            </p>
          </div>
        </div>

        {/* Right Column: Edit Forms */}
        <div className="lg:col-span-2 space-y-8">
          {/* 1. Name and Avatar Form */}
          <div className="bg-white rounded-2xl p-6 border border-border-soft/40 shadow-xs">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <User className="w-5 h-5 text-accent" />
              <h2 className="text-base font-bold text-slate-800">
                সাধারণ তথ্য
              </h2>
            </div>

            {profileMsg.text && (
              <div
                className={`mt-4 p-3 rounded-xl flex items-center gap-2 text-xs font-semibold ${
                  profileMsg.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-rose-50 text-rose-800 border border-rose-200"
                }`}
              >
                {profileMsg.type === "success" ? (
                  <CheckCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{profileMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  পূর্ণ নাম <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="আপনার পূর্ণ নাম লিখুন"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border-soft/60 bg-white text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-accent focus:border-accent transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  প্রোফাইল ছবির লিংক (URL - ঐচ্ছিক)
                </label>
                <input
                  type="url"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="https://example.com/photo.jpg"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border-soft/60 bg-white text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-accent focus:border-accent transition-all"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingProfile || uploadingImage}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm disabled:opacity-50 transition-all cursor-pointer"
                >
                  {savingProfile ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>সংরক্ষণ হচ্ছে...</span>
                    </>
                  ) : (
                    <span>প্রোফাইল সংরক্ষণ করুন</span>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* 2. Email Address & Verification */}
          <div className="bg-white rounded-2xl p-6 border border-border-soft/40 shadow-xs">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <Mail className="w-5 h-5 text-accent" />
              <h2 className="text-base font-bold text-slate-800">
                ইমেইল ঠিকানা পরিবর্তন
              </h2>
            </div>

            <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-slate-500 block">
                  বর্তমান ইমেইল
                </span>
                <span className="text-sm font-bold text-slate-800">
                  {user?.email}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-surface-tint text-primary border border-border-soft">
                <CheckCircle className="w-3.5 h-3.5 text-accent" />
                <span>ভেরিফাইড</span>
              </span>
            </div>

            {emailMsg.text && (
              <div
                className={`mt-4 p-3 rounded-xl flex items-center gap-2 text-xs font-semibold ${
                  emailMsg.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-rose-50 text-rose-800 border border-rose-200"
                }`}
              >
                {emailMsg.type === "success" ? (
                  <CheckCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{emailMsg.text}</span>
              </div>
            )}

            <form
              onSubmit={handleRequestEmailUpdate}
              className="mt-5 space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  নতুন ইমেইল ঠিকানা <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="newemail@example.com"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border-soft/60 bg-white text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-accent focus:border-accent transition-all"
                />
                <p className="text-[11px] text-slate-500 mt-1.5">
                  নিরাপত্তার স্বার্থে নতুন ইমেইলে একটি নিশ্চিতকরণ লিংক পাঠানো
                  হবে। লিংকটিতে ক্লিক করলেই কেবল নতুন ইমেইল কার্যকর হবে।
                </p>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={sendingEmailOtp}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-sm disabled:opacity-50 transition-all cursor-pointer"
                >
                  {sendingEmailOtp ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>লিংক পাঠানো হচ্ছে...</span>
                    </>
                  ) : (
                    <span>ভেরিফিকেশন লিংক পাঠান</span>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* 3. Password Change Form */}
          <div className="bg-white rounded-2xl p-6 border border-border-soft/40 shadow-xs">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <Lock className="w-5 h-5 text-accent" />
              <h2 className="text-base font-bold text-slate-800">
                পাসওয়ার্ড পরিবর্তন
              </h2>
            </div>

            {passwordMsg.text && (
              <div
                className={`mt-4 p-3 rounded-xl flex items-center gap-2 text-xs font-semibold ${
                  passwordMsg.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-rose-50 text-rose-800 border border-rose-200"
                }`}
              >
                {passwordMsg.type === "success" ? (
                  <CheckCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{passwordMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  বর্তমান পাসওয়ার্ড <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="বর্তমান পাসওয়ার্ড দিন"
                    required
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-border-soft/60 bg-white text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-accent focus:border-accent transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    নতুন পাসওয়ার্ড <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="কমপক্ষে ৬ অক্ষর"
                      required
                      minLength={6}
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-border-soft/60 bg-white text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-accent focus:border-accent transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showNewPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    নতুন পাসওয়ার্ড নিশ্চিত করুন{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="পুনরায় টাইপ করুন"
                      required
                      minLength={6}
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-border-soft/60 bg-white text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-accent focus:border-accent transition-all"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={changingPassword}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm disabled:opacity-50 transition-all cursor-pointer"
                >
                  {changingPassword ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>আপডেট হচ্ছে...</span>
                    </>
                  ) : (
                    <span>পাসওয়ার্ড আপডেট করুন</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
