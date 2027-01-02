"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { MdEmail, MdInstallMobile } from "react-icons/md";
import { useReactToPrint } from "react-to-print";
import siteConfig from "@/config/siteConfig";

export const VOUCHER_FONT_FAMILY = "var(--font-family-bn)";

const BN_NUMBERS_0_99 = [
  "শূন্য", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়",
  "দশ", "এগারো", "বারো", "তেরো", "চৌদ্দ", "পনেরো", "ষোলো", "সতেরো", "আঠারো", "উনিশ",
  "বিশ", "একুশ", "বাইশ", "তেইশ", "চব্বিশ", "পঁচিশ", "ছাব্বিশ", "সাতাশ", "আটাশ", "ঊনত্রিশ",
  "ত্রিশ", "একত্রিশ", "বত্রিশ", "তেত্রিশ", "চৌত্রিশ", "পঁয়ত্রিশ", "ছত্রিশ", "সাঁইত্রিশ", "আটত্রিশ", "ঊনচল্লিশ",
  "চল্লিশ", "একচল্লিশ", "বিয়াল্লিশ", "তেতাল্লিশ", "চুয়াল্লিশ", "পঁয়তাল্লিশ", "ছেচল্লিশ", "সাতচল্লিশ", "আটচল্লিশ", "ঊনপঞ্চাশ",
  "পঞ্চাশ", "একান্ন", "বায়ান্ন", "তিপ্পান্ন", "চুয়ান্ন", "পঞ্চান্ন", "ছাপ্পান্ন", "সাতান্ন", "আটান্ন", "ঊনষাট",
  "ষাট", "একষট্টি", "বাষট্টি", "তেষট্টি", "চৌষট্টি", "পঁয়ষট্টি", "ছেষট্টি", "সাতষট্টি", "আটষট্টি", "ঊনসত্তর",
  "সত্তর", "একাত্তর", "বাহাত্তর", "তিয়াত্তর", "চুয়াত্তর", "পঁচাত্তর", "ছিয়াত্তর", "সাতাত্তর", "আটাত্তর", "ঊনআশি",
  "আশি", "একাশি", "বিরাশি", "তিরাশি", "চুরাশি", "পঁচাশি", "ছিয়াশি", "সাতাশি", "আটাশি", "ঊননব্বই",
  "নব্বই", "একানব্বই", "বিরানব্বই", "তিরানব্বই", "চুরানব্বই", "পঁচানব্বই", "ছিয়ানব্বই", "সাতানব্বই", "আটানব্বই", "নিরানব্বই",
];

export function integerToBanglaWords(num) {
  let n = Math.floor(Math.abs(Number(num) || 0));
  if (n === 0) return BN_NUMBERS_0_99[0];

  const parts = [];
  if (n >= 10000000) {
    const crore = Math.floor(n / 10000000);
    parts.push(`${integerToBanglaWords(crore)} কোটি`);
    n %= 10000000;
  }
  if (n >= 100000) {
    const lakh = Math.floor(n / 100000);
    parts.push(`${BN_NUMBERS_0_99[lakh]} লক্ষ`);
    n %= 100000;
  }
  if (n >= 1000) {
    const thousand = Math.floor(n / 1000);
    parts.push(`${BN_NUMBERS_0_99[thousand]} হাজার`);
    n %= 1000;
  }
  if (n >= 100) {
    const hundred = Math.floor(n / 100);
    parts.push(`${BN_NUMBERS_0_99[hundred]} শত`);
    n %= 100;
  }
  if (n > 0) {
    parts.push(BN_NUMBERS_0_99[n]);
  }
  return parts.join(" ");
}

export function amountToBanglaWords(amount) {
  const numeric = Number(amount) || 0;
  const whole = Math.floor(Math.abs(numeric));
  const poisha = Math.round((Math.abs(numeric) - whole) * 100);
  const wholeText = integerToBanglaWords(whole);
  if (poisha > 0 && poisha < 100) {
    return `${wholeText} টাকা ${BN_NUMBERS_0_99[poisha]} পয়সা মাত্র`;
  }
  return `${wholeText} টাকা মাত্র`;
}

