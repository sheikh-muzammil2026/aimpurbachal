"use client";

import { useState } from "react";
import Image from "next/image";
import { Phone, Mail, Eye } from "lucide-react";

export default function StaffCard({
  staff,
  index = 0,
  onSelect,
  variant = "grid", // "grid" | "marquee"
}) {
  const [imgError, setImgError] = useState(false);
  const photo = staff.profileImage || staff.image;
  const isMarquee = variant === "marquee";

  return (
    <div
      className={`${
        isMarquee ? "w-[290px] sm:w-[330px] shrink-0" : ""
      } bg-white border border-border-soft border-l-4 border-l-accent p-5 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between hover:-translate-y-0.5 group`}
    >
      <div className={`flex items-start ${isMarquee ? "gap-3.5" : "gap-4"}`}>
        {/* অবতার / ছবি */}
        <div className="w-14 h-14 rounded-full bg-surface-tint border-2 border-primary/40 flex items-center justify-center flex-shrink-0 overflow-hidden shadow-xs relative">
          {photo && !imgError ? (
            <Image
              src={photo}
              alt={staff.fullName || staff.name || "Staff"}
              width={56}
              height={56}
              sizes="56px"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-primary flex flex-col items-center justify-center text-white select-none">
              <span className="text-xs font-bold font-shalda">স্টাফ</span>
              <span className="text-[9px] text-border-soft font-mono">
                0{index + 1}
              </span>
            </div>
          )}
        </div>

        {/* বিস্তারিত তথ্য */}
        <div className="flex-1 min-w-0">
          <div
            className={`flex items-start justify-between ${
              isMarquee ? "gap-1.5" : "gap-2"
            }`}
          >
            <h4
              className={`${
                isMarquee ? "text-sm sm:text-base" : "text-base"
              } font-bold text-primary truncate`}
              title={staff.fullName || staff.name}
            >
              {staff.fullName || staff.name}
            </h4>
            {staff.bloodGroup && (
              <span className="text-[10px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-200 flex-shrink-0">
                🩸 {staff.bloodGroup}
              </span>
            )}
          </div>

          <p className="text-xs font-semibold text-accent mt-0.5 truncate">
            {staff.designation || staff.role || "স্টাফ"}
          </p>

          {staff.staffId && (
            <p className="text-[11px] text-text-body mt-1 flex items-center gap-1">
              <span className="font-mono bg-surface-tint px-1.5 py-0.5 rounded text-[10px] text-primary border border-border-soft/50">
                {staff.staffId}
              </span>
            </p>
          )}

          {/* যোগাযোগ */}
          <div className="mt-2 space-y-1">
            {(staff.phone || staff.contact) && (
              <p className="text-[11px] text-primary font-mono flex items-center gap-1.5">
                <Phone className="w-3 h-3 text-accent shrink-0" />
                <a
                  href={`tel:${staff.phone || staff.contact}`}
                  className="hover:underline truncate"
                >
                  {staff.phone || staff.contact}
                </a>
              </p>
            )}
            {staff.email && (
              <p className="text-[11px] text-slate-500 font-mono flex items-center gap-1.5">
                <Mail className="w-3 h-3 text-accent shrink-0" />
                <a
                  href={`mailto:${staff.email}`}
                  className="hover:underline truncate"
                  title={staff.email}
                >
                  {staff.email}
                </a>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* বিস্তারিত দেখুন বাটন */}
      <div className="pt-3 mt-3 border-t border-border-soft/30">
        <button
          type="button"
          onClick={() => onSelect?.(staff)}
          className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold bg-surface-tint text-primary hover:bg-accent hover:text-white transition-colors border border-border-soft flex items-center justify-center gap-1.5 cursor-pointer ${
            isMarquee ? "shadow-2xs" : ""
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>বিস্তারিত দেখুন</span>
        </button>
      </div>
    </div>
  );
}
