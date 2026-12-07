/**
 * ==============================================================================
 * CENTRALIZED INSTITUTIONAL CONFIGURATION & WHITE-LABEL BRANDING
 * ==============================================================================
 * Developed by: MTM Tech BD (https://mtmtechbd.com)
 *
 * SINGLE SOURCE OF TRUTH — HOW TO REBRAND FOR A NEW MADRASAH IN 2 MINUTES:
 * 1. Update ONLY this file (`src/config/siteConfig.js`) with the new institution's
 *    identity, contacts, address, SEO, logo/signatures, campus GPS, and copy.
 * 2. Update ONLY `src/app/globals.css` with the new institution's palette tokens
 *    and `.woff2` font declarations.
 *
 * Zero page or component files need to be modified when cloning for a new client.
 * ==============================================================================
 */

function parseFiniteNumber(value, fallback) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return fallback;
  }
  const parsed = parseFloat(String(value).trim());
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const siteConfig = {
  // ---------------------------------------------------------------------------
  // 1. INSTITUTION IDENTITY (Multilingual: Bengali, English, Arabic)
  // ---------------------------------------------------------------------------
  name: {
    bn: "আস সালাম আইডিয়াল মাদরাসা (এইম) পূর্বাচল",
    en: "As-Salam Ideal Madrasah (AIM) Purbachal",
    ar: "مدرسة السلام المثالية (إيم) بورباتشال",
    short: "AIM Purbachal",
    shortBn: "এইম পূর্বাচল",
    initials: "AIM",
    fullBn: "আস সালাম আইডিয়াল মাদরাসা (এইম) পূর্বাচল, নারায়ণগঞ্জ",
    fullEn: "As-Salam Ideal Madrasah (AIM) Purbachal, Narayanganj",
    fullAr: "مدرسة السلام المثالية (إيم) بورباتشال، نارايانغانج",
    headerBn: "আস সালাম আইডিয়াল মাদরাসা (এইম) পূর্বাচল",
    headerEn: "As-Salam Ideal Madrasah (AIM) Purbachal",
    upperEn: "AS-SALAM IDEAL MADRASAH (AIM) PURBACHAL",
  },

  slogan: {
    bn: "দ্বীনি ও আধুনিক শিক্ষার এক অপূর্ব সমন্বয়",
    en: "In Search of Desired Knowledge",
    ar: "الجمع بين الأصالة الشرعية والتميز الأكاديمي",
    taglineBn: "জ্ঞানের আলোয় আলোকিত হোক আগামী প্রজন্ম",
    taglineEn: "Aim for Ultimate Success",
    taglineAr: "نبني أجيالاً متفوقة بالعلم والإيمان والأخلاق",
  },

  description: {
    bn: "এইম পূর্বাচল বিদেশী বিশ্ববিদ্যালয় থেকে ডিগ্রি প্রাপ্ত অভিজ্ঞ শিক্ষকমণ্ডলী দ্বারা পরিচালিত একটি আধুনিক ও যুগোপযোগী দ্বীনি শিক্ষাপ্রতিষ্ঠান।",
    en: "As-Salam Ideal Madrasah (AIM) Purbachal - Combining Islamic and modern education to build ideal citizens for the world and the Hereafter.",
    ar: "مؤسسة تعليمية حديثة تجمع بين العلوم الإسلامية والعصرية لبناء جيل صالح للدنيا والآخرة.",
    shortBn:
      "আধুনিক ও সুশৃঙ্খল আবাসন ব্যবস্থাসহ একাডেমিক শিক্ষা ও হিফজ শিক্ষার এক অনন্য প্রতিষ্ঠান, পূর্বাচল।",
    shortEn:
      "A distinguished institution combining authentic Hifz and modern academic education with disciplined residential facilities in Purbachal.",
  },

  establishedYear: {
    bn: "২০২৪",
    en: "2024",
    displayBn: "২০২৪ খ্রিষ্টাব্দ",
    displayEn: "Est. 2024",
  },

  eiin: "138569",
  registrationNo: {
    bn: "রেজি নং: ৪৫৮৭৯৬৩২",
    en: "Reg No: 45879632",
  },

  academicSession: {
    currentBn: "২০২৬",
    currentEn: "2026",
    upcomingBn: "২০২৭",
    upcomingEn: "2027",
  },

  // ---------------------------------------------------------------------------
  // 2. SEO & METADATA CONFIGURATION
  // ---------------------------------------------------------------------------
  seo: {
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://www.aimpurbachal.com",
    defaultTitle:
      "As-Salam Ideal Madrasah (AIM) Purbachal | আস সালাম আইডিয়াল মাদরাসা (এইম) পূর্বাচল",
    titleTemplate: "%s | As-Salam Ideal Madrasah (AIM) Purbachal",
    ogImage: "/og-image.jpg",
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageAlt: "As-Salam Ideal Madrasah (AIM) Purbachal Banner",
    locale: "bn_BD",
    keywords: [
      "aimpurbachal",
      "As-Salam Ideal Madrasah (AIM) Purbachal",
      "আস সালাম আইডিয়াল মাদরাসা (এইম) পূর্বাচল",
      "পূর্বাচল মাদ্রাসা",
      "Hifz Madrasah Purbachal",
      "Purbachal Islamic School",
      "রূপগঞ্জ হিফজ মাদ্রাসা",
      "best madrasah in purbachal",
      "ইসলামিক শিক্ষা পূর্বাচল",
    ],
  },

  // ---------------------------------------------------------------------------
  // 3. BRANDING, MEDIA & FONT ASSETS
  // ---------------------------------------------------------------------------
  assets: {
    logo: "/aimlogo1.png",
    favicon: "/favicon.ico",
    favicon16: "/favicon-16x16.png",
    favicon32: "/favicon-32x32.png",
    appleTouchIcon: "/apple-touch-icon.png",
    manifest: "/site.webmanifest",
    banner: "/banner.png",
    bannerRoutine: "/banner_routine.png",
    bannerWithLogo: "/bannerWithLogo.jpeg",
    principalSignature: "/principle's_signature.png",
    controllerSignature: "/principle's_signature.png",
    controllerSignatureAlt: "/principle's_signature.png",
    sealImage: "/aimlogo1.png",
    defaultAvatar: "/default-avatar.png",
    loginBackground: "/loginBackground.png",
    registerBackground: "/bg-register.png",
    fonts: {
      bornomalaRegular: "/fonts/Bornomala-Regular.woff2",
      bornomalaBold: "/fonts/Bornomala-Bold.woff2",
      ubuntuSans: "/fonts/UbuntuSans.woff2",
    },
  },

  heroSlides: [
    {
      image: "/slider/slide1.jpg",
      titleBn: "দ্বীনি শিক্ষার এক অনন্য নির্ভরযোগ্য প্রতিষ্ঠান",
      titleEn: "A Trusted Sanctuary for Authentic Islamic Education",
      titleAr: "صرح تعليمي رائد وموثوق للتعليم الشرعي والأكاديمي",
      subtitleBn: "জ্ঞানের আলোয় আলোকিত হোক আগামী প্রজন্ম",
      subtitleEn:
        "Illuminating the Future Generation with Knowledge and Ethics",
      subtitleAr: "نبني أجيالاً متفوقة بالعلم والإيمان والأخلاق",
    },
    {
      image: "/slider/slide2.jpg",
      titleBn: "আধুনিক ও সুশৃঙ্খল আবাসন ব্যবস্থা",
      titleEn: "Modern & Disciplined Residential Hostel Facilities",
      titleAr: "سكن داخلي متميز وبيئة تربوية راقية",
      subtitleBn: "ছাত্রদের মননশীল ও নৈতিক বিকাশে আমরা অঙ্গীকারাবদ্ধ",
      subtitleEn: "Committed to Spiritual Character and Academic Excellence",
      subtitleAr: "ملتزمون بغرس السلوك القويم والتميز المستمر",
    },
    {
      image: "/slider/slide3.jpg",
      titleBn: "হিফজ ও একাডেমিক শিক্ষার চমৎকার সমন্বয়",
      titleEn: "Seamless Integration of Hifzul Quran & Modern Academics",
      titleAr: "تكامل فريد بين تحفيظ القرآن الكريم والتعليم الحديث",
      subtitleBn:
        "বিদেশী বিশ্ববিদ্যালয় থেকে ডিগ্রি প্রাপ্ত অভিজ্ঞ শিক্ষকমণ্ডলী দ্বারা পরিচালিত",
      subtitleEn: "Guided by Master Huffaz and Experienced Academic Faculty",
      subtitleAr: "تحت إشراف نخبة من الحفاظ والقراء والأساتذة المتخصصين",
    },
  ],

  // ---------------------------------------------------------------------------
  // 4. CONTACT & LOCATION INFO
  // ---------------------------------------------------------------------------
  contacts: {
    phone: ["01992-757431", "01727-106009"],
    phoneBn: ["০১৯৯২-৭৫৭৪৩১", "০১৭২৭-১০৬০০৯"],
    primaryPhone: "01992-757431",
    primaryPhoneIntl: "+880 1992-757431",
    primaryPhoneBn: "০১৯৯২-৭৫৭৪৩১",
    officePhone: "01727-106009",
    officePhoneBn: "০১৭২৭-১০৬০০৯",
    whatsapp: "01727-106009",
    whatsappRaw: "8801727106009",
    whatsappBn: "০১৭২৭-১০৬০০৯",
    email: "aimpurbachal@gmail.com",
    website: "https://www.aimpurbachal.com",
    domain: "aimpurbachal.com",
  },

  address: {
    bn: "কাজিরবাগ (পূর্বাচল সংলগ্ন), রূপগঞ্জ, নারায়ণগঞ্জ, ঢাকা, বাংলাদেশ।",
    en: "Kazirbag (Adjacent to Purbachal), Rupganj, Narayanganj, Dhaka, Bangladesh.",
    ar: "كازيرباغ (المجاور لبورباتشال)، روبغانج، نارايانغانج، دكا، بنغلاديش.",
    shortBn: "পূর্বাচল, নারায়ণগঞ্জ, বাংলাদেশ",
    shortEn: "Purbachal, Narayanganj, Bangladesh",
    shortAr: "بورباتشال، نارايانغانج، بنغلاديش",
    campusAddressBn: "কাজিরবাগ (পূর্বাচল সংলগ্ন), রূপগঞ্জ, নারায়ণগঞ্জ",
    district: "নারায়ণগঞ্জ",
    districtEn: "Narayanganj",
    division: "ঢাকা",
    divisionEn: "Dhaka",
    country: "বাংলাদেশ",
    countryEn: "Bangladesh",
  },

  campus: {
    latitude: parseFloat(process.env.NEXT_PUBLIC_MADRASA_LAT || "23.860061"),
    longitude: parseFloat(process.env.NEXT_PUBLIC_MADRASA_LNG || "90.546755"),
    radiusMeters: parseFloat(process.env.NEXT_PUBLIC_MADRASA_RADIUS || "15"),
    maxAllowedAccuracyMeters: 500,
    accuracyToleranceMeters: 50,
    nameBn: "আস সালাম আইডিয়াল মাদরাসা (এইম) পূর্বাচল ক্যাম্পাস",
    nameEn: "As-Salam Ideal Madrasah (AIM) Purbachal Campus",
    timezone: "Asia/Dhaka",
  },

  officeHours: {
    bn: "শনিবার - বৃহস্পতিবার: সকাল ৮:০০ - রাত ৮:০০ (শুক্রবার বন্ধ)",
    en: "Saturday - Thursday: 8:00 AM - 8:00 PM (Friday Closed)",
    ar: "السبت - الخميس: ٨:٠٠ ص - ٨:٠٠ م (الجمعة عطلة)",
  },

  googleMapEmbedUrl:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3649.5!2d90.546755!3d23.860061!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMjPCsDUxJzM2LjIiTiA5MMKwMzInNDguMyJF!5e0!3m2!1sen!2sbd!4v1620000000000!5m2!1sen!2sbd",

  // ---------------------------------------------------------------------------
  // 5. SOCIAL MEDIA & DEVELOPER CREDIT
  // ---------------------------------------------------------------------------
  socials: {
    facebook: "https://www.facebook.com/aimpurbachal",
    facebookHandle: "aimpurbachal",
    youtube: "https://www.youtube.com/@aimpurbachal",
    youtubeHandle: "@aimpurbachal",
    whatsapp: "https://wa.me/8801727106009",
  },

  developer: {
    name: "MTM Tech BD",
    shortName: "MTM Tech",
    url: "https://mtmtechbd.com",
    creditText: {
      bn: "কারিগরি সহযোগিতায়",
      en: "Developed by",
      ar: "تطوير بواسطة",
    },
  },

  // ---------------------------------------------------------------------------
  // 6. ADMISSION CONFIGURATION & NOTICES
  // ---------------------------------------------------------------------------
  admissionConfig: {
    isOpen: true,
    academicYearBn: "২০২৭",
    academicYearEn: "2027",
    formRoute: "/admission/form",
    badgeText: {
      bn: "নতুন শিক্ষাবর্ষে ভর্তি চলছে",
      en: "Admissions Open for New Session",
      ar: "باب القبول والتسجيل مفتوح",
    },
    urgentNoticeBn:
      "📢 আস সালাম আইডিয়াল মাদরাসা (এইম) পূর্বাচল-এ নতুন শিক্ষাবর্ষে নূরানী, নাজেরা, হিফজ ও একাডেমিক বিভাগে ভর্তি চলছে! আসন সংখ্যা সীমিত।",
    urgentNoticeEn:
      "📢 Admissions are now open for Noorani, Nazera, Hifz, and Academic sections at As-Salam Ideal Madrasah (AIM) Purbachal! Limited seats available.",
    urgentNoticeAr:
      "📢 القبول مفتوح لقسمي تحفيظ القرآن الكريم والأكاديمي للعام الدراسي الجديد في مدرسة السلام المثالية (إيم) بورباتشال! المقاعد محدودة.",
  },

  // ---------------------------------------------------------------------------
  // 7. ACADEMICS, PRINT, ID CARD & ASSISTANT DEFAULTS
  // ---------------------------------------------------------------------------
  academics: {
    strictClassOrder: [
      "প্লে",
      "নার্সারি",
      "প্রথম",
      "দ্বিতীয়",
      "তৃতীয়",
      "চতুর্থ",
      "পঞ্চম",
      "ষষ্ঠ",
      "সপ্তম",
      "অষ্টম",
      "নবম",
      "দশম",
      "কায়দা/আমপারা",
      "নাজেরা",
      "সবক",
      "শুনানি",
      "হিফজ",
    ],
    defaultExamLabelBn: "২য় সাময়িক পরীক্ষা",
  },

  roles: {
    principal: "প্রিন্সিপাল",
    principalEn: "Principal",
    controller: "পরীক্ষা নিয়ন্ত্রক",
    controllerEn: "Controller of Examinations",
    preparer: "প্রস্তুতকারী / অফিস সহকারী",
    guardian: "অভিভাবকের স্বাক্ষর",
    accountant: "হিসাবরক্ষক",
  },

  idCard: {
    orgCode: "AIM",
    lostReturnNoteEn:
      "If found, please return this card to the Madrasah Office or contact the official number listed below.",
    lostReturnNoteBn:
      "কার্ডটি হারানো অবস্থায় পাওয়া গেলে অনুগ্রহ করে মাদরাসা অফিসে জমা দিন অথবা নিচের নম্বরে যোগাযোগ করুন।",
    whatsappDefaultMessage:
      "আসসালামু আলাইকুম, আমি প্রতিষ্ঠান সম্পর্কে জানতে চাই।",
  },

  assistant: {
    chatbotWelcomeBn:
      "আস-সালামু আলাইকুম! আমি আস সালাম আইডিয়াল মাদরাসা (এইম) পূর্বাচল-এর এআই সহকারী। ভর্তি, শিক্ষা কার্যক্রম, আবাসন বা নোটিশ সম্পর্কে যেকোনো প্রশ্ন করুন।",
    fatwaHeaderBadgeBn: "শরয়ী ফতোয়া অনুসন্ধান ও রেফারেন্স সেবা",
  },

  // ---------------------------------------------------------------------------
  // 8. PDF THEME BRIDGE (For @react-pdf/renderer documents which cannot read CSS vars)
  // Keep in sync with `src/app/globals.css` `:root` palette when rebranding.
  // ---------------------------------------------------------------------------
  pdfTheme: {
    primary: "#00695C",
    primaryDark: "#022C22",
    accent: "#10B981",
    accentHover: "#059669",
    borderSoft: "#6EE7B7",
    surfaceTint: "#ECFDF5",
    surfaceSubtle: "#F8FAFC",
    textBody: "#1E293B",
    textMuted: "#475569",
    white: "#FFFFFF",
    black: "#000000",
    goldAccent: "#D4AF37",
    danger: "#DC2626",
    success: "#047857",
    fonts: {
      bnRegular: "/fonts/Bornomala-Regular.woff2",
      bnBold: "/fonts/Bornomala-Bold.woff2",
      enRegular: "/fonts/UbuntuSans.woff2",
    },
  },
};

