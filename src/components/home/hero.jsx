"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import siteConfig from "@/config/siteConfig";
import {
  GraduationCap,
  FileCheck2,
  ArrowUpRight,
  Languages,
  MonitorPlay,
  ShieldCheck,
} from "lucide-react";

const PILLAR_ICONS = [GraduationCap, Languages, MonitorPlay, ShieldCheck];

export default function HeroSection() {
  const { language } = useLanguage();
  const isArabic = language === "ar";
  const canvasRef = useRef(null);
  const [activeCard, setActiveCard] = useState(0);

  // Pull 4 core pillars directly from siteConfig (no images used)
  const aimPillars = [
    {
      id: "faculty",
      icon: PILLAR_ICONS[0],
      titleBn:
        siteConfig.home?.highlights?.[0]?.title ||
        "বিদেশি বিশ্ববিদ্যালয় থেকে ডিগ্রিপ্রাপ্ত শিক্ষক",
      titleEn: "Foreign-Educated Faculty",
      titleAr: "خريجو الجامعات العالمية",
      subBn: "অভিজ্ঞ শিক্ষকদের মাতৃস্নেহে ধৈর্যসহকারে পাঠদান।",
      subEn: "Experienced faculty with caring mentorship.",
      subAr: "تدريس صبور بإشراف نخبة العلماء.",
    },
    {
      id: "bilingual",
      icon: PILLAR_ICONS[1],
      titleBn:
        siteConfig.home?.highlights?.[1]?.title ||
        "আরবি ও ইংরেজি ভার্সনে ক্লাস",
      titleEn: "Arabic & English Version",
      titleAr: "تعليم ثنائي اللغة",
      subBn: "দ্বিভাষিক ক্লাস ও নিয়মিত হস্তলিপি অনুশীলন।",
      subEn: "Bilingual classes & daily handwriting practice.",
      subAr: "دروس ثنائية اللغة وتمرين على الخط.",
    },
    {
      id: "digital",
      icon: PILLAR_ICONS[2],
      titleBn: "ডিজিটাল শিক্ষা ও আইটি",
      titleEn: "Smart & Digital Learning",
      titleAr: "التعليم الذكي والرقمي",
      subBn: "মাল্টিমিডিয়া ক্লাস, প্রতিদিনের রিভিশন ও কম্পিউটার প্রশিক্ষণ।",
      subEn: "Multimedia lessons, daily revision & computer training.",
      subAr: "فصول وسائط متعددة ومراجعة يومية وتدريب حاسوب.",
    },
    {
      id: "safe-campus",
      icon: PILLAR_ICONS[3],
      titleBn: "নিরাপদ ও সুশৃঙ্খল ক্যাম্পাস",
      titleEn: "Safe & Secure Campus",
      titleAr: "حرم آمن ومنضبط",
      subBn: "সিসিটিভি, নিরাপত্তা প্রহরী, আইপিএস ও নিজস্ব পরিবহন।",
      subEn: "24/7 CCTV, security guards, IPS & own transport.",
      subAr: "كاميرات مراقبة وحراسة وطاقة بديلة ونقل خاص.",
    },
  ];

  const getPillarTitle = (pillar) =>
    language === "bn"
      ? pillar.titleBn
      : language === "ar"
        ? pillar.titleAr
        : pillar.titleEn;

  const getPillarSub = (pillar) =>
    language === "bn"
      ? pillar.subBn
      : language === "ar"
        ? pillar.subAr
        : pillar.subEn;

  const institutionName =
    language === "bn"
      ? siteConfig.name.bn
      : language === "ar"
        ? siteConfig.name.ar
        : siteConfig.name.en;

  // Gently cycle active card highlight (pure UI focus, no background images)
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveCard((prev) => (prev + 1) % aimPillars.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [aimPillars.length]);

  // 3D Warp-Speed Tunnel Canvas (Matched to Madrasah Blue/Sky Palette)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let animationFrameId = null;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);
    let isMobile = window.innerWidth < 768;

    const createStreaks = (count, w, h) =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * w * 1.9,
        y: (Math.random() - 0.5) * h * 1.9,
        z: Math.random() * 1000 + 100,
        prevZ: 1000,
        isBright: Math.random() > 0.6,
      }));

    const createMotes = (count, w, h) =>
      Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 2 + 0.8,
        vy: -(Math.random() * 0.4 + 0.15),
        vx: (Math.random() - 0.5) * 0.25,
        phase: Math.random() * Math.PI * 2,
      }));

    let streaks = createStreaks(isMobile ? 40 : 120, width, height);
    let motes = createMotes(isMobile ? 12 : 34, width, height);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
      const nextIsMobile = window.innerWidth < 768;
      if (nextIsMobile !== isMobile) {
        isMobile = nextIsMobile;
        streaks = createStreaks(isMobile ? 40 : 120, width, height);
        motes = createMotes(isMobile ? 12 : 34, width, height);
      }
    };
    window.addEventListener("resize", handleResize);

    const ripples = [
      { radius: 60, maxRadius: 500, speed: 0.7 },
      { radius: 280, maxRadius: 500, speed: 0.7 },
    ];

    let shootingStar = null;
    let frameCount = 0;

    const render = () => {
      frameCount += 1;
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.44;

      // Subtle 3D Perspective Grid Floor (Desktop only)
      if (!isMobile) {
        ctx.save();
        ctx.strokeStyle = "rgba(144, 202, 249, 0.13)";
        ctx.lineWidth = 1;

        const horizonY = height * 0.64;
        for (let i = -9; i <= 9; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + i * 40, horizonY);
          ctx.lineTo(cx + i * 225, height);
          ctx.stroke();
        }
        for (let j = 1; j <= 5; j++) {
          const y = horizonY + Math.pow(j / 5, 1.7) * (height - horizonY);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Expanding Concentric Soft Sky-Blue Ripples
      for (let r = 0; r < ripples.length; r++) {
        const rp = ripples[r];
        rp.radius += rp.speed;
        if (rp.radius > rp.maxRadius) rp.radius = 40;
        const rippleAlpha = (1 - rp.radius / rp.maxRadius) * 0.2;
        ctx.beginPath();
        ctx.arc(cx, cy, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(144, 202, 249, ${rippleAlpha})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // 3D Warp-Speed Light Streaks
      for (let i = 0; i < streaks.length; i++) {
        const s = streaks[i];
        s.prevZ = s.z;
        s.z -= 5.8;

        if (s.z <= 10) {
          s.x = (Math.random() - 0.5) * width * 1.9;
          s.y = (Math.random() - 0.5) * height * 1.9;
          s.z = 1000;
          s.prevZ = 1000;
        }

        const sx = cx + (s.x / s.z) * 380;
        const sy = cy + (s.y / s.z) * 380;
        const px = cx + (s.x / s.prevZ) * 380;
        const py = cy + (s.y / s.prevZ) * 380;

        const alpha = Math.min(1, (1000 - s.z) / 700);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.strokeStyle = s.isBright
          ? `rgba(144, 202, 249, ${alpha * 0.72})`
          : `rgba(255, 255, 255, ${alpha * 0.35})`;
        ctx.lineWidth = s.isBright ? 1.8 : 1.1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(sx, sy, s.isBright ? 1.7 : 1, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(227, 242, 253, ${alpha})`;
        ctx.fill();
      }

      // Floating Soft Light Motes
      for (let m = 0; m < motes.length; m++) {
        const pt = motes[m];
        pt.y += pt.vy;
        pt.x += pt.vx + Math.sin(frameCount * 0.02 + pt.phase) * 0.18;
        if (pt.y < -10) {
          pt.y = height + 10;
          pt.x = Math.random() * width;
        }
        const twinkle = 0.35 + 0.45 * Math.sin(frameCount * 0.04 + pt.phase);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(144, 202, 249, ${twinkle})`;
        ctx.fill();
      }

      // Occasional Shooting Star
      if (!shootingStar && frameCount % 260 === 0) {
        shootingStar = {
          x: Math.random() * width * 0.6,
          y: Math.random() * height * 0.22 + 20,
          vx: 8.5,
          vy: 3,
          life: 1,
        };
      }
      if (shootingStar) {
        ctx.save();
        const grad = ctx.createLinearGradient(
          shootingStar.x,
          shootingStar.y,
          shootingStar.x - shootingStar.vx * 12,
          shootingStar.y - shootingStar.vy * 12
        );
        grad.addColorStop(0, `rgba(255, 255, 255, ${shootingStar.life})`);
        grad.addColorStop(1, "rgba(144, 202, 249, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(shootingStar.x, shootingStar.y);
        ctx.lineTo(
          shootingStar.x - shootingStar.vx * 12,
          shootingStar.y - shootingStar.vy * 12
        );
        ctx.stroke();
        ctx.restore();

        shootingStar.x += shootingStar.vx;
        shootingStar.y += shootingStar.vy;
        shootingStar.life -= 0.022;
        if (shootingStar.life <= 0) shootingStar = null;
      }

      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <section
      dir={isArabic ? "rtl" : "ltr"}
      className="relative min-h-screen xl:min-h-[840px] w-full overflow-hidden -mt-[104px] sm:-mt-[112px] bg-[#040e1a] text-white font-bornomala flex flex-col justify-between select-none"
    >
      {/* 3D Orbital & Sacred Geometry Styles */}
      <style jsx>{`
        .perspective-stage {
          perspective: 1400px;
        }
        @keyframes holoPortalFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-7px); }
        }
        @keyframes saturnRingSpin {
          0% { transform: rotateX(75deg) rotateY(-12deg) rotateZ(0deg); }
          100% { transform: rotateX(75deg) rotateY(-12deg) rotateZ(360deg); }
        }
        @keyframes saturnRingCounter {
          0% { transform: rotateX(75deg) rotateY(12deg) rotateZ(360deg); }
          100% { transform: rotateX(75deg) rotateY(12deg) rotateZ(0deg); }
        }
        @keyframes sacredStarSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes sacredStarReverse {
          0% { transform: rotate(360deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes beamPulse {
          0%, 100% { opacity: 0.3; transform: scaleY(0.96); }
          50% { opacity: 0.65; transform: scaleY(1.05); }
        }
        .anim-holo-float { animation: holoPortalFloat 6.5s ease-in-out infinite; }
        .anim-saturn-cw { animation: saturnRingSpin 16s linear infinite; }
        .anim-saturn-ccw { animation: saturnRingCounter 22s linear infinite; }
        .anim-star-cw { animation: sacredStarSpin 48s linear infinite; }
        .anim-star-ccw { animation: sacredStarReverse 36s linear infinite; }
        .anim-beam { animation: beamPulse 4s ease-in-out infinite; }
      `}</style>

      {/* Pure Animated Deep Navy Gradient Backdrop (No Background Images) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(14, 58, 108, 0.55) 0%, rgba(7, 25, 48, 0.92) 48%, rgba(4, 13, 26, 1) 100%)",
        }}
      />

      {/* Live 3D Warp-Speed Tunnel Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] w-full h-full"
      />

      {/* Soft Core Glow Behind Title */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[44%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-[1] h-[520px] w-[520px] rounded-full bg-accent/20 blur-[90px] md:blur-[150px] animate-pulse"
      />

      {/* CENTER SECTION: Starts cleanly from Bismillah */}
      <div className="relative z-10 perspective-stage site-container flex-1 flex flex-col items-center justify-center pt-32 sm:pt-40 pb-10 sm:pb-14 text-center">
        {/* 8-Point Sacred Geometric Star Aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-[320px] sm:w-[460px] h-[320px] sm:h-[460px] opacity-25"
        >
          <div className="anim-star-cw absolute inset-4 rounded-full border border-sky-300/60" />
          <div
            className="anim-star-ccw absolute inset-4 rounded-3xl border border-accent/60"
            style={{ transform: "rotate(45deg)" }}
          />
        </div>

        {/* 3D Saturn-Style Orbital Energy Rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-[360px] sm:w-[700px] h-[360px] sm:h-[700px] rounded-full border-[2px] border-sky-300/45 shadow-[0_0_35px_rgba(144,202,249,0.28)] anim-saturn-cw"
        >
          <span className="absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_18px_5px_rgba(144,202,249,0.9)]" />
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-accent shadow-[0_0_14px_4px_rgba(144,202,249,0.8)]" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-[300px] sm:w-[600px] h-[300px] sm:h-[600px] rounded-full border border-dashed border-sky-200/35 anim-saturn-ccw"
        />

        {/* Rising Holographic Light Beam */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 w-[280px] sm:w-[540px] h-[320px] bg-gradient-to-t from-accent/20 via-sky-300/10 to-transparent [clip-path:polygon(18%_100%,82%_100%,100%_0%,0%_0%)] blur-md anim-beam"
        />

        <div className="anim-holo-float relative z-10 flex flex-col items-center max-w-5xl">
          {/* Bismillah Header */}
          <p
            className="mb-3 text-sm sm:text-base font-bold tracking-[0.26em] text-sky-200"
            style={{ textShadow: "0 4px 16px rgba(0, 0, 0, 0.9)" }}
          >
            {siteConfig.prospectus.hero.bismillahArabic}
          </p>

          {/* LARGER, HIGH-CONTRAST Institution Title */}
          <h1
            className="text-4xl sm:text-5xl md:text-6xl lg:text-[66px] font-black tracking-tight text-white leading-[1.16]"
            style={{
              textShadow:
                "0 6px 28px rgba(0, 0, 0, 0.95), 0 0 36px rgba(144, 202, 249, 0.3)",
            }}
          >
            {institutionName}
          </h1>

          {/* Horizon Divider + CLEARER Description */}
          <div className="mt-5 flex w-full items-center justify-center gap-4 px-2">
            <span className="hidden md:block h-[1.5px] flex-1 max-w-[140px] bg-gradient-to-r from-transparent via-sky-300/70 to-white" />
            <p
              className="text-base sm:text-lg md:text-xl font-medium text-slate-100 max-w-3xl leading-relaxed"
              style={{ textShadow: "0 3px 16px rgba(0, 0, 0, 0.95)" }}
            >
              {siteConfig.description[language] || siteConfig.description.bn}
            </p>
            <span className="hidden md:block h-[1.5px] flex-1 max-w-[140px] bg-gradient-to-l from-transparent via-sky-300/70 to-white" />
          </div>

          {/* High-Contrast Action Buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href={siteConfig.admissionConfig.formRoute || "/admission/form"}
              className="relative overflow-hidden inline-flex items-center gap-2 rounded-full border border-white/40 bg-accent hover:bg-accent/90 px-7 py-3.5 text-sm sm:text-base font-extrabold text-white shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition hover:scale-[1.03] group"
            >
              <GraduationCap className="w-5 h-5" />
              <span>অনলাইন ভর্তি আবেদন</span>
              <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>

            <Link
              href="/results"
              className="inline-flex items-center gap-2 rounded-full border border-sky-200/50 bg-[#06182c]/85 hover:bg-[#0c2847] px-7 py-3.5 text-sm sm:text-base font-bold text-white backdrop-blur-md shadow-xl transition"
            >
              <FileCheck2 className="w-5 h-5 text-sky-300" />
              <span>ফলাফল দেখুন</span>
            </Link>

            <Link
              href="/about"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 hover:bg-white/20 px-6 py-3.5 text-sm sm:text-base font-bold text-white backdrop-blur-md transition"
            >
              <span>আমাদের সম্পর্কে</span>
              <ArrowUpRight className="w-4 h-4 text-sky-300" />
            </Link>
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION: 4 AIM Uniqueness Pillars from siteConfig */}
      <div className="relative z-10 site-container pb-6 sm:pb-8">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {aimPillars.map((pillar, idx) => {
            const isActive = idx === activeCard;
            const Icon = pillar.icon;

            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => setActiveCard(idx)}
                className={`group text-start relative rounded-tr-[32px] rounded-bl-[32px] rounded-tl-md rounded-br-md border px-5 py-4 backdrop-blur-md md:backdrop-blur-xl transition-all duration-300 overflow-hidden cursor-pointer flex flex-col justify-between ${isActive
                  ? "border-sky-300 bg-[#0d2a4d]/95 shadow-[0_10px_30px_rgba(14,165,233,0.22)] -translate-y-1 ring-1 ring-sky-300/40"
                  : "border-sky-200/35 bg-[#061526]/90 hover:border-sky-300/70 hover:bg-[#0a213b]/95 hover:-translate-y-0.5"
                  }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border transition-colors ${isActive
                      ? "border-sky-300/60 bg-sky-300/20 text-sky-200"
                      : "border-sky-200/25 bg-white/5 text-sky-300/90 group-hover:border-sky-300/50"
                      }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span
                    className={`font-mono text-base font-black tabular-nums ${isActive ? "text-sky-300" : "text-slate-300/80"
                      }`}
                  >
                    0{idx + 1}
                  </span>
                </div>

                <div className="mt-3">
                  <h3
                    className={`text-base sm:text-[17px] font-extrabold leading-snug transition-colors ${isActive
                      ? "text-white"
                      : "text-slate-100 group-hover:text-sky-200"
                      }`}
                  >
                    {getPillarTitle(pillar)}
                  </h3>
                  <p className="text-xs sm:text-sm font-medium text-sky-100/85 mt-1.5 leading-relaxed line-clamp-2">
                    {getPillarSub(pillar)}
                  </p>
                </div>

                {/* Clean Bottom Accent Indicator Line */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[3px] transition-all duration-300 ${isActive
                    ? "bg-sky-300 opacity-100"
                    : "bg-sky-300/40 opacity-0 group-hover:opacity-100"
                    }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}