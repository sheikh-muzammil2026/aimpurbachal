import siteConfig from "@/config/siteConfig";

export default function Loading() {
  return (
    <div className="min-h-screen bg-surface-tint/60 dark:bg-surface-dark flex flex-col justify-center items-center px-6 transition-colors duration-300">
      <div className="relative flex flex-col items-center">
        <div className="w-16 h-16 rounded-full border-4 border-t-accent border-r-transparent border-b-primary border-l-transparent animate-spin" />
        <div className="absolute top-3 bg-surface-card text-primary font-black text-xs w-10 h-10 rounded-full flex items-center justify-center shadow-md animate-pulse border border-border-soft">
          {siteConfig.name.initials}
        </div>
        <p className="mt-5 text-sm font-bold text-primary tracking-wide animate-pulse">
          অনুগ্রহ করে অপেক্ষা করুন...
        </p>
        <span className="text-[10px] text-text-muted mt-1 uppercase tracking-widest">
          Loading Page
        </span>
      </div>
    </div>
  );
}