/**
 * Localized helper function to retrieve translated field cleanly
 * @param {Object|string} fieldObject - e.g. siteConfig.name
 * @param {string} lang - 'bn' | 'en' | 'ar'
 * @param {string} fallback - 'bn'
 * @returns {string}
 */
export function getSiteText(fieldObject, lang = "bn", fallback = "bn") {
  if (!fieldObject) return "";
  if (typeof fieldObject === "string") return fieldObject;
  return fieldObject[lang] || fieldObject[fallback] || fieldObject.bn || "";
}

/**
 * Builds Next.js App Router metadata dynamically from siteConfig.
 * @param {Object} [overrides]
 */
export function getSiteMetadata(overrides = {}) {
  const baseUrl = siteConfig.seo.siteUrl;
  const title = overrides.title || {
    default: siteConfig.seo.defaultTitle,
    template: siteConfig.seo.titleTemplate,
  };
  const description = overrides.description || siteConfig.description.shortBn;

  return {
    metadataBase: new URL(baseUrl),
    title,
    description,
    keywords: overrides.keywords || siteConfig.seo.keywords,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      title: typeof title === "string" ? title : siteConfig.seo.defaultTitle,
      description,
      url: baseUrl,
      siteName: siteConfig.name.headerEn,
      images: [
        {
          url: siteConfig.seo.ogImage,
          width: siteConfig.seo.ogImageWidth,
          height: siteConfig.seo.ogImageHeight,
          alt: siteConfig.seo.ogImageAlt,
        },
      ],
      locale: siteConfig.seo.locale,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: siteConfig.name.fullEn,
      description,
      images: [siteConfig.seo.ogImage],
    },
    alternates: {
      canonical: baseUrl,
    },
  };
}

/**
 * Resolves `{{path.to.value}}` placeholders inside locale strings using siteConfig.
 * Example: "{{name.headerBn}} মেনু" -> "আস সালাম আইডিয়াল মাদরাসা (এইম) পূর্বাচল মেনু"
 */
export function interpolateSiteTokens(value) {
  if (typeof value !== "string" || !value.includes("{{")) {
    return value;
  }
  return value.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_, tokenPath) => {
    const parts = tokenPath.split(".");
    let cur = siteConfig;
    for (const part of parts) {
      if (cur && typeof cur === "object" && part in cur) {
        cur = cur[part];
      } else {
        return "";
      }
    }
    return cur == null ? "" : String(cur);
  });
}

export default siteConfig;