export function buildIncomeSingleCopyPageStyle(
  copyType = "all",
  originOverride
) {
  const hideOtherCopyCss =
    copyType === "student"
      ? `.income-voucher-single-copy[data-voucher-copy="office"] { display: none !important; }`
      : copyType === "office"
        ? `.income-voucher-single-copy[data-voucher-copy="student"] { display: none !important; }`
        : "";

  const isSingle = copyType === "student" || copyType === "office";

  return buildVoucherPageStyle({
    size: "A4 portrait",
    margin: "0",
    origin: originOverride,
    extraCss: `
      @page {
        size: A4 portrait;
        margin: 0;
      }

      html,
      body {
        width: 210mm !important;
        height: auto !important;
        min-height: 0 !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        color: #000000 !important;
        overflow: visible !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }

      body > div {
        display: block !important;
        width: 210mm !important;
        max-width: 210mm !important;
        margin: 0 !important;
        padding: 0 !important;
        border: none !important;
        box-shadow: none !important;
        background: #ffffff !important;
        overflow: visible !important;
      }

      .voucher-print-root.income-voucher-single-root {
        display: flex !important;
        flex-direction: column !important;
        width: 210mm !important;
        max-width: 210mm !important;
        height: auto !important;
        margin: 0 !important;
        padding: 0 !important;
        gap: 0 !important;
        background: #ffffff !important;
        color: #000000 !important;
        border: none !important;
        box-shadow: none !important;
        box-sizing: border-box !important;
      }

      .income-voucher-single-copy {
        width: 210mm !important;
        max-width: 210mm !important;
        height: 98mm !important;
        min-height: 98mm !important;
        max-height: 98mm !important;
        margin: 0 !important;
        padding: 3.5mm 6mm !important;
        border: none !important;
        border-bottom: 1px dashed #999999 !important;
        box-shadow: none !important;
        box-sizing: border-box !important;
        background: #ffffff !important;
        color: #000000 !important;
        overflow: hidden !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        page-break-after: ${isSingle ? "auto" : "always"} !important;
        break-after: ${isSingle ? "auto" : "page"} !important;
      }

      .income-voucher-single-copy:last-of-type {
        page-break-after: auto !important;
        break-after: auto !important;
      }

      .income-voucher-copy-divider {
        display: none !important;
      }

      ${hideOtherCopyCss}
    `,
  });
}

export function buildIncomeA4ThreeUpPageStyle(originOverride) {
  return buildIncomeSingleCopyPageStyle("all", originOverride);
}

export const buildIncomeA5PortraitPageStyle = buildIncomeA4ThreeUpPageStyle;
export const buildIncomeA4LandscapePageStyle = buildIncomeA4ThreeUpPageStyle;

export function buildExpenseA5PortraitPageStyle(originOverride) {
  return buildVoucherPageStyle({
    size: "A5 portrait",
    margin: "8mm",
    origin: originOverride,
    extraCss: `
      @page {
        size: A5 portrait;
        margin: 8mm;
      }

      html,
      body {
        width: 100% !important;
        height: auto !important;
        min-height: 0 !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        color: #000000 !important;
        overflow: hidden !important;
      }

      body > div {
        display: block !important;
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        border: none !important;
        box-shadow: none !important;
        background: #ffffff !important;
        overflow: hidden !important;
      }

      .expense-voucher-a5-sheet {
        width: 100% !important;
        max-width: 100% !important;
        height: 193mm !important;
        min-height: 193mm !important;
        max-height: 193mm !important;
        margin: 0 !important;
        padding: 0 !important;
        border: none !important;
        box-shadow: none !important;
        box-sizing: border-box !important;
        background: #ffffff !important;
        color: #000000 !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        page-break-after: auto !important;
        break-after: auto !important;
        overflow: hidden !important;
      }
    `,
  });
}

export function getVoucherPrintFonts() {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return [
    {
      family: "Bornomala",
      source: `url("${origin}/fonts/Bornomala-Regular.woff2") format("woff2")`,
      weight: "400",
      style: "normal",
    },
    {
      family: "Bornomala",
      source: `url("${origin}/fonts/Bornomala-Bold.woff2") format("woff2")`,
      weight: "700",
      style: "normal",
    },
  ];
}

export async function preloadVoucherFonts() {
  if (typeof document === "undefined" || !document.fonts?.load) return;
  try {
    await Promise.allSettled([
      document.fonts.load('400 12px "Bornomala"'),
      document.fonts.load('700 12px "Bornomala"'),
    ]);
  } catch (_) {}
}

