"use client";

import { useState } from "react";
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  HandHeart,
  Landmark,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  Smartphone,
  Video,
} from "lucide-react";
import siteConfig from "@/config/siteConfig";

export default function ContactComponent() {
  const { donation, contact } = siteConfig.prospectus.donationAndContact;
  const [copiedKey, setCopiedKey] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    subject: "",
    message: "",
  });

  const handleCopy = async (key, value) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const el = document.createElement("textarea");
        el.value = value;
        el.style.position = "fixed";
        el.style.opacity = "0";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 2200);
    } catch (err) {
      console.error("Failed to copy value:", err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setFormData({ name: "", mobile: "", subject: "", message: "" });
    setTimeout(() => setSubmitted(false), 4500);
  };

  return (
    <div className="site-container py-10 sm:py-14 space-y-12">
      {/* Page Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="badge-accent">
          <Phone className="w-3.5 h-3.5" />
          <span>{contact.titleEn}</span>
        </span>
        <h1 className="heading-primary dark:text-accent-soft">
          যোগাযোগ ও যাকাত তহবিল
        </h1>
        <p className="text-sm text-text-muted leading-relaxed">
          ভর্তি, আবাসন, শিক্ষা কার্যক্রম বা যাকাত/সাদাকাহ তহবিল সংক্রান্ত যেকোনো তথ্যের জন্য সরাসরি আমাদের সাথে যোগাযোগ করুন।
        </p>
        <div className="w-24 h-1 bg-accent mx-auto mt-3 rounded-full relative">
          <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-primary rotate-45 border border-border-soft" />
        </div>
      </div>

      {/* Section 1: Official Contact Info & Feedback Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Official Contact Information */}
        <div className="lg:col-span-5 bg-surface-card border border-border-soft p-6 sm:p-8 rounded-3xl shadow-sm space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-border-soft/60">
            <span className="w-11 h-11 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-primary dark:text-accent-soft">
                {contact.titleBn}
              </h2>
              <p className="text-xs font-semibold text-text-muted">
                {siteConfig.name.headerBn}
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            {/* Address */}
            <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-surface-subtle border border-border-soft/70">
              <MapPin className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <div>
                <span className="text-xs font-bold text-text-muted block">
                  ঠিকানা (Address)
                </span>
                <p className="text-sm sm:text-base font-bold text-text-body mt-0.5">
                  {contact.addressBn}
                </p>
              </div>
            </div>

            {/* Mobile Numbers */}
            <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-surface-subtle border border-border-soft/70">
              <Phone className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="text-xs font-bold text-text-muted block">
                  মোবাইল (Mobile)
                </span>
                <div className="flex flex-col gap-1">
                  {contact.phonesEn.map((phoneEn, idx) => (
                    <a
                      key={phoneEn}
                      href={`tel:${phoneEn.replace(/[^0-9+]/g, "")}`}
                      className="text-sm font-bold text-primary dark:text-accent-soft hover:underline inline-flex items-center gap-2"
                    >
                      <span className="font-mono">{phoneEn}</span>
                      <span className="text-xs text-text-muted">
                        ({contact.phonesBn[idx]})
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Website & Email */}
            <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-surface-subtle border border-border-soft/70">
              <Globe className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <div className="space-y-1.5 min-w-0">
                <span className="text-xs font-bold text-text-muted block">
                  ওয়েবসাইট ও ই-মেইল (Website &amp; Email)
                </span>
                <a
                  href={contact.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-bold text-primary dark:text-accent-soft hover:underline flex items-center gap-1.5 break-all"
                >
                  <span>{contact.websiteLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
                <a
                  href={`mailto:${contact.email}`}
                  className="text-sm font-semibold text-text-body hover:text-primary dark:hover:text-accent-soft flex items-center gap-1.5 break-all"
                >
                  <Mail className="w-3.5 h-3.5 text-accent shrink-0" />
                  <span>{contact.email}</span>
                </a>
              </div>
            </div>

            {/* Office Hours */}
            <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-surface-subtle border border-border-soft/70">
              <Clock className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <div>
                <span className="text-xs font-bold text-text-muted block">
                  অফিস সময়সূচি
                </span>
                <p className="text-xs sm:text-sm font-semibold text-text-body mt-0.5">
                  {siteConfig.officeHours.bn}
                </p>
              </div>
            </div>
          </div>

          {/* Social Links */}
          <div className="pt-3 border-t border-border-soft/60">
            <span className="text-xs font-bold text-text-muted block mb-2.5">
              ফেসবুক ও ইউটিউব (Facebook &amp; YouTube)
            </span>
            <div className="grid grid-cols-2 gap-3">
              <a
                href={contact.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-surface-tint hover:bg-primary text-primary hover:text-white dark:text-accent-soft border border-border-soft font-bold text-xs sm:text-sm transition-colors"
              >
                <Globe className="w-4 h-4 shrink-0" />
                <span>Facebook: {contact.facebookLabel}</span>
              </a>
              <a
                href={contact.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-surface-tint hover:bg-primary text-primary hover:text-white dark:text-accent-soft border border-border-soft font-bold text-xs sm:text-sm transition-colors"
              >
                <Video className="w-4 h-4 shrink-0" />
                <span>YouTube: {contact.youtubeLabel}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Right: Complaints & Suggestions Form (#feedback) */}
        <div
          id="feedback"
          className="lg:col-span-7 bg-surface-card border border-border-soft p-6 sm:p-8 rounded-3xl shadow-sm scroll-mt-24"
        >
          <div className="flex items-center gap-3 pb-4 mb-5 border-b border-border-soft/60">
            <span className="w-11 h-11 rounded-xl bg-surface-tint border border-border-soft flex items-center justify-center text-primary dark:text-accent-soft shrink-0">
              <MessageSquare className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-primary dark:text-accent-soft">
                অভিযোগ ও পরামর্শ বক্স
              </h2>
              <p className="text-xs text-text-muted mt-0.5">
                প্রতিষ্ঠানের মানোন্নয়নে আপনার যেকোনো গঠনমূলক পরামর্শ বা জিজ্ঞাসা আমাদের অবগত করুন।
              </p>
            </div>
          </div>

          {submitted && (
            <div className="mb-5 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-sm font-bold flex items-center gap-2.5">
              <Check className="w-4 h-4 shrink-0" />
              <span>
                আপনার মূল্যবান বার্তাটি সফলভাবে গৃহীত হয়েছে। জাজাকাল্লাহু খাইরান!
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-primary dark:text-accent-soft mb-1.5">
                  আপনার নাম
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="উদা: আবদুল্লাহ"
                  value={formData.name}
                  onChange={handleChange}
                  className="input-institutional"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-primary dark:text-accent-soft mb-1.5">
                  মোবাইল নাম্বার
                </label>
                <input
                  type="text"
                  name="mobile"
                  required
                  placeholder="উদা: ০১৭XXXXXXXX"
                  value={formData.mobile}
                  onChange={handleChange}
                  className="input-institutional"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-primary dark:text-accent-soft mb-1.5">
                বিষয়
              </label>
              <input
                type="text"
                name="subject"
                required
                placeholder="উদা: ভর্তি বা শিক্ষা ব্যবস্থা সংক্রান্ত জিজ্ঞাসা"
                value={formData.subject}
                onChange={handleChange}
                className="input-institutional"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-primary dark:text-accent-soft mb-1.5">
                বিস্তারিত বিবরণ
              </label>
              <textarea
                name="message"
                required
                rows="4"
                placeholder="আপনার বার্তাটি এখানে লিখুন..."
                value={formData.message}
                onChange={handleChange}
                className="input-institutional resize-none"
              />
            </div>

            <button type="submit" className="btn-primary w-full py-3.5">
              <Send className="w-4 h-4" />
              <span>বার্তা পাঠান</span>
            </button>
          </form>
        </div>
      </div>

      {/* Section 2: Zakat & Sadaqah Donation Fund (#donation) */}
      <section
        id="donation"
        className="scroll-mt-24 rounded-3xl bg-brand-gradient-dark text-white p-6 sm:p-10 shadow-xl border border-gold-accent/40 relative overflow-hidden"
      >
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-gold-accent/15 blur-3xl" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-2xl bg-gold-accent/20 border border-gold-accent/50 flex items-center justify-center text-amber-200 shrink-0">
                <HandHeart className="w-6 h-6" />
              </span>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  {donation.titleBn}
                </h2>
                <p className="text-xs font-semibold text-accent-soft uppercase tracking-wider">
                  {donation.titleEn}
                </p>
              </div>
            </div>

            <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
              {donation.appealBn}
            </p>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {/* Bank Transfer Box */}
            <div className="rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-200">
                <Landmark className="w-4 h-4 text-gold-accent" />
                <span>ব্যাংক অ্যাকাউন্ট তথ্য (Bank Transfer)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-xs text-slate-300 block">
                    Account Name
                  </span>
                  <span className="font-bold text-white">
                    {donation.accountName}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-300 block">Bank</span>
                  <span className="font-bold text-white">
                    {donation.bankFull}
                  </span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-slate-300 block">
                    Account No
                  </span>
                  <span className="font-mono text-base sm:text-lg font-extrabold tracking-wider text-amber-200">
                    {donation.accountNumber}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy("bank", donation.accountNumber)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 border border-white/20 text-white transition-colors cursor-pointer"
                >
                  {copiedKey === "bank" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                      <span>কপি হয়েছে</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>নম্বর কপি করুন</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* bKash / Nagad Box */}
            <div className="rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-accent/25 border border-accent-soft/40 flex items-center justify-center text-accent-soft shrink-0">
                  <Smartphone className="w-5 h-5" />
                </span>
                <div>
                  <span className="text-xs font-bold text-amber-200 block">
                    {donation.mobileBankingLabel}
                  </span>
                  <span className="font-mono text-base sm:text-lg font-extrabold text-white">
                    {donation.mobileBankingNumber}
                  </span>
                  <span className="text-xs text-slate-300 ml-2">
                    ({donation.mobileBankingNumberBn})
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy("mobile", donation.mobileBankingNumber)
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 border border-white/20 text-white transition-colors cursor-pointer"
              >
                {copiedKey === "mobile" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                    <span>কপি হয়েছে</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>কপি করুন</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
