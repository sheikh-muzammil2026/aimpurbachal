import React from "react";
import siteConfig from "@/config/siteConfig";
import VerifyManualClient from "@/components/public/verify/VerifyManualClient";

export const metadata = {
  title: "Document & ID Verification",
  description: `Verify official ID cards, certificates, admit cards, and receipts issued by ${siteConfig.name.en}.`,
};

export default function VerifyIndexPage() {
  return <VerifyManualClient />;
}
