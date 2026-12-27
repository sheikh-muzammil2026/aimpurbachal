import React from "react";
import Image from "next/image";
import siteConfig from "@/config/siteConfig";

export default function PrintInstitutionalHeader({
  logoSrc = siteConfig.assets.logo,
  bannerSrc = siteConfig.assets.banner,
  logoWrapperClassName = "bg-white rounded-xl px-2 py-1 ring-1 ring-border-soft/80 shadow-xs flex-shrink-0 flex items-center justify-center",
  logoWidth = 180,
  logoHeight = 128,
  logoClassName = "h-16 sm:h-20 w-auto object-contain",
  bannerWidth = 1200,
  bannerHeight = 240,
  bannerClassName = "w-full h-auto max-h-24 object-contain mx-auto",
  containerClassName = "flex justify-between items-center relative gap-2 flex-shrink-0 w-full overflow-hidden",
  children,
}) {
  return (
    <div className={containerClassName}>
      {/* মাদ্রাসার লোগো */}
      <div className={logoWrapperClassName}>
        <Image
          src={logoSrc}
          alt="Institution Logo"
          width={logoWidth}
          height={logoHeight}
          quality={100}
          priority
          className={logoClassName}
        />
      </div>

      {/* লোগো ও ছবির মাঝখানে ব্যানার */}
      <div className="flex-1 text-center min-w-0">
        <div className="w-full text-center">
          <Image
            src={bannerSrc}
            alt="Institution Banner"
            width={bannerWidth}
            height={bannerHeight}
            quality={100}
            priority
            className={bannerClassName}
          />
        </div>
        {children}
      </div>
    </div>
  );
}
