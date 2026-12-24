import React from "react";
import siteConfig from "@/config/siteConfig";
import VerifyResultClient from "@/components/public/verify/VerifyResultClient";

export const metadata = {
  title: "Official Digital Verification",
  description: `Official digital authenticity verification portal for ${siteConfig.name.en}.`,
};

export default async function VerifyDocumentPage({ params }) {
  const { type, code } = await params;
  return <VerifyResultClient type={type} code={code} />;
}
