import React from "react";
import { Globe, Mail, Phone } from "lucide-react";
import { BsWhatsapp, BsYoutube } from "react-icons/bs";
import { FaFacebook } from "react-icons/fa";
import siteConfig from "@/config/siteConfig";
import { toLocalizedDigits } from "@/lib/studentUtils";

export default function PrintSocialFooter({
  className = "pt-1 border-t border-gray-300",
  innerClassName = "flex flex-wrap justify-center items-center gap-x-1 gap-y-0.5 text-[8.5px] font-semibold text-gray-800",
  englishDigits = false,
  language = null,
  monochrome = false,
}) {
  const iconSize = "w-2.5 h-2.5 shrink-0";
  const rawPhone = siteConfig.contacts.phone[0];
  const rawWhatsapp = siteConfig.contacts.whatsapp || siteConfig.contacts.primaryPhone;
  const phone = language
    ? toLocalizedDigits(rawPhone, language)
    : englishDigits
      ? rawPhone
      : siteConfig.contacts.phoneBn[0];
  const whatsapp = language
    ? toLocalizedDigits(rawWhatsapp, language)
    : englishDigits
      ? rawWhatsapp
      : siteConfig.contacts.whatsappBn || siteConfig.contacts.primaryPhoneBn;

  return (
    <div className={className}>
      <div className={innerClassName}>
        <span className="flex items-center gap-0.5">
          <Phone className={`${iconSize} ${monochrome ? "text-black" : "text-gray-700"}`} />
          {phone}
        </span>

        <span className="flex items-center gap-0.5">
          <BsWhatsapp className={`${iconSize} ${monochrome ? "text-black" : "text-green-600"}`} />
          {whatsapp}
        </span>

        <span className="flex items-center gap-0.5">
          <Globe className={`${iconSize} ${monochrome ? "text-black" : "text-blue-500"}`} />
          {siteConfig.contacts.domain}
        </span>

        <span className="flex items-center gap-0.5">
          <Mail className={`${iconSize} ${monochrome ? "text-black" : "text-red-500"}`} />
          {siteConfig.contacts.email}
        </span>

        <span className="flex items-center gap-0.5">
          <FaFacebook className={`${iconSize} ${monochrome ? "text-black" : "text-blue-600"}`} />
          {siteConfig.socials.facebookHandle}
        </span>

        <span className="flex items-center gap-0.5">
          <BsYoutube className={`${iconSize} ${monochrome ? "text-black" : "text-red-600"}`} />
          {siteConfig.socials.youtubeHandle}
        </span>
      </div>
    </div>
  );
}
