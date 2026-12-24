import React from "react";
import TeacherIdCardClient from "@/components/dashboard/teacher/TeacherIdCardClient";
import { expressGet, getServerAuthUser } from "@/lib/expressApi";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My ID Card | Teacher Dashboard",
  description: "View and print your official teacher ID card.",
};

export default async function TeacherMyIdCardPage() {
  const user = await getServerAuthUser();

  const initialResponse = user?.email
    ? await expressGet("/api/teacher/my-id-card", {
        user,
        cache: "no-store",
      })
    : {
        success: false,
        status: 401,
        message: "অননুমোদিত অনুরোধ। অনুগ্রহ করে লগইন করুন।",
      };

  return (
    <TeacherIdCardClient
      initialResponse={initialResponse}
      initialUser={user}
    />
  );
}
