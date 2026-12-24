"use client";

import { serverRequest } from "@/lib/serverActionClient";
import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import Link from "next/link";
import { useReactToPrint } from "react-to-print";
import AdmissionFormCover from "@/components/dashboard/shared/admission/AdmissionFormCover";
import AdmissionFormPage1 from "@/components/dashboard/shared/admission/AdmissionFormPage1";
import AdmissionFormPage2 from "@/components/dashboard/shared/admission/AdmissionFormPage2";
import AdmissionFormPage3 from "@/components/dashboard/shared/admission/AdmissionFormPage3";
import OfficeUseSection from "@/components/dashboard/shared/admission/OfficeUseSection";
import siteConfig from "@/config/siteConfig";

const normalizeClassName = (clsName) => {
  if (!clsName) return "";
  const name = clsName.trim();
  if (
    name === "আমপারা/কায়দা" ||
    name === "কায়দা/আমপারা" ||
    name === "কায়দা / আমপারা"
  )
    return "কায়দা/আমপারা";
  if (name === "নাযেরা" || name === "নাজেরা") return "নাজেরা";
  if (name === "অষ্টম" || name === "৮ম শ্রেণি") return "অষ্টম";
  return name;
};

const normalizeAcademyType = (type) => {
  if (!type) return "";
  const t = type.trim();
  if (t === "মাধ্যমিক (মুতাওয়াসসিতা)" || t === "মাধ্যমিক") return "মাধ্যমিক";
  return t;
};

const INITIAL_FORM_DATA = {
  sessionYear: siteConfig.academicSession.currentBn,
  status: "",
  studentId: "",
  // 1st page
  studentImage: "",
  studentNameBangla: "",
  studentNameEnglish: "",
  studentNameArabic: "",
  dateOfBirth: "",
  age: "",
  gender: "",
  birthCertificateNo: "",
  bloodGroup: "",
  weight: "",
  height: "",
  nationality: "বাংলাদেশী",
  currentAddress: {
    house: "",
    road: "",
    village: "",
    postOffice: "",
    thana: "",
    district: "",
  },
  permanentAddress: {
    house: "",
    road: "",
    village: "",
    postOffice: "",
    thana: "",
    district: "",
  },
  referenceName: "",
  referenceMobile: "",
  divisionPreHifz: { active: false, type: "", class: "" },
  divisionHifz: { active: false, type: "", class: "" },
  divisionAcademy: { active: false, type: "", class: "", academyType: "" },

  previousInstitutionName: "",
  previousInstitutionAddress: "",
  previousInstitutionPrincipalMobile: "",
  reasonForLeaving: "",
  previousClass: "",
  transferCertificateNo: "",
  leavingDate: "",

  // 2nd page
  physicalProblem: "",
  physicalProblemDetails: "",
  cleanlinessLover: "",
  foodReluctance: "",
  favFoodType: "",
  prayerHabit: "",
  sleepTime: "",
  wakeUpTime: "",
  favThing: "",
  anxietyReason: "",

  guardianImage: "",
  fatherNameBangla: "",
  fatherNameEnglish: "",
  fatherNid: "",
  fatherMobile: "",
  fatherStatus: "",
  fatherProfession: "",
  fatherEmail: "",

  motherNameBangla: "",
  motherNameEnglish: "",
  motherNid: "",
  motherMobile: "",
  motherStatus: "",
  motherProfession: "",
  motherEmail: "",

  guardianNameAbsentParents: "",
  guardianRelation: "",
  guardianNid: "",
  guardianProfession: "",
  guardianEmail: "",
  guardianMobile: "",
  guardianAnnualIncome: "",
  guardianAnnualIncomeWords: "",

  admissionReason: "",
  primaryContactMethod: "",
  infoSource: "",
  teacherName: "",
  applicantSignatureDate: "",

  // 3rd page
  attachments: {
    citizenshipCertificate: "",
    birthCertificate: "",
    guardianNid: "",
    academicTranscript: "",
    boardRegCard: "",
    orphanCertificate: "",
  },

  // officeSection (decoupled from finance)
  officeUse: {
    markTilawat: "",
    markArabic: "",
    markEnglish: "",
    markMath: "",
    markOthers: "",
    totalMarks: 0,
    recommendedClass: "",
    rollNumber: "",
    examinerId1: "",
    examinerId2: "",
    examinerId3: "",
  },
};

