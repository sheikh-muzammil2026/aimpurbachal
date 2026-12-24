"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import Link from "next/link";
import { KeyRound } from "lucide-react";

function extractAdmissionList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return null;
}

export default function AdminAdmissionDashboard({ initialData = {} }) {
  const initialList = extractAdmissionList(initialData?.admissions);
  const [admissionRequests, setAdmissionRequests] = useState(
    () => initialList || [],
  );
  const [isLoading, setIsLoading] = useState(() => initialList === null);
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    if (initialList !== null) return;
    let active = true;
    serverRequest(`${process.env.NEXT_PUBLIC_SERVER_API}/api/admissions`)
      .then((res) => res.json())
      .then((dataApps) => {
        if (active && dataApps?.success && Array.isArray(dataApps.data)) {
          setAdmissionRequests(dataApps.data);
        }
      })
      .catch((error) => {
        console.error("ডাটা লোড করতে সমস্যা:", error);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialList]);

  // স্ট্যাটাস পরিবর্তনের হ্যান্ডলার (PATCH)
  const updateStatus = async (id, newStatus) => {
    try {
      const response = await serverRequest(
        `${process.env.NEXT_PUBLIC_SERVER_API}/api/admissions/${id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus }),
        },
      );
      const data = await response.json();

      if (data.success) {
        toast.success(
          newStatus === "Approved" && data.studentId
            ? `আবেদন অনুমোদিত হয়েছে! Default Login ID & Password: ${data.studentId}`
            : data.message || `ফরমটি সফলভাবে ${newStatus} করা হয়েছে!`,
        );
        setAdmissionRequests((prev) =>
          prev.map((req) =>
            (req._id?.$oid || req._id) === id
              ? {
                  ...req,
                  status: newStatus,
                  studentId: data.studentId || req.studentId,
                }
              : req,
          ),
        );
        setActionMessage(data.message);
        setTimeout(() => setActionMessage(""), 6000);
      }
    } catch (error) {
      toast.error("স্ট্যাটাস আপডেট করা যায়নি।");
    }
  };

  // আবেদনপত্র চিরতরে মুছে ফেলার হ্যান্ডলার (DELETE API)
  const deleteAdmissionRequest = async (id) => {
    if (
      confirm(
        "আপনি কি নিশ্চিত যে এই ভর্তি আবেদনপত্রটি চিরতরে মুছে ফেলতে চান?",
      )
    ) {
      try {
        const response = await serverRequest(
          `${process.env.NEXT_PUBLIC_SERVER_API}/api/admissions/${id}`,
          {
            method: "DELETE",
          },
        );
        const data = await response.json();

        if (data.success) {
          setAdmissionRequests((prev) =>
            prev.filter((req) => (req._id?.$oid || req._id) !== id),
          );
          setActionMessage(
            data.message || "আবেদনটি সফলভাবে মুছে ফেলা হয়েছে।",
          );
          setTimeout(() => setActionMessage(""), 4000);
        } else {
          toast.error(data.message || "মুছে ফেলা সম্ভব হয়নি।");
        }
      } catch (error) {
        console.error("ডিলিট করতে সমস্যা:", error);
        toast.error("সার্ভারে সমস্যা হওয়ার কারণে আবেদনটি মুছা যায়নি।");
      }
    }
  };

  if (isLoading) {
    return (
      <div className="text-center p-12 text-sm font-bold text-emerald-900">
        ⏳ ডাটা লোড হচ্ছে...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-emerald-900">
            ভর্তি আবেদনপত্র ব্যবস্থাপনা
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            জমা হওয়া অনলাইন ভর্তি আবেদনসমূহ যাচাই, অনুমোদন ও সম্পাদনা করুন।
          </p>
        </div>

        <div className="inline-flex items-center gap-2 bg-emerald-900/5 px-4 py-2 rounded-xl w-fit border border-emerald-900/10 text-xs sm:text-sm font-bold text-emerald-900">
          <span>মোট আবেদন রিকোয়েস্ট:</span>
          <span className="bg-emerald-800 text-white px-2.5 py-0.5 rounded-lg text-xs font-black">
            {admissionRequests.length}
          </span>
        </div>
      </div>

      {/* Default Student Portal Credential Policy Notice */}
      <div className="p-3.5 rounded-xl bg-surface-tint border border-border-soft/60 flex items-start gap-2.5 text-xs text-primary">
        <KeyRound className="w-4 h-4 text-accent shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="font-black">ডিফল্ট পোর্টাল লগইন নীতি (Default Login ID &amp; Password: Student ID):</strong>{" "}
          কোনো ভর্তি আবেদন অনুমোদন (Approve) করার সাথে সাথে শিক্ষার্থীর পোর্টাল অ্যাকাউন্ট স্বয়ংক্রিয়ভাবে তৈরি হবে এবং তাদের{" "}
          <strong>শিক্ষার্থী আইডি (Student ID)</strong>-ই প্রাথমিক লগইন আইডি ও ডিফল্ট পাসওয়ার্ড হিসেবে নির্ধারিত হবে।
        </p>
      </div>

      {actionMessage && (
        <div className="p-4 rounded-xl text-xs sm:text-sm font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs transition-all">
          📢 {actionMessage}
        </div>
      )}

      <div className="bg-white border border-emerald-900/10 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50/50">
          <h3 className="text-sm font-bold text-gray-700">
            জমা হওয়া অনলাইন ভর্তি ফরমের তালিকা
          </h3>
        </div>

        <div className="w-full">
          <table className="w-full text-left text-xs sm:text-sm text-gray-600 block md:table">
            <thead className="hidden md:table-header-group">
              <tr className="border-b border-gray-200 bg-emerald-900/5 text-emerald-900 font-bold">
                <th className="p-4">শিক্ষার্থী আইডি</th>
                <th className="p-4">ছাত্রের নাম</th>
                <th className="p-4">পিতার নাম &amp; মোবাইল</th>
                <th className="p-4">আবেদনকৃত বিভাগ ও শ্রেণি </th>
                <th className="p-4 text-center">স্ট্যাটাস</th>
                <th className="p-4 text-right">অ্যাকশন</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 font-medium block md:table-row-group">
              {admissionRequests.length === 0 ? (
                <tr className="block md:table-row">
                  <td
                    colSpan={6}
                    className="p-8 text-center text-gray-400 text-sm block md:table-cell"
                  >
                    কোনো ভর্তি আবেদনপত্র পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                admissionRequests.map((req) => {
                  const studentIdField = req.studentId || "N/A";
                  const mongoId = req._id?.$oid || req._id;

                  const activeDivisions = [];
                  if (req.divisionPreHifz?.active)
                    activeDivisions.push("Pre-Hifz");
                  if (req.divisionHifz?.active) activeDivisions.push("Hifz");
                  if (req.divisionAcademy?.active)
                    activeDivisions.push("Academic");
                  if (req.divisionArabicCourse?.active)
                    activeDivisions.push("Arabic Course");

                  return (
                    <tr
                      key={mongoId}
                      className="hover:bg-gray-50/70 transition-colors block md:table-row p-4 md:p-0 space-y-3 md:space-y-0 border-b border-gray-100 md:border-b-0"
                    >
                      <td className="p-0 md:p-4 font-mono font-bold text-gray-900 flex justify-between md:table-cell items-center before:content-['আইডি:'] before:md:hidden before:font-sans before:text-gray-400 before:text-[11px]">
                        <span className="bg-emerald-50 text-emerald-800 md:bg-transparent px-2 py-0.5 md:p-0 rounded-sm">
                          {studentIdField}
                        </span>
                      </td>

                      <td className="p-0 md:p-4 flex justify-between md:table-cell items-start before:content-['ছাত্রের_নাম:'] before:md:hidden before:text-gray-400 before:text-[11px] before:pt-1">
                        <div className="text-right md:text-left">
                          <div className="font-bold text-gray-800">
                            {req.studentNameBangla}
                          </div>
                          <div className="text-[11px] text-gray-400 font-normal">
                            {req.studentNameEnglish}
                          </div>
                        </div>
                      </td>

                      <td className="p-0 md:p-4 flex justify-between md:table-cell items-start before:content-['পিতা_&_মোবাইল:'] before:md:hidden before:text-gray-400 before:text-[11px]">
                        <div className="text-right md:text-left">
                          <div>{req.fatherNameBangla}</div>
                          <div className="text-gray-400 font-mono text-[11px]">
                            {req.fatherMobile}
                          </div>
                        </div>
                      </td>

                      <td className="p-0 md:p-4 flex justify-between md:table-cell items-center before:content-['বিভাগ:'] before:md:hidden before:text-gray-400 before:text-[11px]">
                        <div className="flex flex-wrap gap-1 justify-end md:justify-start">
                          {activeDivisions.length > 0 ? (
                            activeDivisions.map((div, index) => (
                              <span
                                key={index}
                                className="bg-emerald-50 text-emerald-900 px-2 py-0.5 rounded text-[10px] font-bold border border-emerald-200/60 whitespace-nowrap"
                              >
                                {div}
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-400 text-[11px] italic">
                              কোনোটিই নয়
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-0 md:p-4 flex justify-between md:table-cell items-center md:text-center before:content-['স্ট্যাটাস:'] before:md:hidden before:text-gray-400 before:text-[11px]">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black border uppercase tracking-wider
                                        ${
                                          req.status === "Approved"
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                            : req.status === "Rejected"
                                              ? "bg-rose-50 text-rose-700 border-rose-200"
                                              : "bg-amber-50 text-amber-700 border-amber-200"
                                        }`}
                        >
                          {req.status === "Approved"
                            ? "অনুমোদিত"
                            : req.status === "Rejected"
                              ? "বাতিল"
                              : "অপেক্ষমাণ"}
                        </span>
                      </td>

                      <td className="p-0 md:p-4 pt-2 md:pt-4 flex flex-wrap gap-2 md:table-cell md:text-right md:space-x-1 sm:space-x-2 whitespace-nowrap justify-end border-t border-dashed border-gray-100 md:border-t-0">
                        <Link
                          href={`/dashboard/admin/admission/edit/${mongoId}`}
                          className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-bold px-2.5 py-1.5 rounded-lg cursor-pointer inline-block text-center flex-1 md:flex-none"
                        >
                          👁️ ভিউ &amp; এডিট
                        </Link>
                        <button
                          disabled={req.status === "Approved"}
                          onClick={() => updateStatus(mongoId, "Approved")}
                          className="bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg disabled:opacity-30 cursor-pointer flex-1 md:flex-none text-center"
                        >
                          ✓ অ্যাপ্রুভ
                        </button>
                        <button
                          disabled={req.status === "Rejected"}
                          onClick={() => updateStatus(mongoId, "Rejected")}
                          className="bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold px-2.5 py-1.5 rounded-lg disabled:opacity-30 cursor-pointer flex-1 md:flex-none text-center"
                        >
                          ✕ রিজেক্ট
                        </button>
                        <button
                          onClick={() => deleteAdmissionRequest(mongoId)}
                          className="bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg cursor-pointer flex-1 md:flex-none text-center"
                        >
                          🗑️ ডিলিট
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