export function buildVoucherPageStyle({
  size = "A5 portrait",
  margin = "10mm",
  extraCss = "",
  origin: originOverride,
} = {}) {
  const origin =
    originOverride !== undefined
      ? originOverride
      : typeof window !== "undefined"
        ? window.location.origin
        : "";
  return `
    @font-face {
      font-family: "Bornomala";
      src: url("${origin}/fonts/Bornomala-Regular.woff2") format("woff2");
      font-weight: 400;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "Bornomala";
      src: url("${origin}/fonts/Bornomala-Bold.woff2") format("woff2");
      font-weight: 700;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "Ubuntu Sans";
      src: url("${origin}/fonts/UbuntuSans.woff2") format("woff2");
      font-weight: 100 900;
      font-style: normal;
      font-display: swap;
    }

    @page {
      size: ${size};
      margin: ${margin};
    }

    @media print {
      *,
      *::before,
      *::after {
        box-sizing: border-box !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }

      html,
      body {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        height: auto !important;
        min-height: 0 !important;
        overflow: visible !important;
        background: var(--color-surface-card) !important;
        color: var(--color-text-body) !important;
        font-family: var(--font-family-bn) !important;
      }

      .voucher-print-root,
      .voucher-print-root * {
        font-family: var(--font-family-bn) !important;
      }

      .voucher-print-root .font-ubuntu,
      .voucher-print-root .font-mono {
        font-family: var(--font-family-en) !important;
      }

      .voucher-print-root {
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }

      ${extraCss}
    }
  `;
}

const emptySubscribe = () => () => {};
const getClientOrigin = () =>
  typeof window !== "undefined" ? window.location.origin : "";
const getServerOrigin = () => "";

// In-memory cache of preloaded voucher image data URLs (e.g. institution logo / banner)
const preloadedImageCache = new Map();
const preloadedImageInFlight = new Map();

function resolveAbsoluteUrl(src, origin) {
  if (!src) return "";
  if (src.startsWith("data:") || src.startsWith("blob:")) return src;
  const baseOrigin =
    origin || (typeof window !== "undefined" ? window.location.origin : "");
  if (!baseOrigin) return src;
  try {
    return new URL(src, baseOrigin).href;
  } catch {
    return src;
  }
}

export function preloadImageAsDataUrl(src, origin) {
  if (!src || typeof window === "undefined") {
    return Promise.resolve(src || "");
  }
  if (src.startsWith("data:") || src.startsWith("blob:")) {
    return Promise.resolve(src);
  }
  const absoluteUrl = resolveAbsoluteUrl(src, origin);
  if (preloadedImageCache.has(absoluteUrl)) {
    return Promise.resolve(preloadedImageCache.get(absoluteUrl));
  }
  if (preloadedImageInFlight.has(absoluteUrl)) {
    return preloadedImageInFlight.get(absoluteUrl);
  }

  const promise = fetch(absoluteUrl, { cache: "force-cache" })
    .then((res) => {
      if (!res.ok) throw new Error(`Image fetch failed: ${res.status}`);
      return res.blob();
    })
    .then(
      (blob) =>
        new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const dataUrl =
              typeof reader.result === "string" ? reader.result : absoluteUrl;
            preloadedImageCache.set(absoluteUrl, dataUrl);
            resolve(dataUrl);
          };
          reader.onerror = () => reject(new Error("FileReader error"));
          reader.readAsDataURL(blob);
        }),
    )
    .catch(() => {
      preloadedImageCache.set(absoluteUrl, absoluteUrl);
      return absoluteUrl;
    })
    .finally(() => {
      preloadedImageInFlight.delete(absoluteUrl);
    });

  preloadedImageInFlight.set(absoluteUrl, promise);
  return promise;
}

/**
 * Client hook that preloads an institutional logo/image asset into a cached
 * `data:image/...;base64,...` URL (with fallback to the absolute origin URL)
 * so `react-to-print`'s hidden iframe renders it instantaneously with zero delay.
 */