export default function StudentAdmissionEditor({
  id,
  apiEndpoint,
  backHref,
  backLabel,
  redirectHref,
}) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);

  useEffect(() => {
    if (!id) return;

    const fetchStudentData = async () => {
      try {
        setIsLoading(true);
        const res = await serverRequest(
          `${process.env.NEXT_PUBLIC_SERVER_API}${apiEndpoint}/${id}`
        );
        const result = await res.json();

        if (result.success && result.data) {
          const s = result.data;
          setFormData({
            ...s,
            sessionYear: s.sessionYear
              ? String(s.sessionYear).split(/[-–/]/)[0].trim()
              : siteConfig.academicSession.currentBn,
            dateOfBirth: s.dateOfBirth
              ? String(s.dateOfBirth).split("T")[0]
              : "",
            leavingDate: s.leavingDate
              ? String(s.leavingDate).split("T")[0]
              : "",
            applicantSignatureDate: s.applicantSignatureDate
              ? String(s.applicantSignatureDate).split("T")[0]
              : "",

            currentAddress: {
              house: "",
              road: "",
              village: "",
              postOffice: "",
              thana: "",
              district: "",
              ...(s.currentAddress || {}),
            },
            permanentAddress: {
              house: "",
              road: "",
              village: "",
              postOffice: "",
              thana: "",
              district: "",
              ...(s.permanentAddress || {}),
            },

            divisionPreHifz: {
              active: false,
              type: "",
              class: "",
              ...(s.divisionPreHifz || {}),
              class: normalizeClassName(s.divisionPreHifz?.class),
            },
            divisionHifz: {
              active: false,
              type: "",
              class: "",
              ...(s.divisionHifz || {}),
              class: normalizeClassName(s.divisionHifz?.class),
            },
            divisionAcademy: {
              active: false,
              type: "",
              class: "",
              academyType: "",
              ...(s.divisionAcademy || s.divisionAcademic || {}),
              academyType: normalizeAcademyType(
                s.divisionAcademy?.academyType ||
                  s.divisionAcademic?.academyType
              ),
              class: normalizeClassName(
                s.divisionAcademy?.class || s.divisionAcademic?.class
              ),
            },

            attachments: {
              citizenshipCertificate:
                s.attachments?.citizenshipCertificate || "",
              birthCertificate: s.attachments?.birthCertificate || "",
              guardianNid: s.attachments?.guardianNid || "",
              academicTranscript: s.attachments?.academicTranscript || "",
              boardRegCard: s.attachments?.boardRegCard || "",
              orphanCertificate: s.attachments?.orphanCertificate || "",
            },

            officeUse: {
              markTilawat: "",
              markArabic: "",
              markEnglish: "",
              markMath: "",
              markOthers: "",
              totalMarks: 0,
              recommendedClass: "",
              rollNumber: "",
              examinerId1: "",
              examinerId2: "",
              examinerId3: "",
              ...(s.officeUse || {}),
            },
          });
        } else {
          toast.error("শিক্ষার্থীর তথ্য পাওয়া যায়নি।");
        }
      } catch (error) {
        console.error("ডাটা লোড করতে সমস্যা:", error);
        toast.error("সার্ভার থেকে তথ্য আনতে ব্যর্থ হয়েছে।");
      } finally {
        setIsLoading(false);
      }
    };

    fetchStudentData();
  }, [id, apiEndpoint]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === "checkbox" ? checked : value;

    if (name.includes(".")) {
      const [parent, child] = name.split(".");
      setFormData((prev) => ({
        ...prev,
        [parent]: {
          ...(prev[parent] || {}),
          [child]: val,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: val,
      }));
    }
  };

  const handleCheckboxChange = (e) => {
    const { name, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      attachments: {
        ...(prev.attachments || {}),
        [name]: checked,
      },
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const response = await serverRequest(
        `${process.env.NEXT_PUBLIC_SERVER_API}${apiEndpoint}/${id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        }
      );
      const data = await response.json();

      if (data.success) {
        toast.success("🎉 শিক্ষার্থীর তথ্য সফলভাবে আপডেট করা হয়েছে!");
        router.push(redirectHref || backHref);
      } else {
        toast.error(data.message || "আপডেট করা সম্ভব হয়নি।");
      }
    } catch (error) {
      console.error("আপডেট করতে সমস্যা:", error);
      toast.error("সার্ভারে সমস্যা হওয়ার কারণে তথ্য আপডেট করা যায়নি।");
    } finally {
      setIsSaving(false);
    }
  };

  const formPrintRef = useRef(null);

  const reactToPrintFn = useReactToPrint({
    contentRef: formPrintRef,
    documentTitle: `Admission-Form-${formData?.studentNameBangla || formData?.studentId || "Student"}`,
    pageStyle: `
      @media print {
        @page {
          size: A4 portrait;
          margin: 0 !important;
        }
        html, body {
          background: var(--color-surface-card) !important;
          margin: 0 !important;
          padding: 0 !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          font-family: var(--font-family-bn) !important;
        }
        .page-break-after {
          page-break-after: always !important;
          break-after: page !important;
        }
      }
    `,
  });

  if (isLoading) {
    return (
      <div className="text-center p-12 text-sm font-bold text-emerald-900">
        ⏳ শিক্ষার্থীর তথ্য লোড হচ্ছে...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-4 sm:py-10 px-2 sm:px-4 flex flex-col items-center justify-center font-sans antialiased print:bg-white print:py-0 print:px-0">
      <div className="w-full max-w-[8.27in] flex justify-between items-center mb-4 print:hidden px-2">
        <Link
          href={backHref}
          className="text-xs sm:text-sm font-bold text-emerald-800 hover:underline flex items-center gap-1"
        >
          {backLabel}
        </Link>
        <button
          type="button"
          onClick={() => reactToPrintFn()}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-lg shadow-sm transition-all cursor-pointer"
        >
          🖨️ প্রিন্ট / PDF সেভ করুন
        </button>
      </div>

      <form
        ref={formPrintRef}
        onSubmit={handleFormSubmit}
        className="w-full md:w-[8.27in] max-w-full bg-white shadow-2xl rounded-sm print:shadow-none print:rounded-none flex flex-col gap-12 print:gap-0"
      >
        <AdmissionFormCover formData={formData} handleChange={handleChange} />
        <div
          className="hidden print:block page-break-after"
          style={{ pageBreakAfter: "always" }}
        />

        <AdmissionFormPage1 formData={formData} handleChange={handleChange} />
        <div
          className="hidden print:block page-break-after"
          style={{ pageBreakAfter: "always" }}
        />

        <AdmissionFormPage2 formData={formData} handleChange={handleChange} />
        <div
          className="hidden print:block page-break-after"
          style={{ pageBreakAfter: "always" }}
        />

        <AdmissionFormPage3
          formData={formData}
          handleChange={handleChange}
          handleCheckboxChange={handleCheckboxChange}
        />
        <div
          className="hidden print:block page-break-after"
          style={{ pageBreakAfter: "always" }}
        />

        <OfficeUseSection
          formData={formData}
          handleChange={handleChange}
          handleCheckboxChange={handleCheckboxChange}
        />

        <div className="p-4 sm:p-8 bg-gray-50 border-t border-gray-200 text-right print:hidden rounded-b-sm w-full">
          <button
            type="submit"
            disabled={isSaving}
            className={`bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base sm:text-lg px-8 sm:px-10 py-3 sm:py-3.5 rounded-lg shadow-md transition-all duration-150 active:scale-95 w-full sm:w-auto ${
              isSaving ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {isSaving ? "সংরক্ষণ হচ্ছে, অপেক্ষা করুন..." : "আপডেট সেভ করুন"}
          </button>
        </div>
      </form>
    </div>
  );
}
