"use client";

import React, { useMemo } from "react";
import NoticeList from "@/components/public/notices/NoticeList";

export default function NoticesPage({ initialData = {} }) {
  const data = useMemo(() => {
    const noticesPayload = initialData?.notices;
    const rawList = Array.isArray(noticesPayload?.notices)
      ? noticesPayload.notices
      : Array.isArray(noticesPayload?.data)
        ? noticesPayload.data
        : [];

    if (rawList.length === 0) return null;

    const formattedList = rawList.map((n) => ({
      id: n._id,
      type: n.category || "general",
      title: n.title,
      description: n.description,
      date: n.publishDate
        ? new Date(n.publishDate).toLocaleDateString("bn-BD")
        : "তারিখ বিহীন",
      size: n.attachmentUrl ? "ডকুমেন্ট ফাইল" : "টেক্সট নোটিশ",
      attachmentUrl: n.attachmentUrl,
      priority: n.priority,
    }));

    return {
      title: "মাদরাসা নোটিশ বোর্ড",
      subtitle: "গুরুত্বপূর্ণ ঘোষণা, ভর্তি, পরীক্ষা ও ছুটি সংক্রান্ত সর্বশেষ আপডেট",
      categories: [
        { id: "all", label: "সকল নোটিশ" },
        { id: "exam", label: "পরীক্ষা সংক্রান্ত" },
        { id: "holiday", label: "ছুটির নোটিশ" },
        { id: "admission", label: "ভর্তি সংক্রান্ত" },
        { id: "general", label: "সাধারণ" },
        { id: "urgent", label: "জরুরি ঘোষণা" },
      ],
      list: formattedList,
    };
  }, [initialData]);

  return (
    <div className="page-wrapper">
      <NoticeList data={data} />
    </div>
  );
}