export function usePreloadedLogoDataUrl(
  logoSrc = siteConfig.assets?.logo || "/aimlogo1.png",
) {
  const origin = useSyncExternalStore(
    emptySubscribe,
    getClientOrigin,
    getServerOrigin,
  );
  const [loadedEntry, setLoadedEntry] = useState({ key: "", url: "" });

  const absoluteUrl = useMemo(
    () => (origin ? resolveAbsoluteUrl(logoSrc, origin) : logoSrc || ""),
    [logoSrc, origin],
  );

  useEffect(() => {
    if (!origin || !logoSrc || !absoluteUrl) return;
    if (
      absoluteUrl.startsWith("data:") ||
      absoluteUrl.startsWith("blob:") ||
      preloadedImageCache.has(absoluteUrl)
    ) {
      return;
    }

    let active = true;
    preloadImageAsDataUrl(logoSrc, origin).then((dataUrl) => {
      if (active && dataUrl) {
        setLoadedEntry({ key: absoluteUrl, url: dataUrl });
      }
    });
    return () => {
      active = false;
    };
  }, [logoSrc, origin, absoluteUrl]);

  if (!logoSrc) return "";
  if (!origin) return logoSrc;
  if (preloadedImageCache.has(absoluteUrl)) {
    return preloadedImageCache.get(absoluteUrl);
  }
  if (loadedEntry.key === absoluteUrl && loadedEntry.url) {
    return loadedEntry.url;
  }
  return absoluteUrl;
}

/**
 * Forces eager/synchronous decoding on every `<img>` inside `container` and
 * waits until all images have loaded and decoded (bounded by `timeoutMs`).
 */
