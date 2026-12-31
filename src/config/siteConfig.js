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

export const siteConfig = {
  dbName: process.env.MONGODB_DB_NAME || "aimpurbachal",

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
    currentAr: "٢٠٢٦",
    upcomingBn: "২০২৭",
    upcomingEn: "2027",
    upcomingAr: "٢٠٢٧",
  },

  idPrefixes: {
    staff: "ID NO-AIM ST-",
    teacher: "AIM-T-",
    certificateRefExample: "AIM/2026/COM-001",
  },

  // ---------------------------------------------------------------------------
  // 2. SEO, AUTH & STORAGE CONFIGURATION
  // ---------------------------------------------------------------------------
  auth: {
    trustedOrigins: [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "https://aimpurbachal.com",
      "https://www.aimpurbachal.com",
      "https://aimpurbachal.vercel.app",
    ],
  },

  storageKeys: {
    authSyncChannel: "madrasah-auth-sync",
    authSyncTimestampKey: "madrasah-auth-sync-timestamp",
    chunkReloadKey: "madrasah_chunk_reload_ts",
    globalChunkReloadKey: "madrasah_global_chunk_reload_ts",
    lifecycleReloadKey: "madrasah_lifecycle_reload_ts",
    actionSkewReloadKey: "madrasah_action_skew_reload_ts",
  },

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
    bannerJpeg: "/banner.jpeg",
    bannerRoutine: "/banner_routine.png",
    bannerWithLogo: "/bannerWithLogo.jpeg",
    principalSignature: "/principle's_signature.jpg",
    certificateSignature: "/principle's_signature.jpg",
    controllerSignature: "/principle's_signature.jpg",
    controllerSignatureAlt: "/principle's_signature.jpg",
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
      titleBn: "দ্বীনদারী ও আধুনিক যোগ্যতায় অনন্য এক প্রজন্ম",
      titleAr: "جيل متميز يجمع بين الالتزام الديني والكفاءة العصرية",
      titleEn: "Nurturing a Generation of Faith & Modern Excellence",
      subtitleBn: "কুরআন-সুন্নাহর সঠিক পথনির্দেশনা ও সমকালীন শিক্ষার অপূর্ব মেলবন্ধন",
      subtitleAr: "تناغم فريد بين هداية الكتاب والسنة والتعليم الأكاديمي المعاصر",
      subtitleEn:
        "A harmonious blend of authentic Quranic guidance and contemporary academics",
    },
    {
      image: "/slider/slide2.jpg",
      titleBn: "কোমলমতি শিশুদের জন্য নিরাপদ ও সুশৃঙ্খল আবাসন",
      titleAr: "بيئة سكنية آمنة ومنضبطة لتربية الأبناء",
      titleEn: "A Safe, Disciplined & Caring Residential Sanctuary",
      subtitleBn: "নিরিবিলি ক্যাম্পাস, সার্বক্ষণিক নিরাপত্তা ও নিবিড় তত্ত্বাবধানে নৈতিক বিকাশ",
      subtitleAr: "حرم هادئ وأمن مستمر مع رعاية تربوية وأخلاقية شاملة",
      subtitleEn:
        "Peaceful campus life with 24/7 security and dedicated moral mentorship",
    },
    {
      image: "/slider/slide3.jpg",
      titleBn: "বিশুদ্ধ হিফজুল কুরআন ও বিশ্বমানের পাঠদান",
      titleAr: "إتقان تحفيظ القرآن الكريم وجودة التعليم الحديث",
      titleEn: "Mastery in Hifzul Quran & Bilingual Academics",
      subtitleBn: "বিদেশি বিশ্ববিদ্যালয় থেকে ডিগ্রিপ্রাপ্ত অভিজ্ঞ শিক্ষকমণ্ডলীর নিবিড় তত্ত্বাবধান",
      subtitleAr: "إشراف مباشر من نخبة العلماء والحفاظ خريجي الجامعات العالمية",
      subtitleEn:
        "Close mentorship by experienced Huffaz and foreign-educated faculty",
    },
    {
      image: "/slider/slide4.jpg",
      titleBn: "দল নিরপেক্ষ, কুসংস্কার ও রাজনীতিমুক্ত আদর্শ বিদ্যাপীঠ",
      titleAr: "مؤسسة تعليمية نموذجية بعيدة عن التحزب والخرافات",
      titleEn: "An Ideal, Non-Partisan & Character-Driven Institution",
      subtitleBn: "আল্লাহ তাআলার সন্তুষ্টি লাভে সুচরিত্রবান ও আদর্শ মানুষ গড়ার অঙ্গীকার",
      subtitleAr: "نلتزم ببناء شخصية سوية وأخلاق رفيعة ابتغاء مرضاة الله",
      subtitleEn:
        "Committed to building righteous character and future leaders",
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
    portalEmailDomain:
      process.env.NEXT_PUBLIC_PORTAL_EMAIL_DOMAIN || "portal.aimpurbachal.local",
  },

  address: {
    bn: "কাজিরবাগ (পূর্বাচল সংলগ্ন), রূপগঞ্জ, নারায়ণগঞ্জ, ঢাকা, বাংলাদেশ।",
    prospectusBn: "কাজিরবাগ (পূর্বাচল সংলগ্ন), রূপগঞ্জ, নারায়ণগঞ্জ।",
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
    latitude: parseFloat(process.env.NEXT_PUBLIC_MADRASA_LAT || "23.8599413"),
    longitude: parseFloat(process.env.NEXT_PUBLIC_MADRASA_LNG || "90.5468155"),
    radiusMeters: parseFloat(process.env.NEXT_PUBLIC_MADRASA_RADIUS || "200"),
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
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3649.5!2d90.5468155!3d23.8599413!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMjPCsDUxJzM1LjgiTiA5MMKwMzInNDguNSJF!5e0!3m2!1sen!2sbd!4v1620000000000!5m2!1sen!2sbd",

  // ---------------------------------------------------------------------------
  // 5. SOCIAL MEDIA & DEVELOPER CREDIT
  // ---------------------------------------------------------------------------
  socials: {
    facebook: "https://www.facebook.com/aimpurbachal",
    facebookHandle: "aimpurbachal",
    facebookLabel: "aim purbachal",
    youtube: "https://www.youtube.com/@aimpurbachal",
    youtubeHandle: "@aimpurbachal",
    youtubeLabel: "aim purbachal",
    whatsapp: "https://wa.me/8801727106009",
  },

  // ---------------------------------------------------------------------------
  // 5B. OFFICIAL GOVERNING BODY & ZAKAT / SADAQAH DONATION DETAILS
  // ---------------------------------------------------------------------------
  governingBody: [
    {
      id: "president",
      roleBn: "সভাপতি",
      roleEn: "President",
      nameBn: "",
      credentialBn: "",
      tier: "top",
    },
    {
      id: "secretary",
      roleBn: "সেক্রেটারি",
      roleEn: "Secretary",
      nameBn: "",
      credentialBn: "",
      tier: "executive",
    },
    {
      id: "treasurer",
      roleBn: "কোষাধ্যক্ষ",
      roleEn: "Treasurer",
      nameBn: "",
      credentialBn: "",
      tier: "executive",
    },
    {
      id: "principal",
      roleBn: "প্রিন্সিপাল",
      roleEn: "Principal",
      nameBn: "মোহাম্মদ তারেক হাসান মাদানী",
      credentialBn: "",
      tier: "administration",
    },
    {
      id: "vice-principal",
      roleBn: "ভাইস-প্রিন্সিপাল",
      roleEn: "Vice-Principal",
      nameBn: "",
      credentialBn: "",
      tier: "administration",
    },
  ],

  donation: {
    accountName: "As-Salam Ideal Madrasah (AIM) Purbachal",
    accountNumber: "",
    bankName: "",
    branchName: "Purbachal / Rupganj Branch",
    bankFull: "",
    mobileBankingLabel: "bKash / Nagad",
    mobileBankingShortLabel: "bKash / Nagad",
    mobileBankingNumber: "01727-106009",
    mobileBankingNumberBn: "০১৭২৭-১০৬০০৯",
  },

  // ---------------------------------------------------------------------------
  // 5C. INTERNAL FINANCE & BANK FUND ACCOUNTS (Admin Accounting Module)
  // TODO: Update with AIM Purbachal's real bank account numbers & opening balances
  // ---------------------------------------------------------------------------
  finance: {
    openingDate: "2026-10-01",
    openingMonth: "2026-10",
    defaultAccountNumber: "",
    reportYearsBn: ["২০২৫", "২০২৬", "২০২৭", "২০২৮"],
    funds: [
      {
        fundKey: "general_fund",
        accountNumber: "",
        name: "As-Salam Ideal Madrasah (AIM) Purbachal",
        nameBn: "জেনারেল ব্যাংক হিসাব",
        openingBalance: 0,
        isDefault: true,
        headKeywords: ["জেনারেল"],
      },
      {
        fundKey: "future_fund",
        accountNumber: "",
        name: "As-Salam Ideal Madrasah (AIM) Purbachal (Future Fund)",
        nameBn: "ফিউচার ফান্ড ব্যাংক হিসাব",
        openingBalance: 0,
        isDefault: false,
        headKeywords: ["ফিউচার"],
      },
      {
        fundKey: "donation_fund",
        accountNumber: "",
        name: "As-Salam Ideal Madrasah (AIM) Purbachal (Donation Fund)",
        nameBn: "ডোনেশন ফান্ড ব্যাংক হিসাব",
        openingBalance: 0,
        isDefault: false,
        headKeywords: ["ডোনেশন", "সাদাকাহ"],
      },
      {
        fundKey: "zakath_fund",
        accountNumber: "",
        name: "As-Salam Ideal Madrasah (AIM) Purbachal (Zakath Fund)",
        nameBn: "যাকাত ফান্ড ব্যাংক হিসাব",
        openingBalance: 0,
        isDefault: false,
        headKeywords: ["যাকাত"],
      },
      {
        fundKey: "yeatim_fund",
        accountNumber: "",
        name: "As-Salam Ideal Madrasah (AIM) Purbachal (Yeatim Fund)",
        nameBn: "এয়াতিম ফান্ড ব্যাংক হিসাব",
        openingBalance: 0,
        isDefault: false,
        headKeywords: ["এয়াতিম", "ইয়াতিম", "অরফান"],
      },
    ],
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
  // 7B. HOME PAGE CONTENT (Highlights, Department Wings, CTA Banner)
  // ---------------------------------------------------------------------------
  home: {
    departmentsSummaryBn:
      "কুরআনুল কারীমের বিশুদ্ধ তিলাওয়াত, হিফজ এবং আধুনিক সাধারণ শিক্ষার সমন্বয়ে পরিচালিত ৬টি সুসংগঠিত বিভাগ।",
    departmentGroups: {
      hifz: {
        titleBn: "কুরআন ও হিফজ বিভাগসমূহ",
        subtitleEn: "Pre-Hifz, Hifzul Quran & 6-Month Special Hifz Wing",
      },
      academic: {
        titleBn: "ইবতেদায়ী, মুতাওয়াসসিতা ও বিশেষ কোর্স",
        subtitleEn:
          "Ibtedayi (Play–Class 5), Mutawassita (Class 6–10) & Special Arabic Course",
      },
    },
    highlights: [
      {
        iconName: "GraduationCap",
        tag: "দক্ষ শিক্ষকমণ্ডলী",
        title: "বিদেশি বিশ্ববিদ্যালয় থেকে ডিগ্রিপ্রাপ্ত শিক্ষক",
        description:
          "বিদেশি বিশ্ববিদ্যালয় থেকে ডিগ্রিপ্রাপ্ত, অভিজ্ঞ ও আন্তরিক শিক্ষকমণ্ডলী দ্বারা মাতৃ স্নেহে ধৈর্যসহকারে পাঠদান।",
      },
      {
        iconName: "Languages",
        tag: "দ্বিভাষিক দক্ষতা",
        title: "আরবি ও ইংরেজি ভার্সনে ক্লাস",
        description:
          "আরবি ও ইংরেজি ক্লাস আরবি ও ইংরেজি ভার্সনে প্রদান এবং আরবি, বাংলা ও ইংরেজি হস্তলিপির নিয়মিত অনুশীলন।",
      },
      {
        iconName: "MonitorPlay",
        tag: "ডিজিটাল শিক্ষা",
        title: "মাল্টিমিডিয়া ক্লাসরুম ও কম্পিউটার প্রশিক্ষণ",
        description:
          "মাল্টিমিডিয়া ক্লাসরুমের সুবিধা, প্রতি ক্লাসেই পূর্ব পাঠের পর্যালোচনা এবং শিক্ষার্থীদের কম্পিউটার প্রশিক্ষণের বিশেষ ব্যবস্থা।",
      },
      {
        iconName: "ShieldCheck",
        tag: "নিরাপদ ক্যাম্পাস",
        title: "সিসি ক্যামেরা ও সার্বক্ষণিক নিরাপত্তা প্রহরী",
        description:
          "সার্বক্ষণিক সিসি ক্যামেরা দ্বারা পর্যবেক্ষণ, নিরাপত্তা প্রহরী, আইপিএস/জেনারেটর এবং নিজস্ব পরিবহনের সু-ব্যবস্থা।",
      },
      {
        iconName: "Library",
        tag: "প্রতিভা বিকাশ",
        title: "আলাদা পাঠাগার ও সাপ্তাহিক বক্তৃতা প্রশিক্ষণ",
        description:
          "উন্মুক্ত পড়াশোনার জন্য আলাদা পাঠাগার, প্রতি শনিবার বাধ্যতামূলক আঞ্জুমানে বক্তৃতা প্রশিক্ষণ এবং শিক্ষা সফরের ব্যবস্থা।",
      },
      {
        iconName: "HandHeart",
        tag: "মানবিক সহায়তা",
        title: "এতিমদের জন্য সম্পূর্ণ ফ্রি ব্যবস্থা",
        description:
          "বিভিন্ন স্পন্সরের মাধ্যমে এতিম শিক্ষার্থীদের জন্য সম্পূর্ণ ফ্রি পড়ালেখা ও আবাসনের ব্যবস্থা।",
      },
    ],
    cta: {
      badgeBn: "ভর্তি চলছে • আবাসিক, অনাবাসিক ও ডে-কেয়ার",
      titleBn:
        "দ্বীনি ও আধুনিক শিক্ষার সমন্বয়ে আপনার সন্তানের উজ্জ্বল ভবিষ্যৎ গড়ুন",
      descriptionBn:
        "প্রি-হিফজ, হিফজ, ইবতেদায়ী (প্লে–৫ম), মুতাওয়াসসিতা (৬ষ্ঠ–৯ম) ও আরবি ভাষা বিশেষ কোর্সে ভর্তি সংক্রান্ত বিস্তারিত তথ্য ও অনলাইন আবেদন।",
    },
  },

  // ---------------------------------------------------------------------------
  // 7C. HOSTEL / RESIDENTIAL PAGE CONFIGURATION
  // ---------------------------------------------------------------------------
  hostel: {
    visitingHoursBn: "সাক্ষাতের সময়: শুধু আসর থেকে মাগরিব পর্যন্ত",
    mealFeeBannerBn: "আবাসিক খাবার বাবদ: ৪০০০/- (মাসিক ফি পরিশোধের নিয়ম)",
    highlights: [
      {
        iconName: "UtensilsCrossed",
        titleBn: "আবাসিক খাবার ব্যবস্থা",
        badgeBn: "মাসিক ৪০০০/-",
        descriptionBn:
          "আবাসিক ছাত্রদের জন্য সুশৃঙ্খল ও স্বাস্থ্যসম্মত খাবারের ব্যবস্থা। আবাসিক খাবার বাবদ মাসিক ৪০০০/- টাকা নির্ধারিত।",
      },
      {
        iconName: "Stethoscope",
        titleBn: "সার্বক্ষণিক প্রাথমিক চিকিৎসা",
        badgeBn: "২৪/৭ স্বাস্থ্যসেবা",
        descriptionBn:
          "আবাসিক ছাত্রদের সার্বক্ষণিক প্রাথমিক চিকিৎসার সু-ব্যবস্থা ও নিবিড় তদারকি।",
      },
      {
        iconName: "ShieldCheck",
        titleBn: "সিসি ক্যামেরা ও নিরাপত্তা প্রহরী",
        badgeBn: "নিরাপদ ক্যাম্পাস",
        descriptionBn:
          "সার্বক্ষণিক সিসি ক্যামেরা দ্বারা পর্যবেক্ষণ এবং সার্বক্ষণিক নিরাপত্তা প্রহরীর সু-ব্যবস্থা।",
      },
      {
        iconName: "Bus",
        titleBn: "আইপিএস / জেনারেটর ও পরিবহন",
        badgeBn: "নিরবচ্ছিন্ন সুবিধা",
        descriptionBn:
          "বিদ্যুৎ বিভ্রাটে নিরবচ্ছিন্ন পড়াশোনার জন্য আইপিএস / জেনারেটর সুবিধা এবং নিজস্ব পরিবহনের ব্যবস্থা।",
      },
      {
        iconName: "MapPin",
        titleBn: "নিরিবিলি ও স্বাস্থ্যকর পরিবেশ",
        badgeBn: "কাজিরবাগ, পূর্বাচল",
        descriptionBn:
          "কোলাহলমুক্ত, মনোরম ও প্রাকৃতিক পরিবেশে ঘেরা পূর্বাচল সংলগ্ন কাজিরবাগ আবাসিক এলাকায় অবস্থিত ক্যাম্পাস।",
      },
      {
        iconName: "HandHeart",
        titleBn: "এতিমদের জন্য সম্পূর্ণ ফ্রি",
        badgeBn: "স্পন্সর সহায়তা",
        descriptionBn:
          "বিভিন্ন স্পন্সরের মাধ্যমে এতিম শিক্ষার্থীদের জন্য সম্পূর্ণ ফ্রি পড়ালেখা ও আবাসনের ব্যবস্থা।",
      },
    ],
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

  // ---------------------------------------------------------------------------
  // 9. MARKSHEET COLOR THEMES (Mirrors `src/app/globals.css` CSS variables)
  // ---------------------------------------------------------------------------
  marksheetThemes: {
    semester: {
      borderOuter: "#C5A059",
      borderInner: "#C5A059",
      surface: "#FDFBF7",
      badgeBg: "#022C22",
      badgeText: "#FFFDF7",
      accentText: "#022C22",
    },
    ct: {
      borderOuter: "#00695C",
      borderInner: "#10B981",
      borderSoft: "#6EE7B7",
      surface: "#ECFDF5",
      surfaceSubtle: "#F4FBF8",
      badgeBg: "#00695C",
      badgeText: "#FFFFFF",
      accentText: "#00695C",
    },
    modelTest: {
      primary: "#6D1B3B",
      dark: "#4A1027",
      accent: "#AD3B63",
      borderSoft: "#E2B8C7",
      surface: "#FCF2F5",
      surfaceSubtle: "#FDF8FA",
      badgeText: "#FEF3C7",
    },
  },
};

// -----------------------------------------------------------------------------
// 10. OFFICIAL PROSPECTUS DATA (Single Source of Truth derived from siteConfig)
// -----------------------------------------------------------------------------
siteConfig.prospectus = {
  hero: {
    bismillahArabic: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
    nameBn: siteConfig.name.headerBn,
    nameEn: siteConfig.name.headerEn,
    motto: siteConfig.slogan.taglineEn,
    ethos: "দল নিরপেক্ষ, কুসংস্কার ও রাজনীতিমুক্ত আদর্শ শিক্ষা প্রতিষ্ঠান।",
    verse: {
      labelBn: "পবিত্র কুরআনের বাণী",
      labelEn: "Foundational Verse",
      text: "“পড়ো তোমার রবের নামে, যিনি সৃষ্টি করেছেন”",
      reference: "সূরা আল আলাক্ব, আয়াত-০১।",
    },
    hadith: {
      labelBn: "হাদিসে নববী (সা.)",
      labelEn: "Prophetic Hadith",
      text: "“মানুষ যখন মারা যায় তখন তিনটি পথ ব্যতীত তার আমলের সকল পথ বন্ধ হয়ে যায়। সাদকায়ে জারিয়া, এমন ইলম যার মাধ্যমে উপকৃত হওয়া যায় অথবা নেক সন্তান যে তার জন্য দোয়া করে।”",
      reference: "সহীহ মুসলিম-৪০৭৭ (ইফা)।",
    },
    quickNav: [
      { id: "vision", labelBn: "অভিভাবকদের প্রতি ও লক্ষ্য" },
      { id: "departments", labelBn: "বিভাগসমূহ" },
      { id: "features", labelBn: "পাঠদান ও সুবিধাসমূহ" },
      { id: "committee", labelBn: "পরিচালনা পর্ষদ" },
      { id: "fees", labelBn: "বয়সসীমা ও ফি" },
      { id: "policies", labelBn: "ভর্তি ও নিয়মাবলী" },
      { id: "donation", labelBn: "যাকাত ও যোগাযোগ" },
    ],
  },

  principalMessage: {
    badge: {
      bn: "প্রিন্সিপালের বাণী",
      en: "Principal's Message",
      ar: "كلمة المدير",
    },
    heading: {
      bn: "দ্বীনি ও আধুনিক শিক্ষার সমন্বিত প্রয়াস",
      en: "Harmonizing Sacred & Modern Education",
      ar: "الجمع بين التعليم الشرعي والحديث",
    },
    principal: {
      name: {
        bn: "মোহাম্মদ তারেক হাসান মাদানী",
        en: "Mohammad Tarek Hasan Madani",
        ar: "محمد طارق حسن مدني",
      },
      designation: {
        bn: "প্রিন্সিপাল",
        en: "Principal",
        ar: "مدير المدرسة",
      },
      photo: "",
      signature: siteConfig.assets.principalSignature,
    },
    greeting: "আস-সালামু আলাইকুম।",
    body: "সন্তানকে সুশিক্ষায় শিক্ষিত করে আদর্শ মানুষ হিসেবে গড়ে তোলা প্রত্যেক পিতা-মাতার পরম স্বপ্ন। বর্তমান শিক্ষা ব্যবস্থায় দ্বীনি ও আধুনিক শিক্ষার সমন্বয় অত্যন্ত প্রয়োজনীয়। কুরআন ও সুন্নাহর সঠিক শিক্ষা ছাড়া একজন সন্তানকে নৈতিক গুণাবলিসম্পন্ন মানুষ হিসেবে গড়ে তোলা সময়ের বড় চ্যালেঞ্জ। সময়ের এই চ্যালেঞ্জকে সামনে রেখে কুরআন-সুন্নাহর সঠিক পথনির্দেশনা এবং সমকালীন শিক্ষার মেলবন্ধনে আমরা গড়ে তুলেছি “আস সালাম আইডিয়াল মাদরাসা (এইম) পূর্বাচল”। আমাদের উদ্দেশ্য আপনার সন্তানকে এমনভাবে গড়ে তোলা, যেন সে দ্বীনদারী ও আধুনিক যোগ্যতায় অনন্য হয়ে ওঠে। আমরা দৃঢ়ভাবে বিশ্বাস করি, দ্বীনি শিক্ষা ও আধুনিক জ্ঞানচর্চার এই সমন্বিত প্রয়াস আপনার সন্তানের সুসংহত ভবিষ্যৎ নির্মাণে সফল ভূমিকা রাখবে, ইন-শা-আল্লাহ।",
  },

  guardianAndVision: {
    sectionTitleBn: "অভিভাবকদের প্রতি আহ্বান",
    sectionSubtitleEn: "Guardian Message, Mission & Campus Environment",
    guardianMessage: {
      badgeBn: "সম্মানিত অভিভাবকবৃন্দ",
      badgeEn: "Message for Guardians",
      greeting: "আস-সালামু আলাইকুম।",
      body: "সন্তানকে সুশিক্ষায় শিক্ষিত করে আদর্শ মানুষ হিসেবে গড়ে তোলা প্রত্যেক পিতা-মাতার পরম স্বপ্ন। বর্তমান শিক্ষা ব্যবস্থায় দ্বীনি ও আধুনিক শিক্ষার সমন্বয় অত্যন্ত প্রয়োজনীয়। কুরআন ও সুন্নাহর সঠিক শিক্ষা ছাড়া একজন সন্তানকে নৈতিক গুণাবলিসম্পন্ন মানুষ হিসেবে গড়ে তোলা সময়ের বড় চ্যালেঞ্জ। সময়ের এই চ্যালেঞ্জকে সামনে রেখে কুরআন-সুন্নাহর সঠিক পথনির্দেশনা এবং সমকালীন শিক্ষার মেলবন্ধনে আমরা গড়ে তুলেছি “আস সালাম আইডিয়াল মাদরাসা (এইম) পূর্বাচল”। আমাদের উদ্দেশ্য আপনার সন্তানকে এমনভাবে গড়ে তোলা, যেন সে দ্বীনদারী ও আধুনিক যোগ্যতায় অনন্য হয়ে ওঠে। আমরা দৃঢ়ভাবে বিশ্বাস করি, দ্বীনি শিক্ষা ও আধুনিক জ্ঞানচর্চার এই সমন্বিত প্রয়াস আপনার সন্তানের সুসংহত ভবিষ্যৎ নির্মাণে সফল ভূমিকা রাখবে, ইন-শা-আল্লাহ।",
    },
    aimObjective: {
      titleBn: "লক্ষ্য ও উদ্দেশ্য",
      titleEn: "Aim & Objective",
      text: "আল্লাহ তাআলার সন্তুষ্টি লাভে দ্বীনি ও আধুনিক শিক্ষার সমন্বয়ে শিক্ষার্থীকে সুচরিত্রবান ও আদর্শ মানুষ হিসেবে গড়ে তোলা।",
    },
    locationFeature: {
      titleBn: "অবস্থানগত বৈশিষ্ট্য",
      titleEn: "Campus Environment & Location",
      text: "কোলাহলমুক্ত, মনোরম ও প্রাকৃতিক পরিবেশে ঘেরা পূর্বাচল সংলগ্ন কাজিরবাগ আবাসিক এলাকায় অবস্থিত “আস সালাম আইডিয়াল মাদরাসা (এইম) পূর্বাচল”। যা পড়ালেখার জন্য সম্পূর্ণ নিরিবিলি ও স্বাস্থ্যকর।",
      addressLine: siteConfig.address.prospectusBn,
    },
  },

  departments: {
    titleBn: "প্রতিষ্ঠানের বিভাগসমূহ",
    subtitleEn: "Academic Departments & Specialized Programs",
    programModes: ["আবাসিক", "অনাবাসিক", "ডে-কেয়ার"],
    categories: [
      { id: "all", labelBn: "সকল বিভাগ" },
      { id: "hifz", labelBn: "কুরআন ও হিফজ" },
      { id: "academic", labelBn: "ইবতেদায়ী ও মুতাওয়াসসিতা" },
      { id: "special", labelBn: "বিশেষ কোর্স" },
    ],
    items: [
      {
        id: "pre-hifz",
        numberBn: "০১",
        category: "hifz",
        titleBn: "প্রি-হিফজ বিভাগ",
        subLabelBn: "কায়দা, আম্মাপারা, নাযেরা",
        titleEn: "Pre-Hifz Department",
        descriptionBn:
          "প্রথম বছরে কোমলমতি শিশুদের কায়দা, আম্মাপারা, সম্পূর্ণ কুরআন, বিশুদ্ধ ও সাবলীলভাবে তিলাওয়াত সম্পন্ন করে হিফজের উপযোগী করে গড়ে তোলা হয়। পাশাপাশি তাদের বয়স উপযোগী বাংলা, ইংরেজি, আরবি ও গণিত শিক্ষা নিশ্চিত করা হয়।",
        modes: ["আবাসিক", "অনাবাসিক", "ডে-কেয়ার"],
        iconName: "BookOpen",
      },
      {
        id: "hifz",
        numberBn: "০২",
        category: "hifz",
        titleBn: "হিফজ বিভাগ",
        subLabelBn: "সবক ও রিভিশন",
        titleEn: "Hifzul Quran Department",
        descriptionBn:
          "প্রি-হিফজ বিভাগে নাযেরা সম্পন্নকারী শিক্ষার্থী ২ থেকে ৩ বছরের মধ্যে হিফজ সম্পন্ন করতে পারবে। হিফজের পাশাপাশি প্রতিটি ছাত্র জেনারেল বিষয়েও যথাযথ পারদর্শী হবে-ইনশাআল্লাহ্।",
        modes: ["আবাসিক", "অনাবাসিক", "ডে-কেয়ার"],
        iconName: "BookMarked",
      },
      {
        id: "hifz-special",
        numberBn: "০৩",
        category: "hifz",
        titleBn: "হিফজের বিশেষ শাখা",
        subLabelBn: "নিবিড় তত্ত্বাবধানে দ্রুত হিফজ",
        titleEn: "Accelerated Special Hifz Wing",
        descriptionBn:
          "বিশেষ পদ্ধতিতে নাযেরা সম্পন্ন করা একজন শিক্ষার্থী নিবিড় তত্ত্বাবধানে ছয় মাসেই হিফজ সম্পন্ন করতে সক্ষম হবে ইনশা-আল্লাহ্।",
        modes: ["আবাসিক", "ডে-কেয়ার"],
        iconName: "Sparkles",
      },
      {
        id: "ibtedayi",
        numberBn: "০৪",
        category: "academic",
        titleBn: "ইবতেদায়ী বিভাগ",
        subLabelBn: "প্রাথমিক — প্লে, নার্সারি ও ১ম থেকে ৫ম শ্রেণি",
        titleEn: "Ibtedayi (Primary) Department",
        descriptionBn:
          "সাধারণ ও দ্বীনি শিক্ষার চমৎকার সমন্বয়ে আধুনিক ও বিজ্ঞানসম্মত উপায়ে আনন্দঘন পরিবেশে পাঠদান, যা শিশুর মানসিক ও নৈতিক বিকাশ সুনিশ্চিত করে। আধুনিক সিলেবাসের পাশাপাশি বিশুদ্ধভাবে কুরআন ও হাদিস শিক্ষা এবং আরবি ও ইংরেজি ভাষায় মৌলিক যোগাযোগ দক্ষতা বৃদ্ধি করা হয়। এছাড়া ইবতেদায়ী সমাপনকারী শিক্ষার্থীর জন্য অন্তত ১/২ পারা কুরআন হিফজ সম্পন্ন করার বিশেষ সুযোগ রয়েছে।",
        modes: ["আবাসিক", "অনাবাসিক", "ডে-কেয়ার"],
        iconName: "GraduationCap",
      },
      {
        id: "mutawassita",
        numberBn: "০৫",
        category: "academic",
        titleBn: "মুতাওয়াসসিতা বিভাগ",
        subLabelBn: "মাধ্যমিক — ৬ষ্ঠ থেকে ১০ম শ্রেণি",
        titleEn: "Mutawassita (Secondary) Department",
        descriptionBn:
          "৬ষ্ঠ থেকে ১০ম শ্রেণি পর্যন্ত (এ বছর শুধু নবম শ্রেণি পর্যন্ত ভর্তি কার্যক্রম চলমান থাকবে)। পর্যায়ক্রমে শ্রেণি বৃদ্ধিসহ ডিজিটাল পদ্ধতিতে পাঠদান করানো হবে। স্বাভাবিক পাঠদানের পাশাপাশি সিলেবাস ভিত্তিক কুরআন ও হাদিস হিফজ করানো হবে।",
        modes: ["আবাসিক", "অনাবাসিক", "ডে-কেয়ার"],
        iconName: "School",
      },
      {
        id: "arabic-special",
        numberBn: "০৬",
        category: "special",
        titleBn: "বিশেষ কোর্স",
        subLabelBn: "আরবি ভাষা শিক্ষার বিশেষ কোর্স",
        titleEn: "Special Arabic Language Course",
        descriptionBn:
          "স্কুল থেকে আসা/স্কুলে অধ্যয়নরত শিক্ষার্থীদের বিশুদ্ধ ও সাবলীলভাবে আরবি পড়া, বোঝা এবং ব্যবহারিক যোগাযোগ দক্ষতা অর্জনের জন্য পরিচালিত বিশেষ কোর্স।",
        modes: ["অনাবাসিক", "ডে-কেয়ার"],
        iconName: "Languages",
      },
    ],
  },

  features: {
    titleBn: "পাঠদান পদ্ধতি ও বিশেষ সুবিধাসমূহ",
    subtitleEn: "Teaching Methodology & Campus Facilities",
    academicGroup: {
      titleBn: "একাডেমিক ও পাঠদান পদ্ধতি",
      subtitleEn: "Academic & Teaching Methodology",
      items: [
        {
          iconName: "GraduationCap",
          text: "বিদেশি বিশ্ববিদ্যালয় থেকে ডিগ্রিপ্রাপ্ত, অভিজ্ঞ ও আন্তরিক শিক্ষকমণ্ডলী দ্বারা পাঠদান",
        },
        {
          iconName: "Languages",
          text: "আরবি ও ইংরেজি ক্লাস আরবি ও ইংরেজি ভার্সনে প্রদান",
        },
        {
          iconName: "MonitorPlay",
          text: "মাল্টিমিডিয়া ক্লাসরুমের সুবিধা ও প্রতি ক্লাসেই পূর্ব পাঠের পর্যালোচনা",
        },
        {
          iconName: "PenTool",
          text: "আরবি, বাংলা ও ইংরেজি হস্তলিপির নিয়মিত অনুশীলন",
        },
        {
          iconName: "Laptop",
          text: "শিক্ষার্থীদের কম্পিউটার প্রশিক্ষণের বিশেষ ব্যবস্থা",
        },
        {
          iconName: "HeartHandshake",
          text: "ছাত্র-ছাত্রীদেরকে মাতৃ স্নেহের সাথে ধৈর্যসহকারে পাঠদান",
        },
        {
          iconName: "Award",
          text: "মাসিক ক্লাস টেস্ট ও প্রতি সেমিস্টারে মডেল টেস্টের ব্যবস্থা; ভালো ফলাফলের জন্য পুরস্কারের মাধ্যমে উৎসাহ প্রদান",
        },
        {
          iconName: "Mic",
          text: "প্রতিভা বিকাশের জন্য সাপ্তাহিক বক্তৃতা প্রশিক্ষণ (আঞ্জুমানে — প্রতি শনিবার বাধ্যতামূলক), বাৎসরিক সাংস্কৃতিক অনুষ্ঠান ও পুরস্কারের ব্যবস্থা",
        },
        {
          iconName: "Library",
          text: "উন্মুক্ত পড়াশোনার জন্য আলাদা পাঠাগারের সু-ব্যবস্থা ও ষান্মাসিক/বাৎসরিক শিক্ষা সফরের সু-ব্যবস্থা",
        },
      ],
    },
    campusGroup: {
      titleBn: "ক্যাম্পাস, নিরাপত্তা ও শিক্ষার্থী কল্যাণ",
      subtitleEn: "Campus, Security & Student Care",
      items: [
        {
          iconName: "ShieldCheck",
          text: "সার্বক্ষণিক সিসি ক্যামেরা দ্বারা পর্যবেক্ষণ ও সার্বক্ষণিক নিরাপত্তা প্রহরীর ব্যবস্থা",
        },
        {
          iconName: "Bus",
          text: "আইপিএস / জেনারেটর সুবিধা ও নিজস্ব পরিবহনের ব্যবস্থা",
        },
        {
          iconName: "Stethoscope",
          text: "আবাসিক ছাত্রদের সার্বক্ষণিক প্রাথমিক চিকিৎসার সু-ব্যবস্থা",
        },
        {
          iconName: "Dumbbell",
          text: "দক্ষ প্রশিক্ষক দ্বারা নিয়মিত শরীর চর্চা/এসেম্বলির ব্যবস্থা ও মানসিক বিকাশে নিয়মিত খেলাধুলা ও বিনোদনের ব্যবস্থা",
        },
        {
          iconName: "Globe",
          text: "অনলাইন ভিত্তিক ছাত্র-ছাত্রীর বিভিন্ন প্রোগ্রাম সম্প্রচার ও নিজস্ব ওয়েব-সাইটে ফলাফলসহ যাবতীয় বিষয় সম্প্রচার",
        },
        {
          iconName: "Users",
          text: "অভিভাবকদের সাথে নিয়মিত মতবিনিময় সভার আয়োজন",
        },
        {
          iconName: "HandHeart",
          text: "বিভিন্ন স্পন্সরের মাধ্যমে এতিমদের জন্য সম্পূর্ণ ফ্রি এর ব্যবস্থা",
        },
      ],
    },
  },

  governingBody: {
    titleBn: "পরিচালনা পর্ষদ",
    subtitleEn: "Governing Body & Institutional Leadership",
    subtitleBn: `${siteConfig.name.headerBn}-এর নীতি-নির্ধারণ ও সুশৃঙ্খল পরিচালনায় নিয়োজিত সম্মানিত দায়িত্বশীলবৃন্দ`,
    members: siteConfig.governingBody,
  },

  feeStructure: {
    titleBn: "শ্রেণিভিত্তিক বয়সসীমা ও একাডেমিক ফি",
    subtitleEn: "Class-Wise Age Limit & Academic Fee Structure",
    headers: [
      "শ্রেণি",
      "বয়স",
      "সেশন (নতুন)",
      "সেশন (পুরাতন)",
      "মাসিক বেতন (নতুন)",
      "মোট (নতুন)",
      "মোট (পুরাতন)",
    ],
    rows: [
      {
        className: "প্লে",
        age: "৪ (চার) বছর",
        sessionNew: "৫৬০০/-",
        sessionOld: "—",
        monthlyNew: "৮০০/-",
        totalNew: "—",
        totalOld: "—",
      },
      {
        className: "নার্সারি",
        age: "৫ (পাঁচ) বছর",
        sessionNew: "৫৬০০/-",
        sessionOld: "৪৫০০/-",
        monthlyNew: "৮০০/-",
        totalNew: "৬৪০০/-",
        totalOld: "৫৪০০/-",
      },
      {
        className: "গ্রেড ওয়ান",
        age: "৬ (ছয়) বছর",
        sessionNew: "৫৬০০/-",
        sessionOld: "৪৫০০/-",
        monthlyNew: "১১০০/-",
        totalNew: "৬৭০০/-",
        totalOld: "৫৭০০/-",
      },
      {
        className: "গ্রেড টু",
        age: "৭ (সাত) বছর",
        sessionNew: "৫৬০০/-",
        sessionOld: "৪৫০০/-",
        monthlyNew: "১১০০/-",
        totalNew: "৬৭০০/-",
        totalOld: "৫৭০০/-",
      },
      {
        className: "গ্রেড থ্রি",
        age: "৮ (আট) বছর",
        sessionNew: "৫৬০০/-",
        sessionOld: "৪৫০০/-",
        monthlyNew: "১২০০/-",
        totalNew: "৬৮০০/-",
        totalOld: "৫৮০০/-",
      },
      {
        className: "গ্রেড ফোর",
        age: "৯ (নয়) বছর",
        sessionNew: "৫৬০০/-",
        sessionOld: "৪৫০০/-",
        monthlyNew: "১২০০/-",
        totalNew: "৬৮০০/-",
        totalOld: "৫৮০০/-",
      },
      {
        className: "গ্রেড ফাইভ",
        age: "১০ (দশ) বছর",
        sessionNew: "৫৬০০/-",
        sessionOld: "৪৫০০/-",
        monthlyNew: "১৩০০/-",
        totalNew: "৬৯০০/-",
        totalOld: "৫৯০০/-",
      },
      {
        className: "স্ট্যান্ডার্ড সিক্স",
        age: "১১ (এগার) বছর",
        sessionNew: "৫৬০০/-",
        sessionOld: "৪৫০০/-",
        monthlyNew: "১৪০০/-",
        totalNew: "৭০০০/-",
        totalOld: "৬০০০/-",
      },
      {
        className: "স্ট্যান্ডার্ড সেভেন",
        age: "১২ (বার) বছর",
        sessionNew: "৫৬০০/-",
        sessionOld: "৪৫০০/-",
        monthlyNew: "১৪০০/-",
        totalNew: "৭০০০/-",
        totalOld: "৬০০০/-",
      },
      {
        className: "স্ট্যান্ডার্ড এইট",
        age: "১৩ (তের) বছর",
        sessionNew: "৫৬০০/-",
        sessionOld: "৪৫০০/-",
        monthlyNew: "১৫০০/-",
        totalNew: "৭১০০/-",
        totalOld: "৬১০০/-",
      },
      {
        className: "স্ট্যান্ডার্ড নাইন",
        age: "১৪ (চৌদ্দ) বছর",
        sessionNew: "৫৬০০/-",
        sessionOld: "৪৫০০/-",
        monthlyNew: "১৫০০/-",
        totalNew: "৭১০০/-",
        totalOld: "৬১০০/-",
      },
      {
        className: "বিশেষ ক্লাস",
        age: "—",
        sessionNew: "৫৬০০/-",
        sessionOld: "৪৫০০/-",
        monthlyNew: "১৫০০/-",
        totalNew: "৭১০০/-",
        totalOld: "৬১০০/-",
      },
      {
        className: "প্রি-হিফজ",
        age: "৬-৮ (ছয়-আট) বছর",
        sessionNew: "৫৬০০/-",
        sessionOld: "৪৫০০/-",
        monthlyNew: "১৫০০/-",
        totalNew: "৭১০০/-",
        totalOld: "৬১০০/-",
      },
      {
        className: "হিফজ",
        age: "৯-১০ (নয়-দশ) বছর",
        sessionNew: "৫৬০০/-",
        sessionOld: "৪৫০০/-",
        monthlyNew: "১৫০০/-",
        totalNew: "৭১০০/-",
        totalOld: "৬১০০/-",
      },
    ],
    additionalFees: [
      { label: "ভর্তি ফরম ফি (সকল শ্রেণিতে)", amount: "১৫০/-" },
      { label: "লাইব্রেরি ফি", amount: "১০০/-" },
      { label: "সফটওয়্যার চার্জ (মাসিক)", amount: "৩০/-" },
      { label: "আবাসিক খাবার বাবদ", amount: "৪০০০/-" },
    ],
    lateFeeNote:
      "বি.দ্র: প্রতি মাসের ১৫ তারিখের মধ্যে বেতন পরিশোধ করতে হবে। ১৫ তারিখের পর পরিশোধ করলে ১৫০৳ বিলম্ব ফি এবং ২ বা ততোধিক মাস বকেয়া থাকলে ২০০৳ বিলম্ব ফি প্রযোজ্য হবে।",
  },

  policies: {
    titleBn: "ভর্তি, পোশাক ও নিয়মাবলী",
    subtitleEn: "Admission Requirements, Uniform & Institutional Rules",
    sections: [
      {
        id: "admission-docs",
        titleBn: "আবেদনের সাথে যা দিতে হবে",
        titleEn: "Required Documents for Admission",
        iconName: "FileCheck2",
        type: "list",
        items: [
          "সদ্য তোলা দুই কপি পাসপোর্ট সাইজের রঙিন ছবি",
          "জন্মসনদ পত্রের ফটোকপি",
          "ইয়াতিম শিক্ষার্থীদের জন্য ইয়াতিম সনদপত্র আবশ্যক",
          "পিতা-মাতার এনআইডি কার্ডের ফটোকপি ও ১ কপি ছবি",
        ],
      },
      {
        id: "uniform",
        titleBn: "ইউনিফর্ম (প্রাতিষ্ঠানিক পোশাক)",
        titleEn: "Institutional Dress Code",
        iconName: "Shirt",
        type: "uniform",
        items: [
          {
            group: "বালিকা (ছোট)",
            details:
              "আকাশী কালার গোল জামা, বেগুনি কালার সেলোয়ার ও হিজাব, কেস (সাদা) ও আই.ডি. কার্ড।",
            winter: "শীতকালীন: নেভি ব্লু সুয়েটার",
          },
          {
            group: "বালিকা (বড়)",
            details:
              "কালো বোরকা ও হিজাব, হাত-পা মোজা, কেস (সাদা) ও আই.ডি. কার্ড।",
            winter: "শীতকালীন: নেভি ব্লু সুয়েটার",
          },
        ],
      },
      {
        id: "residential-rules",
        titleBn: "আবাসিক ছাত্রদের অবশ্য করণীয়",
        titleEn: "Mandatory Rules for Residential Students",
        iconName: "Home",
        type: "list",
        items: [
          "কোনো প্রকার তর্ক-বিতর্ক বা ঝগড়ায় লিপ্ত হওয়া যাবে না; সমস্যা হলে সাথে সাথেই দায়িত্বশীলকে অবহিত করতে হবে।",
          "শিক্ষার্থীদের কাছে টাকা-পয়সা, মোবাইল বা কোনো প্রকার ইলেকট্রনিক ডিভাইস রাখা সম্পূর্ণ নিষেধ; অনুমতি ব্যতীত পাঠ্যক্রমের বাইরের বই-পুস্তক রাখা যাবে না।",
          "নির্ধারিত 'গেট পাস' ছাড়া ক্যাম্পাস ত্যাগ করা যাবে না।",
          "জামাআতের সাথে পাঁচ ওয়াক্ত সালাত আদায় ও নিয়মিত তালিম/আমলে উপস্থিত থাকা বাধ্যতামূলক।",
          "নিজের বিছানা, কাপড়-চোপড় ও অন্যান্য জিনিস সর্বদা পরিষ্কার-পরিচ্ছন্ন রাখা এবং মাদ্রাসার নির্ধারিত সময়সূচি মেনে চলা।",
        ],
      },
      {
        id: "visiting-guardian-rules",
        titleBn:
          "আবাসিক ছাত্রদের সাথে সাক্ষাতের নিয়মাবলী ও অভিভাবকদের জন্য জ্ঞাতব্য বিষয়সমূহ",
        titleEn: "Visiting Hours & Guidelines for Guardians",
        iconName: "Users",
        type: "list",
        items: [
          "সাক্ষাতের সময়: শুধু আসর থেকে মাগরিব পর্যন্ত (মহিলা অভিভাবকদের শালীন পোশাকে আসা বাঞ্ছনীয়, গেটে পরিচয় লিপিবদ্ধ করতে হবে, অনুমতি ছাড়া বাইরে বা নির্ধারিত মাসিক ছুটি ও জরুরি প্রয়োজন ছাড়া বাড়ি নেওয়া যাবে না)।",
          "অনাবাসিক শিক্ষার্থীদের ক্লাস শুরুর অন্তত ২০ মিনিট পূর্বে প্রতিষ্ঠানে পৌঁছে দিন; প্রতিদিনের পড়া ও বাড়ির কাজ নিয়মিত তদারকি করুন।",
          "বিনা অনুমতিতে ক্লাসে অনুপস্থিত থাকা যাবে না; প্রয়োজনে পূর্বেই ছুটি মঞ্জুর করে নিন।",
          "শুক্রবার ও শনিবার প্রাতিষ্ঠানিক শ্রেণি কার্যক্রম বন্ধ থাকবে। তবে শনিবারের সাপ্তাহিক বক্তৃতা প্রশিক্ষণে (আঞ্জুমানে) শিক্ষার্থীদের অংশগ্রহণ বাধ্যতামূলক।",
          "পূর্বানুমতি ছাড়া আবাসিক শিক্ষার্থী ক্যাম্পাস ত্যাগ করলে বা গুরুতর শৃঙ্খলাভঙ্গ করলে প্রাতিষ্ঠানিক নিয়মানুযায়ী ব্যবস্থা/ভর্তি বাতিল হতে পারে।",
        ],
      },
    ],
  },

  donationAndContact: {
    donation: {
      titleBn: "যাকাত ও সাদাকাহ তহবিল",
      titleEn: "Zakat & Sadaqah Fund",
      appealBn:
        "আপনার যাকাত/যাকাতের অংশবিশেষ মাদ্রাসায় দান করুন — ইয়াতিম/অসহায়/দরিদ্র মেধাবী শিক্ষার্থীদের সাহায্যে এগিয়ে আসুন।",
      ...siteConfig.donation,
    },
    contact: {
      titleBn: "ঠিকানা ও যোগাযোগ",
      titleEn: "Address & Official Contact",
      addressBn: siteConfig.address.prospectusBn,
      phonesEn: siteConfig.contacts.phone,
      phonesBn: siteConfig.contacts.phoneBn,
      websiteLabel: `www.${siteConfig.contacts.domain}`,
      websiteUrl: siteConfig.contacts.website,
      email: siteConfig.contacts.email,
      facebookLabel:
        siteConfig.socials.facebookLabel || siteConfig.socials.facebookHandle,
      facebookUrl: siteConfig.socials.facebook,
      youtubeLabel:
        siteConfig.socials.youtubeLabel || siteConfig.socials.youtubeHandle,
      youtubeUrl: siteConfig.socials.youtube,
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