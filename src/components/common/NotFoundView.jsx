"use client";

import Link from "next/link";
import { Compass, Home } from "lucide-react";

export default function NotFoundView() {
  return (
    <div className="min-h-screen bg-surface-subtle text-text-body flex flex-col justify-center items-center px-6 transition-colors duration-300 font-bornomala">
      <div className="text-center max-w-md w-full bg-surface-card p-8 rounded-2xl shadow-xl border border-border-soft border-t-4 border-t-primary space-y-4">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-surface-tint border border-border-soft flex items-center justify-center text-primary">
          <Compass className="w-8 h-8 text-accent" />
        </div>

        <h1 className="text-5xl font-black text-primary tracking-tight">৪০৪</h1>
        <h2 className="text-xl font-bold text-text-body">
          পৃষ্ঠাটি খুঁজে পাওয়া যায়নি!
        </h2>

        <p className="text-sm text-text-muted leading-relaxed pb-2">
          দুঃখিত, আপনি যে লিংকটি খুঁজছেন তা এই মুহূর্তে উপলব্ধ নেই অথবা স্থানান্তরিত হয়েছে। দয়া করে সঠিক ইউআরএল চেক করুন।
        </p>

        <Link href="/" className="btn-navy text-sm">
          <Home className="w-4 h-4" />
          <span>প্রধান পাতায় ফিরে যান</span>
        </Link>
      </div>
    </div>
  );
}