export async function waitForPrintImages(container, timeoutMs = 800) {
  if (!container || typeof container.querySelectorAll !== "function") return;
  const imgs = Array.from(container.querySelectorAll("img"));
  if (imgs.length === 0) return;

  const imgPromises = imgs.map(async (img) => {
    try {
      img.loading = "eager";
      img.decoding = "sync";

      const rawSrc = img.getAttribute("src") || img.src || "";
      if (
        rawSrc &&
        !rawSrc.startsWith("data:") &&
        !rawSrc.startsWith("blob:") &&
        typeof window !== "undefined"
      ) {
        const abs = resolveAbsoluteUrl(rawSrc, window.location.origin);
        const dataUrl =
          preloadedImageCache.get(abs) ||
          (await preloadImageAsDataUrl(rawSrc, window.location.origin));
        if (dataUrl && img.src !== dataUrl) {
          img.src = dataUrl;
        }
      }

      if (!img.complete) {
        await new Promise((resolve) => {
          const done = () => {
            img.removeEventListener("load", done);
            img.removeEventListener("error", done);
            resolve();
          };
          img.addEventListener("load", done, { once: true });
          img.addEventListener("error", done, { once: true });
        });
      }

      if (typeof img.decode === "function") {
        await img.decode().catch(() => {});
      }
    } catch {
      // Ignore individual image errors so printing never stalls
    }
  });

  await Promise.race([
    Promise.all(imgPromises),
    new Promise((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

/**
 * Reliable wrapper around `useReactToPrint` (v3.3.0) that prevents:
 * 1. `contentWindow` is null errors caused by premature `#printWindow` iframe removal
 *    on rapid/double clicks or before Chrome's 500ms print timer completes.
 * 2. SSR-cached empty origin in `@font-face` URLs inside `about:srcdoc` iframes.
 * 3. `react-to-print` v3.3.0's `fonts` option stalling on `FontFace.loaded` without calling `.load()`.
 * 4. Missing or partially decoded logo images inside the print iframe.
 */
export function useReliablePrint({
  contentRef,
  documentTitle = "Document",
  bodyClass = "font-bornomala",
  size = "A4 portrait",
  margin = "0mm",
  extraCss = "",
  pageStyleBuilder = null,
  onBeforePrint = null,
}) {
  const origin = useSyncExternalStore(
    emptySubscribe,
    getClientOrigin,
    getServerOrigin,
  );
  const printingRef = useRef(false);
  const safetyTimerRef = useRef(null);

  const pageStyle = useMemo(() => {
    if (typeof pageStyleBuilder === "function") {
      return pageStyleBuilder(origin);
    }
    return buildVoucherPageStyle({ size, margin, extraCss, origin });
  }, [pageStyleBuilder, size, margin, extraCss, origin]);

  const releaseLock = useCallback(() => {
    printingRef.current = false;
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const handleBeforePrint = useCallback(async () => {
    await Promise.allSettled([
      preloadVoucherFonts(),
      waitForPrintImages(contentRef?.current, 800),
      typeof onBeforePrint === "function" ? onBeforePrint() : Promise.resolve(),
    ]);
  }, [contentRef, onBeforePrint]);

  const rawPrint = useReactToPrint({
    contentRef,
    documentTitle,
    bodyClass,
    pageStyle,
    preserveAfterPrint: true,
    onBeforePrint: handleBeforePrint,
    onAfterPrint: releaseLock,
    onPrintError: (_location, err) => {
      releaseLock();
      console.error("Print error:", err);
    },
  });

  return useCallback(() => {
    if (printingRef.current) return;
    if (!contentRef?.current) return;
    printingRef.current = true;
    safetyTimerRef.current = setTimeout(releaseLock, 4000);
    rawPrint();
  }, [contentRef, rawPrint, releaseLock]);
}

export function resolveVoucherParty(tx, parsePayerName) {
  const isIncome = tx?.type !== "expense";
  const isStudent =
    tx?.payerType === "student" ||
    Boolean(tx?.studentId) ||
    Boolean(tx?.studentName) ||
    Boolean(tx?.payerName && tx.payerName.includes(" / "));

  const parsed = parsePayerName
    ? parsePayerName(tx?.payerName)
    : {
        donorName: tx?.donorName || tx?.payerName || "N/A",
        studentId: tx?.studentId || "",
      };

  const displayName = isStudent
    ? tx?.studentName || parsed.donorName || "N/A"
    : tx?.donorName || parsed.donorName || "N/A";

  const subInfo = isStudent
    ? `${tx?.studentId || parsed.studentId || "N/A"} (${tx?.className || "N/A"})`
    : "দাতা / অনুদানকারী";

  return {
    isIncome,
    isStudent,
    parsed,
    displayName,
    subInfo,
  };
}

export function VoucherHeader({
  showRightLogo = false,
  showContactRow = false,
  bannerClassName = "w-auto object-fill mx-auto max-h-45",
  className = "flex items-center justify-between gap-2 border-b-2 border-gold-accent pb-2",
}) {
  const resolvedLogoSrc = usePreloadedLogoDataUrl(siteConfig.assets?.logo);
  const resolvedBannerSrc = usePreloadedLogoDataUrl(siteConfig.assets?.banner);

  return (
    <div className={className}>
      <div className="rounded-lg px-1.5 py-1 flex-shrink-0 flex items-center justify-center bg-white border border-gold-accent">
        {resolvedLogoSrc && (
          <Image
            src={resolvedLogoSrc}
            alt={`${siteConfig.name.short} Logo`}
            width={180}
            height={128}
            unoptimized
            className="h-9 w-auto object-contain"
          />
        )}
      </div>

      <div className="flex-1 text-center min-w-0 px-1">
        <div className="w-full flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvedBannerSrc}
            alt={`${siteConfig.name.short} Banner`}
            width={280}
            height={40}
            loading="eager"
            decoding="sync"
            className={bannerClassName}
          />
        </div>
        <p className="text-[9px] text-slate-600 font-semibold mt-0.5">
          {siteConfig.address.bn}
        </p>
        {showContactRow && (
          <div className="flex items-center justify-center gap-2 text-[8.5px] text-emerald-800 font-medium">
            <span className="flex items-center gap-0.5">
              <MdInstallMobile className="text-[10px] shrink-0" /> {siteConfig.contacts.phone}
            </span>
            <span className="text-slate-300">|</span>
            <span className="flex items-center gap-0.5">
              <MdEmail className="text-[10px] shrink-0" /> {siteConfig.contacts.email}
            </span>
          </div>
        )}
      </div>

      {showRightLogo && (
        <div className="rounded-lg px-1.5 py-1 flex-shrink-0 flex items-center justify-center bg-white border border-gold-accent">
          {resolvedLogoSrc && (
            <Image
              src={resolvedLogoSrc}
              alt={`${siteConfig.name.short} Logo`}
              width={180}
              height={128}
              unoptimized
              className="h-9 w-auto object-contain"
            />
          )}
        </div>
      )}
    </div>
  );
}
