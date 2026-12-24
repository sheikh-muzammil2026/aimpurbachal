import React from "react";
import Image from "next/image";
import siteConfig from "@/config/siteConfig";

const PRINCIPAL_SIGNATURE_INK_CLASS =
  "object-contain mix-blend-multiply contrast-[800%] brightness-[80%] grayscale -rotate-45";

const PRINCIPAL_VARIANT_STYLES = {
  certificate: {
    sm: { box: "h-[32px]", img: "max-h-[30px]" },
    md: { box: "h-[36px]", img: "max-h-[34px]" },
    lg: { box: "h-[44px]", img: "max-h-[40px]" },
  },
  web: {
    sm: { box: "h-9 sm:h-10 px-1", img: "max-h-8 sm:max-h-9" },
    md: { box: "h-11 sm:h-12 px-1.5", img: "max-h-10 sm:max-h-11" },
    lg: { box: "h-13 sm:h-14 px-2", img: "max-h-12 sm:max-h-13" },
  },
};

export function PrincipalSignature({
  src,
  alt = "Principal Signature",
  variant = "certificate",
  size = "md",
  showUnderline = false,
  label,
  subLabel,
  className = "",
  imgClassName = "",
  priority = false,
}) {
  const resolvedSrc = src || siteConfig.assets.principalSignature;
  const variantScale =
    PRINCIPAL_VARIANT_STYLES[variant] || PRINCIPAL_VARIANT_STYLES.certificate;
  const sizing = variantScale[size] || variantScale.md;
  const isWeb = variant === "web";

  if (!resolvedSrc) return null;

  return (
    <div
      className={`inline-flex flex-col items-center ${className}`.trim()}
      style={
        isWeb
          ? undefined
          : {
              printColorAdjust: "exact",
              WebkitPrintColorAdjust: "exact",
            }
      }
    >
      <div
        className={`relative flex items-center justify-center ${sizing.box}`}
      >
        <Image
          src={resolvedSrc}
          alt={alt}
          width={120}
          height={48}
          unoptimized
          priority={priority}
          className={`signature-principal ${sizing.img} w-auto mx-auto select-none pointer-events-none ${PRINCIPAL_SIGNATURE_INK_CLASS} ${
            isWeb ? "dark:invert dark:mix-blend-screen" : ""
          } ${imgClassName}`.trim()}
          style={
            isWeb
              ? undefined
              : {
                  printColorAdjust: "exact",
                  WebkitPrintColorAdjust: "exact",
                }
          }
        />
      </div>

      {showUnderline && (
        <div className="w-28 sm:w-36 border-b border-slate-800 dark:border-border-soft mt-0.5 mb-1" />
      )}

      {label && (
        <span className="text-[9.5px] sm:text-xs font-bold text-slate-800 dark:text-text-body block leading-tight">
          {label}
        </span>
      )}

      {subLabel && (
        <span className="text-[8.5px] sm:text-[11px] font-semibold text-slate-600 dark:text-text-muted block leading-tight">
          {subLabel}
        </span>
      )}
    </div>
  );
}

export default function PrintSignatures({
  variant = "compact",
  controllerSignatureSrc = siteConfig.assets.controllerSignature,
  principalSignatureSrc = siteConfig.assets.principalSignature,
  controllerLabel = "পরীক্ষা নিয়ন্ত্রকের স্বাক্ষর",
  principalLabel = "প্রিন্সিপালের স্বাক্ষর",
  principalTopClass = "-top-1",
  className,
}) {
  if (variant === "large") {
    return (
      <div
        className={
          className || "flex justify-between items-end px-4 sm:px-12 mb-6"
        }
      >
        <div className="text-center flex flex-col items-center">
          <div className="relative w-28 sm:w-36 h-10 flex items-end justify-center mb-1">
            <Image
              src={controllerSignatureSrc || siteConfig.assets.controllerSignature}
              alt="Exam Controller Signature"
              width={90}
              height={34}
              priority
              className="signature-controller max-h-10 w-auto object-contain mix-blend-multiply contrast-[800%] brightness-[60%] grayscale -rotate-90 mx-auto"
            />
          </div>
          <div className="w-28 sm:w-36 border-b border-slate-800 mb-1"></div>
          <span className="text-[9.5px] sm:text-xs font-bold text-slate-800 block">
            {controllerLabel}
          </span>
        </div>

        <div className="text-center flex flex-col items-center">
          <div className="relative w-28 sm:w-36 h-10 flex items-end justify-center mb-1">
            <Image
              src={principalSignatureSrc || siteConfig.assets.principalSignature}
              alt="Principal Signature"
              width={90}
              height={34}
              priority
              className={`signature-principal max-h-10 w-auto ${PRINCIPAL_SIGNATURE_INK_CLASS} mx-auto`}
            />
          </div>
          <div className="w-28 sm:w-36 border-b border-slate-800 mb-1"></div>
          <span className="text-[9.5px] sm:text-xs font-bold text-slate-800 block">
            {principalLabel}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        className || "flex justify-between items-end my-1 px-4 flex-shrink-0"
      }
    >
      {/* পরীক্ষা নিয়ন্ত্রক এর স্বাক্ষর */}
      <div className="text-center flex flex-col items-center print:mt-auto relative">
        <div className="relative w-28 h-5">
          <Image
            src={controllerSignatureSrc || siteConfig.assets.controllerSignature}
            alt="Controller Signature"
            width={100}
            height={40}
            unoptimized
            className="absolute -top-1 right-6 h-6 w-12 object-contain mix-blend-multiply contrast-[800%] brightness-[60%] grayscale -rotate-90"
          />
        </div>
        <div className="w-28 border-b border-gray-800 mb-0.5"></div>
        <span className="text-[9.5px] font-bold text-gray-800">
          {controllerLabel}
        </span>
      </div>

      {/* প্রিন্সিপাল এর স্বাক্ষর */}
      <div className="text-center flex flex-col items-center">
        <div className="relative w-28 h-5 print:mt-auto relative">
          <Image
            src={principalSignatureSrc || siteConfig.assets.principalSignature}
            alt="Principal Signature"
            width={100}
            height={40}
            unoptimized
            className={`absolute ${principalTopClass} right-6 h-6 w-12 ${PRINCIPAL_SIGNATURE_INK_CLASS}`}
          />
        </div>
        <div className="w-28 border-b border-gray-800 mb-0.5"></div>
        <span className="text-[9.5px] font-bold text-gray-800">
          {principalLabel}
        </span>
      </div>
    </div>
  );
}
