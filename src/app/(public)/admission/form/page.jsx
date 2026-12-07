import ClientPage from "./ClientPage";
import { getSiteMetadata } from "@/config/siteConfig";
import { expressGet } from "@/lib/expressApi";

<<<<<<< HEAD
export const metadata = getSiteMetadata({ title: "অনলাইন ভর্তি ফরম | Admission Form" });
export default async function Page({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const [settings] = await Promise.all([
    expressGet("/api/admission-settings", { revalidate: 60, tags: ["admission-settings"], fallback: null }),
  ]);
=======
import React, { useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import AdmissionFormPage1 from "@/components/shared/admission/AdmissionFormPage1";
import AdmissionFormPage2 from "@/components/shared/admission/AdmissionFormPage2";
import AdmissionFormPage3 from "@/components/shared/admission/AdmissionFormPage3";


export default function AdmissionFormPage() {
  const [formData, setFormData] = useState({
    sessionYear: "২০২৬",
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
    currentAddress: { house: "", road: "", village: "", postOffice: "", thana: "", district: "" },
    permanentAddress: { house: "", road: "", village: "", postOffice: "", thana: "", district: "" },
    referenceName: "",
    referenceMobile: "",
    divisionPreHifz: { active: false, type: "", class: "" },
    divisionHifz: { active: false, type: "", class: "" },
    divisionAcademy: { active: false, type: "", class: "" },
    // divisionArabicCourse: { active: false, type: "", class: "" },
    previousInstitutionName: "",          // ১. পূর্বে অধ্যয়নরত প্রতিষ্ঠানের নাম
    previousInstitutionAddress: "",       // ২. ঠিকানা
    previousInstitutionPrincipalMobile: "", // ৩. প্রিন্সিপালের মোবাইল
    reasonForLeaving: "",                 // ৪. পূর্ব প্রতিষ্ঠান ছাড়ার কারণ
    previousClass: "",                    // ৫. অধ্যয়নকৃত শ্রেণি
    transferCertificateNo: "",            // ৬. ছাড়পত্র নং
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
    // studentSignatureDate: "",
    attachments: {

      citizenshipCertificate: "",
      birthCertificate: "",
      guardianNid: "",
      academicTranscript: "",

      boardRegCard: "",
      orphanCertificate: "",
    },

    // officeSection
    officeUse: {
      markTilawat: "",
      markArabic: "",
      markEnglish: "",
      markMath: "",
      markOthers: "",
      totalMarks: 0,
      recommendedClass: "",
      rollNumber: "",
      monthlyFee: "",
      feeCategory: "",
      examinerId1: "",
      examinerId2: "",
      examinerId3: "",
      receiptNo: "",
    }
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  // ইনপুট ফিল্ড থেকে নেস্টেড অবজেক্ট ও সাধারণ ফিল্ডের সঠিক ডাটা পাসিং নিশ্চিত করার হ্যান্ডলার
  const handleChange = (e, section = null) => {
    const { name, value, type, checked } = e.target;
    const inputValue = type === "checkbox" ? checked : value;

    if (section) {
      setFormData((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          [name]: inputValue
        }
      }));
      return;
    }

    if (name.includes(".")) {
      const [outerKey, innerKey] = name.split(".");
      setFormData((prev) => ({
        ...prev,
        [outerKey]: {
          ...prev[outerKey],
          [innerKey]: inputValue
        }
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: inputValue
      }));
    }
  };

  // চেকবক্স এবং ম্যানুয়াল স্টেট পরিবর্তনের জন্য ডেডিকেটেড হ্যান্ডলার
  const handleCheckboxChange = (section, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_SERVER_API}/api/admissions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(data.message + " আলহামদুলিল্লাহ্‌!");
      } else {
        toast.error("❌ দুঃখিত: " + data.message);
      }
    } catch (error) {
      console.error("সার্ভারে ডাটা পাঠাতে সমস্যা হয়েছে:", error);
      toast.error("❌ সার্ভারের সাথে যোগাযোগ করা যাচ্ছে না। অনুগ্রহ করে আপনার ইন্টারনেট কানেকশন বা সার্ভার চেক করুন।");
    } finally {
      setIsSubmitting(false);
    }
  };
>>>>>>> f427392558fbc0b979c0cc5273e6665e10bc8152

  return (
    <ClientPage
      initialData={{ settings }}
      initialSearchParams={resolvedSearchParams}
    />
  );
}
