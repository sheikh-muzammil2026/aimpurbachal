/* eslint-disable @next/next/no-img-element */
"use client";

import { serverRequest } from "@/lib/serverActionClient";
import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import StudentFilterBar from "@/components/dashboard/admin/students/StudentFilterBar";
import {
    getStudentClassDetails,
    compareStudentsByClassAndRoll,
    SESSION_YEARS,
    toLocalizedDigits,
} from "@/lib/studentUtils";
import siteConfig from "@/config/siteConfig";
import { useLanguage } from "@/context/LanguageContext";
import { localizeClassName, localizeExamName } from "@/lib/resultCalculations";

export const FALLBACK_AVATAR_DATA_URI =
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' fill='%2394a3b8'><circle cx='50' cy='36' r='20'/><path d='M20 86c0-16.5 13.5-30 30-30s30 13.5 30 30z'/></svg>";

export const isValidImageUrl = (url) => {
    if (!url || typeof url !== "string") return false;
    const trimmed = url.trim();
    if (
        !trimmed ||
        trimmed === "null" ||
        trimmed === "undefined" ||
        trimmed === "[object Object]"
    ) {
        return false;
    }
    return /^(https?:\/\/|\/|data:image\/)/i.test(trimmed);
};

export const getStudentPhoto = (student) => {
    if (!student) return "";
    return (
        student.studentImage ||
        student.profilePhoto ||
        student.photoUrl ||
        student.profileImage ||
        student.image ||
        student.avatar ||
        ""
    );
};

const API_BASE_URL = (
    process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:8000"
).replace(/\/$/, "");

const STANDARD_HALLS = [
    { id: "1", key: "examResults.seatPlan.hall1Short" },
    { id: "2", key: "examResults.seatPlan.hall2Short" },
    { id: "3", key: "examResults.seatPlan.hall3Short" },
    { id: "4", key: "examResults.seatPlan.hall4Short" },
];

const HALL_CAPACITIES = {
    "1": 16,
    "2": 16,
    "3": 16,
    "4": 44,
};

const bnToEnDigits = (str) => {
    if (!str && str !== 0) return "";
    const bnDigits = { "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4", "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9" };
    return String(str).replace(/[০-৯]/g, (d) => bnDigits[d] || d);
};

export default function AllStudentsPage() {
    const { t, language, dir } = useLanguage();
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // পরীক্ষার তথ্য স্টেট
    const [examName, setExamName] = useState("২য় সাময়িক পরীক্ষা");
    const [examList, setExamList] = useState([
        "১ম সাময়িক পরীক্ষা",
        "২য় সাময়িক পরীক্ষা",
        "বার্ষিক পরীক্ষা",
    ]);

    // ভিউ মোড: 'seatPlan' = সিট প্ল্যান ইনপুট/টেবিল, 'seatPlanPreview' = সিট প্ল্যান প্রিভিউ ও প্রিন্ট
    const [viewMode, setViewMode] = useState("seatPlan");

    // সিট প্ল্যান এডিটিং এর জন্য লোকাল স্টেট
    const [seatData, setSeatData] = useState({}); // { studentId: { hallNo: '', benchNo: '', seatNo: '' } }
    const [savingId, setSavingId] = useState(null);
    const [isSavingAll, setIsSavingAll] = useState(false);

    // ফিল্টারিং স্টেটসমূহ
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedSession, setSelectedSession] = useState("all");
    const [selectedDivision, setSelectedDivision] = useState("all"); // preHifz, hifz, academy
    const [selectedAcademyType, setSelectedAcademyType] = useState("all");
    const [selectedClass, setSelectedClass] = useState("all");

    // পরীক্ষার তালিকা লাইভ লোড করা
    useEffect(() => {
        let isMounted = true;
        const fetchExams = async () => {
            try {
                const res = await serverRequest(`${process.env.NEXT_PUBLIC_SERVER_API}/api/admit-cards/exams`, {
                    cache: "no-store",
                });
                if (!res.ok) return;
                const data = await res.json();
                if (isMounted && data?.success && Array.isArray(data.data) && data.data.length > 0) {
                    setExamList(data.data);
                    setExamName(data.data[0]);
                }
            } catch (err) {
                console.warn("Could not fetch exam list on seat-entry, using defaults:", err);
            }
        };
        fetchExams();
        return () => {
            isMounted = false;
        };
    }, []);

    const fetchStudents = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            const response = await serverRequest(
                `${API_BASE_URL}/api/students?status=Approved&activity=active&limit=1000`,
                { cache: "no-store", headers: { "Cache-Control": "no-cache" } }
            );
            const result = response.ok ? await response.json() : null;

            if (result && result.success) {
                // শ্রেণি অনুযায়ী (Play -> Hifz) এবং শ্রেণিভেদে রোল নম্বর অনুযায়ী সর্টিং
                const studentList = (result.data || []).sort(compareStudentsByClassAndRoll);
                setStudents(studentList);

                // সিট প্ল্যানের প্রাথমিক ডাটা সেটআপ (যদি ডাটাবেজে আগে থেকে hallNo, benchNo & seatNo থাকে)
                const initialSeatMap = {};
                studentList.forEach((s) => {
                    const id = s._id?.$oid || s._id;
                    initialSeatMap[id] = {
                        hallNo: s.seatPlan?.hallNo || s.hallNo || "",
                        benchNo: s.seatPlan?.benchNo || s.benchNo || "",
                        seatNo: s.seatPlan?.seatNo || s.seatNo || ""
                    };
                });
                setSeatData(initialSeatMap);
            } else {
                setError(
                    result?.message
                        ? { type: "raw", value: result.message }
                        : { type: "key", value: "examResults.results.studentsLoadError" }
                );
            }
        } catch (err) {
            console.error("Error fetching students:", err);
            setError({ type: "key", value: "examResults.common.serverConnectionError" });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchStudents();
        }, 0);
        return () => clearTimeout(timer);
    }, [fetchStudents]);

    // লোড হওয়া শিক্ষার্থীদের আসন অনুযায়ী প্রতিটি হলের বুকড সিটের ম্যাপিং: { [hallNo]: { [seatNo]: occupantInfo } }
    const bookedSeatsMap = useMemo(() => {
        const map = {};
        students.forEach((s) => {
            const sId = s._id?.$oid || s._id;
            const current = seatData[sId];
            const h = String(current?.hallNo || s.seatPlan?.hallNo || s.hallNo || "").trim();
            const cleanH = bnToEnDigits(h).replace(/\D/g, "");
            const seat = String(current?.seatNo || s.seatPlan?.seatNo || s.seatNo || "").trim();
            const cleanS = bnToEnDigits(seat).replace(/\D/g, "");
            if (cleanH && cleanS) {
                if (!map[cleanH]) map[cleanH] = {};
                const details = getStudentClassDetails(s);
                map[cleanH][cleanS] = {
                    studentId: sId,
                    name: s.studentNameBangla || s.studentNameEnglish || s.name || "শিক্ষার্থী",
                    roll: s.roll || s.officeUse?.rollNumber || "N/A",
                    className: details.className || "N/A",
                };
            }
        });
        return map;
    }, [students, seatData]);

    // নির্দিষ্ট শিক্ষার্থীর জন্য কোনো নির্দিষ্ট সিট অন্য কারও দ্বারা বুকড কিনা যাচাই
    const getSeatOccupant = useCallback((studentId, hallVal, seatVal) => {
        const cleanH = bnToEnDigits(String(hallVal || "")).replace(/\D/g, "");
        const cleanS = bnToEnDigits(String(seatVal || "")).replace(/\D/g, "");
        if (!cleanH || !cleanS) return null;
        const occupant = bookedSeatsMap[cleanH]?.[cleanS];
        if (occupant && String(occupant.studentId) !== String(studentId)) {
            return occupant;
        }
        return null;
    }, [bookedSeatsMap]);

    // সিট, বেঞ্চ বা হলের ইনপুট চ্যাঞ্জ হ্যান্ডলার (সিট নম্বর দিলে বেঞ্চ নম্বর অটো-ক্যালকুলেট)
    const handleSeatInputChange = (id, field, value) => {
        setSeatData((prev) => {
            const currentObj = prev[id] || {};
            const updated = {
                ...currentObj,
                [field]: value
            };

            // সিট নম্বর ইনপুট হলে এবং বেঞ্চ ফাঁকা থাকলে অটোমেটিক বেঞ্চ নির্ধারণ (প্রতি বেঞ্চে ২টি সিট)
            if (field === "seatNo") {
                const num = parseInt(String(value).replace(/[^0-9]/g, ""), 10);
                if (num && !isNaN(num) && num > 0) {
                    if (!currentObj.benchNo || currentObj.benchNo === "") {
                        updated.benchNo = String(Math.ceil(num / 2));
                    }
                }
            }

            return {
                ...prev,
                [id]: updated
            };
        });
    };

    // সিট প্ল্যান ডাটাবেজে সেভ করার ফাংশন (একটি নির্দিষ্ট শিক্ষার্থীর)
    const handleSaveSeatPlan = async (studentId) => {
        try {
            setSavingId(studentId);
            const currentObj = seatData[studentId] || {};
            const curHall = String(currentObj.hallNo || "").trim();
            const curSeat = String(currentObj.seatNo || "").trim();

            // ফ্রন্টএন্ডে তাত্ক্ষণিক ডুপ্লিকেট সিট ভ্যালিডেশন
            const occupant = getSeatOccupant(studentId, curHall, curSeat);
            if (occupant) {
                const cleanSeatDigits = bnToEnDigits(curSeat).replace(/\D/g, "");
                const cleanHallDigits = bnToEnDigits(curHall).replace(/\D/g, "");
                toast.error(
                    `⚠️ ${t("examResults.seatPlan.seat")} ${toLocalizedDigits(cleanSeatDigits || curSeat, language)} (${t("examResults.seatPlan.hall")} ${toLocalizedDigits(cleanHallDigits || curHall, language)}) — ${t("examResults.seatPlan.booked")}: ${occupant.name} (${t("examResults.common.roll")}: ${toLocalizedDigits(occupant.roll, language)}, ${t("examResults.common.class")}: ${localizeClassName(occupant.className, language)})`
                );
                return;
            }

            const activeYear = selectedSession !== "all" ? selectedSession : siteConfig.academicSession.currentBn;
            const payload = {
                hallNo: curHall,
                benchNo: currentObj.benchNo || "",
                seatNo: curSeat,
                academicYear: activeYear,
                examName: examName,
            };

            let success = false;
            let resultMessage = "";

            // ১. এক্সটার্নাল সার্ভারে রিকোয়েস্ট
            try {
                const response = await serverRequest(`${API_BASE_URL}/api/students/${studentId}/seat-plan`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
                const resJson = await response.json();
                if (response.ok && resJson.success) {
                    success = true;
                    resultMessage = resJson.message;
                } else {
                    resultMessage = resJson.message || t("examResults.seatPlan.saveSeatError");
                    // সার্ভার থেকে 409 কনফ্লিক্ট বা ভ্যালিডেশন এরর আসলে ফর্ম ক্লিয়ার না করে নোটিফাই করা
                    if (response.status === 409 || response.status === 400) {
                        toast.error(resultMessage);
                        return;
                    }
                }
            } catch (extErr) {
                console.warn("External save failed, trying local Next.js route:", extErr);
            }

            // ২. লোকাল Next.js API ফলব্যাক
            if (!success) {
                try {
                    const localRes = await serverRequest(`/api/students/${studentId}/seat-plan`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(payload)
                    });
                    const localJson = await localRes.json();
                    if (localRes.ok && localJson.success) {
                        success = true;
                        resultMessage = localJson.message;
                    } else {
                        resultMessage = localJson.message || resultMessage;
                        if (localRes.status === 409 || localRes.status === 400) {
                            toast.error(resultMessage);
                            return;
                        }
                    }
                } catch (localErr) {
                    console.warn("Local save error:", localErr);
                }
            }

            if (success) {
                toast.success(t("examResults.seatPlan.saveSeatSuccess"));
                // লোকাল স্টুডেন্ট স্টেট সিঙ্ক
                setStudents((prev) =>
                    prev.map((s) => {
                        const sId = s._id?.$oid || s._id;
                        if (sId === studentId) {
                            return {
                                ...s,
                                hallNo: payload.hallNo,
                                benchNo: payload.benchNo,
                                seatNo: payload.seatNo,
                                seatPlan: {
                                    ...s.seatPlan,
                                    hallNo: payload.hallNo,
                                    benchNo: payload.benchNo,
                                    seatNo: payload.seatNo,
                                    academicYear: payload.academicYear,
                                    examName: payload.examName,
                                }
                            };
                        }
                        return s;
                    })
                );
            } else {
                toast.error(resultMessage || t("examResults.seatPlan.saveSeatError"));
            }
        } catch (err) {
            console.error("Error saving seat plan:", err);
            toast.error(t("examResults.seatPlan.saveSeatServerError"));
        } finally {
            setSavingId(null);
        }
    };

    // ডায়নামিক ফিল্টারিং লজিক (শ্রেণি অনুযায়ী Play to Hifz সর্ট সহ)
    const filteredStudents = useMemo(() => {
        return students
            .filter((student) => {
                const details = getStudentClassDetails(student);

                const matchesSearch =
                    (student.studentNameBangla && student.studentNameBangla.toLowerCase().includes(searchTerm.toLowerCase())) ||
                    (student.studentNameEnglish && student.studentNameEnglish.toLowerCase().includes(searchTerm.toLowerCase())) ||
                    (student.studentId && student.studentId.toString().includes(searchTerm)) ||
                    (student.fatherNameBangla && student.fatherNameBangla.toLowerCase().includes(searchTerm.toLowerCase())) ||
                    (student.fatherMobile && student.fatherMobile.includes(searchTerm)) ||
                    (student.guardianMobile && student.guardianMobile.includes(searchTerm)) ||
                    (student.currentAddress?.district && student.currentAddress.district.toLowerCase().includes(searchTerm.toLowerCase())) ||
                    (student.permanentAddress?.district && student.permanentAddress.district.toLowerCase().includes(searchTerm.toLowerCase()));

                const studentYear = (student.sessionYear || "").split(/[-–/]/)[0].trim();
                const matchesSession = selectedSession === "all" || studentYear === selectedSession;
                const matchesDivision = selectedDivision === "all" || details.divisionKey === selectedDivision;
                const matchesAcademyType = selectedAcademyType === "all" || details.academyType === selectedAcademyType;
                const matchesClass = selectedClass === "all" || details.className === selectedClass;

                return (
                    matchesSearch &&
                    matchesSession &&
                    matchesDivision &&
                    matchesAcademyType &&
                    matchesClass
                );
            })
            .sort(compareStudentsByClassAndRoll);
    }, [students, searchTerm, selectedSession, selectedDivision, selectedAcademyType, selectedClass]);

    // সকল পরিবর্তিত সিট প্ল্যান একসাথে বাল্ক সেভ
    const handleBulkSave = async () => {
        try {
            setIsSavingAll(true);
            const updates = [];
            const activeYear = selectedSession !== "all" ? selectedSession : siteConfig.academicSession.currentBn;

            for (const s of filteredStudents) {
                const id = s._id?.$oid || s._id;
                const current = seatData[id];
                if (current && (current.hallNo || current.benchNo || current.seatNo)) {
                    const occ = getSeatOccupant(id, current.hallNo, current.seatNo);
                    if (occ) {
                        const cleanS = bnToEnDigits(String(current.seatNo || "")).replace(/\D/g, "");
                        const cleanH = bnToEnDigits(String(current.hallNo || "")).replace(/\D/g, "");
                        toast.error(
                            `⚠️ ${t("examResults.seatPlan.seat")} ${toLocalizedDigits(cleanS || current.seatNo, language)} (${t("examResults.seatPlan.hall")} ${toLocalizedDigits(cleanH || current.hallNo, language)}) — ${t("examResults.seatPlan.booked")}: ${occ.name} (${t("examResults.common.roll")}: ${toLocalizedDigits(occ.roll, language)}, ${t("examResults.common.class")}: ${localizeClassName(occ.className, language)})`
                        );
                        setIsSavingAll(false);
                        return;
                    }
                    updates.push({
                        id,
                        hallNo: current.hallNo || "",
                        benchNo: current.benchNo || "",
                        seatNo: current.seatNo || "",
                        academicYear: activeYear,
                        examName: examName,
                    });
                }
            }

            if (updates.length === 0) {
                toast.info(t("examResults.seatPlan.noNewSeatData"));
                setIsSavingAll(false);
                return;
            }

            let success = false;
            let resultMessage = "";

            // ১. এক্সটার্নাল বাল্ক API
            try {
                const extBulk = await serverRequest(`${API_BASE_URL}/api/students/bulk-seat-plan`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ updates, academicYear: activeYear, examName: examName })
                });
                const j = await extBulk.json();
                if (extBulk.ok && j.success) {
                    success = true;
                    resultMessage = j.message;
                } else {
                    resultMessage = j.message || t("examResults.seatPlan.bulkSaveError");
                    if (extBulk.status === 409 || extBulk.status === 400) {
                        toast.error(resultMessage);
                        setIsSavingAll(false);
                        return;
                    }
                }
            } catch (e) {
                console.warn("External bulk error, trying local fallback:", e);
            }

            // ২. লোকাল Next.js বাল্ক API ফলব্যাক
            if (!success) {
                try {
                    const res = await serverRequest(`/api/students/bulk-seat-plan`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ updates, academicYear: activeYear, examName: examName })
                    });
                    const j = await res.json();
                    if (res.ok && j.success) {
                        success = true;
                        resultMessage = j.message;
                    } else {
                        resultMessage = j.message || resultMessage;
                        if (res.status === 409 || res.status === 400) {
                            toast.error(resultMessage);
                            setIsSavingAll(false);
                            return;
                        }
                    }
                } catch (bulkErr) {
                    console.warn("Local bulk API error:", bulkErr);
                }
            }

            if (success) {
                toast.success(
                    t("examResults.seatPlan.bulkSaveSuccess", {
                        count: toLocalizedDigits(updates.length, language),
                    })
                );
                fetchStudents();
            } else {
                toast.error(resultMessage || t("examResults.seatPlan.saveSeatError"));
            }
        } catch (err) {
            console.error("Bulk save error:", err);
            toast.error(t("examResults.seatPlan.bulkSaveError"));
        } finally {
            setIsSavingAll(false);
        }
    };

    const sessionYears = SESSION_YEARS;
    const resolvedError = error
        ? error.type === "key"
            ? t(error.value)
            : error.value
        : null;

    // প্রিন্ট ফাংশন
    const handlePrint = () => {
        window.print();
    };

    return (
        <div
            dir={dir}
            className="p-3 sm:p-5 lg:p-8 bg-slate-50 exam-result-page dark:bg-surface-dark min-h-screen space-y-5 text-slate-800 dark:text-text-body"
        >

            {/* ১. পেজ হেডার এবং ভিউ টগল (সিট প্ল্যান / সিট প্ল্যান প্রিভিউ) */}
            <div className="bg-white exam-result-card dark:bg-surface-card p-3.5 sm:p-5 lg:p-6 rounded-2xl border border-emerald-900/10 dark:border-border-soft shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 sm:gap-4 print:hidden">
                <div className="min-w-0">
                    <h1 className="text-lg sm:text-2xl lg:text-3xl font-black text-primary-dark dark:text-accent-soft tracking-tight leading-snug">
                        {viewMode === "seatPlanPreview"
                            ? t("examResults.seatPlan.entryPreviewTitle")
                            : t("examResults.seatPlan.entryManageTitle")}
                    </h1>
                    <p className="text-xs sm:text-sm text-emerald-700/80 dark:text-text-muted mt-0.5 font-medium">
                        {viewMode === "seatPlanPreview"
                            ? t("examResults.seatPlan.entryPreviewSub")
                            : t("examResults.seatPlan.entryManageSub")}
                    </p>
                </div>

                {/* মোড সুইচিং এবং প্রিন্ট বাটন */}
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center xl:justify-end gap-2 w-full xl:w-auto min-w-0">
                    {/* পরীক্ষা নির্বাচন ড্রপডাউন */}
                    <div className="col-span-2 sm:w-auto flex items-center gap-2 bg-slate-100 exam-result-panel dark:bg-surface-subtle px-3 py-1.5 rounded-xl border border-slate-200 dark:border-border-soft min-w-0">
                        <span className="text-xs font-bold text-slate-600 dark:text-text-muted shrink-0">
                            {t("examResults.common.exam")}:
                        </span>
                        <select
                            value={examName}
                            onChange={(e) => setExamName(e.target.value)}
                            className="flex-1 sm:flex-initial min-w-0 text-xs font-bold bg-white exam-result-input border border-slate-300 dark:border-border-soft rounded-lg px-2 py-1 text-slate-800 dark:text-text-body focus:outline-emerald-600 cursor-pointer"
                        >
                            {examList.map((exam) => (
                                <option key={exam} value={exam}>
                                    {localizeExamName(exam, language)}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* সকল পরিবর্তন একসাথে সেভ বাটন */}
                    <button
                        type="button"
                        onClick={handleBulkSave}
                        disabled={isSavingAll || loading}
                        className="col-span-2 sm:col-span-1 sm:w-auto px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                        <span>💾</span>
                        <span>
                            {isSavingAll
                                ? t("examResults.results.savingMarks")
                                : t("examResults.seatPlan.saveAllSeats")}
                        </span>
                    </button>

                    <Link
                        href="/dashboard/shared/academics/exam-results/exam/seat-plan/hall-map"
                        className="px-3 sm:px-3.5 py-2 bg-emerald-50 dark:bg-surface-tint hover:bg-emerald-100 dark:hover:bg-primary/30 text-emerald-900 dark:text-accent-soft border border-emerald-300 dark:border-border-soft text-xs sm:text-sm font-bold rounded-xl shadow-2xs transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                        <span>🗺️</span>
                        <span>{t("examResults.seatPlan.navHallMap")}</span>
                    </Link>

                    <Link
                        href="/dashboard/shared/academics/exam-results/exam/seat-plan/seat-stickers"
                        className="px-3 sm:px-3.5 py-2 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 text-xs sm:text-sm font-bold rounded-xl shadow-2xs transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                        <span>🏷️</span>
                        <span>{t("examResults.seatPlan.navStickers")}</span>
                    </Link>

                    <div className="col-span-2 sm:w-auto grid grid-cols-2 sm:inline-flex items-center gap-1.5 bg-slate-100 exam-result-panel dark:bg-surface-subtle p-1 rounded-xl border border-slate-200 dark:border-border-soft">
                        <button
                            type="button"
                            onClick={() => setViewMode("seatPlan")}
                            className={`px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${viewMode === "seatPlan"
                                ? "bg-primary-dark text-white shadow-sm"
                                : "text-slate-600 dark:text-text-muted hover:text-slate-900 dark:hover:text-white"
                                }`}
                        >
                            <span>🪑</span>
                            <span>{t("examResults.seatPlan.seatPlanPrefix")}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode("seatPlanPreview")}
                            className={`px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${viewMode === "seatPlanPreview"
                                ? "bg-primary-dark text-white shadow-sm"
                                : "text-slate-600 dark:text-text-muted hover:text-slate-900 dark:hover:text-white"
                                }`}
                        >
                            <span>👁️</span>
                            <span>{t("examResults.seatPlan.seatPlanPreviewBtn")}</span>
                        </button>
                    </div>

                    {/* প্রিন্ট বাটন (শুধু প্রিভিউ মোডে দেখাবে) */}
                    {viewMode === "seatPlanPreview" && (
                        <button
                            type="button"
                            onClick={handlePrint}
                            className="col-span-2 sm:w-auto px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                            <span>🖨️</span>
                            <span>{t("examResults.common.print")}</span>
                        </button>
                    )}
                </div>
            </div>

            {/* ৩. এডভান্সড ফিল্টারিং সেকশন */}
            <StudentFilterBar
                variant="card"
                theme="emerald"
                className="print:hidden"
                includeHigherSecondary={false}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                selectedSession={selectedSession}
                onSessionChange={setSelectedSession}
                sessionYears={sessionYears}
                selectedDivision={selectedDivision}
                onDivisionChange={setSelectedDivision}
                selectedAcademyType={selectedAcademyType}
                onAcademyTypeChange={setSelectedAcademyType}
                selectedClass={selectedClass}
                onClassChange={setSelectedClass}
            />

            {/* ৪. মেইন ডাটা টেবিল (সিট প্ল্যান / সিট প্ল্যান প্রিভিউ) */}
            <div className="bg-white exam-result-card dark:bg-surface-card rounded-2xl border border-emerald-900/10 dark:border-border-soft shadow-xs overflow-hidden print:border-none print:shadow-none">
                {loading ? (
                    <div className="p-10 text-center space-y-3">
                        <div className="w-8 h-8 border-4 border-emerald-600 dark:border-accent-soft border-t-transparent rounded-full animate-spin mx-auto"></div>
                        <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-text-muted">
                            {t("examResults.results.loadingStudents")}
                        </p>
                    </div>
                ) : resolvedError ? (
                    <div className="p-8 text-center text-red-500 dark:text-rose-300 font-medium space-y-3">
                        <p className="text-sm">⚠️ {resolvedError}</p>
                        <button
                            onClick={fetchStudents}
                            className="px-4 py-1.5 bg-red-100 dark:bg-rose-950/60 text-red-700 dark:text-rose-300 text-xs font-bold rounded-lg hover:bg-red-200 dark:hover:bg-rose-900/60 transition-all cursor-pointer"
                        >
                            {t("examResults.common.retry")}
                        </button>
                    </div>
                ) : filteredStudents.length === 0 ? (
                    <div className="p-10 text-center text-slate-500 dark:text-text-muted space-y-2">
                        <p className="text-3xl">📂</p>
                        <p className="text-sm sm:text-base font-semibold text-slate-700 dark:text-text-body">
                            {t("examResults.admitCard.noStudentsFound")}
                        </p>
                        <p className="text-xs text-slate-400 dark:text-text-muted">
                            {t("examResults.seatPlan.filterHint")}
                        </p>
                    </div>
                ) : viewMode === "seatPlan" ? (

                    /* ========================================================
                       মোড ১: সিট প্ল্যান টেবিল (এডিটেবল ইনপুট সহ) - ১০০% রেসপন্সিভ
                       ======================================================== */
                    <div className="w-full p-2 sm:p-4">
                        {/* ১. ছোট স্ক্রিনের জন্য কার্ড ভিউ (মোবাইল) */}
                        <div className="block sm:hidden space-y-3">
                            {filteredStudents?.map((student) => {
                                const id = student._id?.$oid || student._id;
                                const rollNo = student?.roll;
                                const photo = getStudentPhoto(student);
                                const currentHall = String(seatData[id]?.hallNo || "");
                                const currentSeat = String(seatData[id]?.seatNo || "");
                                const occupant = getSeatOccupant(id, currentHall, currentSeat);
                                const hallCapacity = HALL_CAPACITIES[currentHall] || 16;
                                const studentDisplayName =
                                    language === "en"
                                        ? student.studentNameEnglish ||
                                          student.studentNameBangla ||
                                          t("examResults.common.unnamed")
                                        : student.studentNameBangla ||
                                          student.studentNameEnglish ||
                                          t("examResults.common.unnamed");

                                return (
                                    <div key={id} className="bg-white dark:bg-surface-subtle border border-slate-200 dark:border-border-soft p-4 rounded-xl shadow-xs space-y-3">
                                        <div className="flex justify-between items-center gap-2 border-b border-slate-100 dark:border-border-soft pb-2">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-200 dark:border-border-soft bg-slate-100 dark:bg-surface-card flex items-center justify-center shrink-0">
                                                    {isValidImageUrl(photo) ? (
                                                        <img
                                                            src={photo}
                                                            alt={studentDisplayName}
                                                            className="w-full h-full object-cover"
                                                            onError={(e) => {
                                                                e.currentTarget.onerror = null;
                                                                e.currentTarget.src = FALLBACK_AVATAR_DATA_URI;
                                                            }}
                                                        />
                                                    ) : (
                                                        <span className="text-slate-400 text-xs">👤</span>
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="font-bold text-slate-900 dark:text-text-body text-sm truncate">
                                                        {studentDisplayName}
                                                    </div>
                                                    <div className="text-[11px] text-slate-500 dark:text-text-muted truncate">
                                                        {localizeClassName(getStudentClassDetails(student).className, language)}
                                                        {student.studentId && (
                                                            <span className="ms-1 text-slate-400 dark:text-text-muted font-mono">
                                                                ({toLocalizedDigits(student.studentId, language)})
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <span className="bg-slate-100 dark:bg-surface-card text-slate-800 dark:text-text-body px-2 py-1 rounded-md border border-slate-200 dark:border-border-soft text-xs font-mono font-bold shrink-0">
                                                {t("examResults.common.roll")}: {toLocalizedDigits(rollNo, language)}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 text-xs">
                                            <div>
                                                <label className="block text-slate-500 dark:text-text-muted mb-1 font-semibold">
                                                    {t("examResults.seatPlan.hall")}
                                                </label>
                                                <select
                                                    value={currentHall}
                                                    onChange={(e) => handleSeatInputChange(id, "hallNo", e.target.value)}
                                                    className="w-full px-2 py-1.5 text-xs border border-slate-300 dark:border-border-soft rounded-lg focus:outline-none focus:border-emerald-600 bg-white exam-result-input font-medium cursor-pointer"
                                                >
                                                    <option value="">{t("examResults.common.selectPlaceholder")}</option>
                                                    {STANDARD_HALLS.map((h) => (
                                                        <option key={h.id} value={h.id}>
                                                            {t(h.key)}
                                                        </option>
                                                    ))}
                                                    {currentHall && !["", "1", "2", "3", "4"].includes(currentHall) && (
                                                        <option value={currentHall}>
                                                            {t("examResults.seatPlan.hall")} {toLocalizedDigits(currentHall, language)}
                                                        </option>
                                                    )}
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-slate-500 dark:text-text-muted mb-1 font-semibold">
                                                    {t("examResults.seatPlan.bench")}
                                                </label>
                                                <input
                                                    type="text"
                                                    placeholder={t("examResults.seatPlan.benchPlaceholder")}
                                                    value={seatData[id]?.benchNo || ""}
                                                    onChange={(e) => handleSeatInputChange(id, "benchNo", e.target.value)}
                                                    className="w-full px-2 py-1.5 text-xs border border-slate-300 dark:border-border-soft rounded-lg focus:outline-none focus:border-emerald-600 bg-white exam-result-input font-medium"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-slate-500 dark:text-text-muted mb-1 font-semibold">
                                                    {t("examResults.seatPlan.seat")}
                                                </label>
                                                <input
                                                    type="text"
                                                    list={`seat-options-m-${id}`}
                                                    placeholder={t("examResults.seatPlan.benchPlaceholder")}
                                                    value={currentSeat}
                                                    onChange={(e) => handleSeatInputChange(id, "seatNo", e.target.value)}
                                                    className={`w-full px-2 py-1.5 text-xs border rounded-lg focus:outline-none font-medium transition-colors ${occupant
                                                            ? "border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 ring-2 ring-rose-200 dark:ring-rose-500/30 font-bold"
                                                            : "border-slate-300 dark:border-border-soft bg-white exam-result-input focus:border-emerald-600"
                                                        }`}
                                                />
                                                <datalist id={`seat-options-m-${id}`}>
                                                    {currentHall && Array.from({ length: hallCapacity }, (_, idx) => idx + 1).map((num) => {
                                                        const sStr = String(num);
                                                        const sLoc = toLocalizedDigits(sStr, language);
                                                        const occ = getSeatOccupant(id, currentHall, sStr);
                                                        return (
                                                            <option
                                                                key={sStr}
                                                                value={sStr}
                                                                disabled={Boolean(occ)}
                                                                label={occ
                                                                    ? `${t("examResults.seatPlan.seat")} ${sLoc} (${t("examResults.seatPlan.booked")} - ${occ.name})`
                                                                    : `${t("examResults.seatPlan.seat")} ${sLoc} (${t("examResults.seatPlan.vacant")})`}
                                                            >
                                                                {occ
                                                                    ? `${t("examResults.seatPlan.seat")} ${sLoc} — ⚠️ ${t("examResults.seatPlan.booked")} (${occ.name})`
                                                                    : `${t("examResults.seatPlan.seat")} ${sLoc} — ${t("examResults.seatPlan.vacant")}`}
                                                            </option>
                                                        );
                                                    })}
                                                </datalist>
                                                {occupant && (
                                                    <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold block mt-1 leading-tight">
                                                        ⚠️ {t("examResults.seatPlan.seat")} {toLocalizedDigits(currentSeat, language)} {t("examResults.seatPlan.booked")}: {occupant.name} ({t("examResults.common.roll")}: {toLocalizedDigits(occupant.roll, language)})
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="pt-1">
                                            <button
                                                onClick={() => handleSaveSeatPlan(id)}
                                                disabled={savingId === id}
                                                className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-xs transition-all disabled:opacity-50 cursor-pointer text-center"
                                            >
                                                {savingId === id
                                                    ? t("examResults.common.saving")
                                                    : t("examResults.common.save")}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* ২. বড় স্ক্রিনের জন্য প্রথাগত টেবিল ভিউ (ট্যাবলেট ও ডেস্কটপ) */}
                        <div className="hidden sm:block w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-border-soft shadow-xs">
                            <table className="w-full text-start border-collapse min-w-[750px]">
                                <thead>
                                    <tr className="bg-primary-dark text-emerald-100 text-xs uppercase tracking-wider font-bold">
                                        <th className="py-3.5 px-4 w-2/12 text-start">{t("examResults.common.rollNumber")}</th>
                                        <th className="py-3.5 px-4 w-4/12 text-start">{t("examResults.seatPlan.studentDetails")}</th>
                                        <th className="py-3.5 px-4 w-2/12 text-start">{t("examResults.seatPlan.hallNumber")}</th>
                                        <th className="py-3.5 px-4 w-1/12 text-start">{t("examResults.seatPlan.bench")}</th>
                                        <th className="py-3.5 px-4 w-2/12 text-start">{t("examResults.seatPlan.seatNumber")}</th>
                                        <th className="py-3.5 px-4 text-center w-1/12">{t("examResults.common.action")}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-border-soft/50 text-sm font-medium text-slate-700 dark:text-text-body bg-white dark:bg-surface-card">
                                    {filteredStudents.map((student) => {
                                        const id = student._id?.$oid || student._id;
                                        const rollNo = student.roll;
                                        const photo = getStudentPhoto(student);
                                        const currentHall = String(seatData[id]?.hallNo || "");
                                        const currentSeat = String(seatData[id]?.seatNo || "");
                                        const occupant = getSeatOccupant(id, currentHall, currentSeat);
                                        const hallCapacity = HALL_CAPACITIES[currentHall] || 16;
                                        const studentDisplayName =
                                            language === "en"
                                                ? student.studentNameEnglish ||
                                                  student.studentNameBangla ||
                                                  t("examResults.common.unnamed")
                                                : student.studentNameBangla ||
                                                  student.studentNameEnglish ||
                                                  t("examResults.common.unnamed");

                                        return (
                                            <tr key={id} className="hover:bg-emerald-50/40 dark:hover:bg-surface-tint/40 transition-colors">
                                                {/* ১. রোল নম্বর */}
                                                <td className="py-3 px-4 font-bold text-slate-900 dark:text-text-body">
                                                    <span className="bg-slate-100 dark:bg-surface-subtle text-slate-800 dark:text-text-body px-2.5 py-1 rounded-md border border-slate-200 dark:border-border-soft text-xs font-mono font-bold">
                                                        {toLocalizedDigits(rollNo, language)}
                                                    </span>
                                                </td>

                                                {/* ২. শিক্ষার্থীর নাম, ছবি ও তথ্য */}
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 dark:border-border-soft bg-slate-100 dark:bg-surface-subtle flex items-center justify-center shrink-0">
                                                            {isValidImageUrl(photo) ? (
                                                                <img
                                                                    src={photo}
                                                                    alt={studentDisplayName}
                                                                    className="w-full h-full object-cover"
                                                                    onError={(e) => {
                                                                        e.currentTarget.onerror = null;
                                                                        e.currentTarget.src = FALLBACK_AVATAR_DATA_URI;
                                                                    }}
                                                                />
                                                            ) : (
                                                                <span className="text-slate-400 text-xs">👤</span>
                                                            )}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="font-bold text-slate-900 dark:text-text-body truncate">
                                                                {studentDisplayName}
                                                            </div>
                                                            <div className="text-[11px] text-slate-500 dark:text-text-muted truncate flex items-center gap-1.5">
                                                                <span>{localizeClassName(getStudentClassDetails(student).className, language)}</span>
                                                                {student.studentId && (
                                                                    <span className="text-slate-400 dark:text-text-muted font-mono">
                                                                        ({t("examResults.common.id")}: {toLocalizedDigits(student.studentId, language)})
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* ৩. হল নম্বর (ড্রপডাউন) */}
                                                <td className="py-3 px-4">
                                                    <select
                                                        value={currentHall}
                                                        onChange={(e) => handleSeatInputChange(id, "hallNo", e.target.value)}
                                                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-border-soft rounded-lg focus:outline-none focus:border-emerald-600 bg-white exam-result-input font-medium cursor-pointer"
                                                    >
                                                        <option value="">{t("examResults.seatPlan.selectHallPlaceholder")}</option>
                                                        {STANDARD_HALLS.map((h) => (
                                                            <option key={h.id} value={h.id}>
                                                                {t(h.key)}
                                                            </option>
                                                        ))}
                                                        {currentHall && !["", "1", "2", "3", "4"].includes(currentHall) && (
                                                            <option value={currentHall}>
                                                                {t("examResults.seatPlan.hall")} {toLocalizedDigits(currentHall, language)}
                                                            </option>
                                                        )}
                                                    </select>
                                                </td>

                                                {/* ৪. বেঞ্চ নম্বর (ইনপুট বক্স) */}
                                                <td className="py-3 px-4">
                                                    <input
                                                        type="text"
                                                        placeholder={t("examResults.seatPlan.benchPlaceholder")}
                                                        value={seatData[id]?.benchNo || ""}
                                                        onChange={(e) => handleSeatInputChange(id, "benchNo", e.target.value)}
                                                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-border-soft rounded-lg focus:outline-none focus:border-emerald-600 bg-white exam-result-input font-medium"
                                                    />
                                                </td>

                                                {/* ৫. সিট নম্বর (ইনপুট বক্স) */}
                                                <td className="py-3 px-4">
                                                    <input
                                                        type="text"
                                                        list={`seat-options-t-${id}`}
                                                        placeholder={t("examResults.seatPlan.benchPlaceholder")}
                                                        value={currentSeat}
                                                        onChange={(e) => handleSeatInputChange(id, "seatNo", e.target.value)}
                                                        className={`w-full px-2.5 py-1.5 text-xs border rounded-lg focus:outline-none font-medium transition-colors ${occupant
                                                                ? "border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 ring-2 ring-rose-200 dark:ring-rose-500/30 font-bold"
                                                                : "border-slate-300 dark:border-border-soft bg-white exam-result-input focus:border-emerald-600"
                                                            }`}
                                                    />
                                                    <datalist id={`seat-options-t-${id}`}>
                                                        {currentHall && Array.from({ length: hallCapacity }, (_, idx) => idx + 1).map((num) => {
                                                            const sStr = String(num);
                                                            const sLoc = toLocalizedDigits(sStr, language);
                                                            const occ = getSeatOccupant(id, currentHall, sStr);
                                                            return (
                                                                <option
                                                                    key={sStr}
                                                                    value={sStr}
                                                                    disabled={Boolean(occ)}
                                                                    label={occ
                                                                        ? `${t("examResults.seatPlan.seat")} ${sLoc} (${t("examResults.seatPlan.booked")} - ${occ.name})`
                                                                        : `${t("examResults.seatPlan.seat")} ${sLoc} (${t("examResults.seatPlan.vacant")})`}
                                                                >
                                                                    {occ
                                                                        ? `${t("examResults.seatPlan.seat")} ${sLoc} — ⚠️ ${t("examResults.seatPlan.booked")} (${occ.name})`
                                                                        : `${t("examResults.seatPlan.seat")} ${sLoc} — ${t("examResults.seatPlan.vacant")}`}
                                                                </option>
                                                            );
                                                        })}
                                                    </datalist>
                                                    {occupant && (
                                                        <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold block mt-1 leading-tight">
                                                            ⚠️ {t("examResults.seatPlan.seat")} {toLocalizedDigits(currentSeat, language)} {t("examResults.seatPlan.booked")}: {occupant.name} ({t("examResults.common.roll")}: {toLocalizedDigits(occupant.roll, language)})
                                                        </span>
                                                    )}
                                                </td>

                                                {/* সেভ বাটন */}
                                                <td className="py-3 px-4 text-center">
                                                    <button
                                                        onClick={() => handleSaveSeatPlan(id)}
                                                        disabled={savingId === id}
                                                        className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                                                    >
                                                        {savingId === id ? "..." : t("examResults.common.saveShort")}
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    /* ========================================================
                       মোড ২: সিট প্ল্যান প্রিভিউ এবং প্রিন্ট ভিউ
                       ======================================================== */
                    <div className="print-paper-sheet p-4 sm:p-6 print:p-0">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print:grid-cols-2 print:gap-3">
                            {filteredStudents.map((student) => {
                                const id = student._id?.$oid || student._id;
                                const details = getStudentClassDetails(student);
                                const currentSeat = seatData[id] || {};
                                const photo = getStudentPhoto(student);
                                const studentDisplayName =
                                    language === "en"
                                        ? student.studentNameEnglish ||
                                          student.studentNameBangla ||
                                          t("examResults.common.noName")
                                        : student.studentNameBangla ||
                                          student.studentNameEnglish ||
                                          t("examResults.common.noName");

                                return (
                                    <div
                                        key={id}
                                        className="bg-white border-2 border-emerald-900/20 rounded-xl p-3.5 shadow-sm flex flex-col justify-between relative overflow-hidden print:border-slate-800 print:break-inside-avoid"
                                    >
                                        <div className="flex items-center justify-between border-b border-emerald-100 pb-2 mb-2">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center shrink-0">
                                                    {isValidImageUrl(photo) ? (
                                                        <img
                                                            src={photo}
                                                            alt={studentDisplayName}
                                                            className="w-full h-full object-cover"
                                                            onError={(e) => {
                                                                e.currentTarget.onerror = null;
                                                                e.currentTarget.src = FALLBACK_AVATAR_DATA_URI;
                                                            }}
                                                        />
                                                    ) : (
                                                        <span className="text-slate-400 text-xs">👤</span>
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <h4 className="font-bold text-slate-900 text-sm truncate">
                                                        {studentDisplayName}
                                                    </h4>
                                                    <p className="text-xs text-slate-500 font-medium truncate">
                                                        {localizeClassName(details.className, language)}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="bg-emerald-50 text-emerald-800 px-2 py-1 rounded text-xs font-bold border border-emerald-200 shrink-0 font-mono">
                                                {t("examResults.common.roll")}:{" "}
                                                {student.roll ? toLocalizedDigits(student.roll, language) : "—"}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2 rounded-lg border border-slate-100 text-center my-1">
                                            <div>
                                                <span className="block text-[10px] text-slate-400 uppercase font-semibold">
                                                    {t("examResults.seatPlan.hall")}
                                                </span>
                                                <span className="font-bold text-slate-800 text-xs sm:text-sm">
                                                    {currentSeat.hallNo ? toLocalizedDigits(currentSeat.hallNo, language) : "—"}
                                                </span>
                                            </div>
                                            <div className="border-x border-slate-200">
                                                <span className="block text-[10px] text-slate-400 uppercase font-semibold">
                                                    {t("examResults.seatPlan.bench")}
                                                </span>
                                                <span className="font-bold text-emerald-700 text-xs sm:text-sm">
                                                    {currentSeat.benchNo ? toLocalizedDigits(currentSeat.benchNo, language) : "—"}
                                                </span>
                                            </div>
                                            <div>
                                                <span className="block text-[10px] text-slate-400 uppercase font-semibold">
                                                    {t("examResults.seatPlan.seat")}
                                                </span>
                                                <span className="font-bold text-slate-800 text-xs sm:text-sm">
                                                    {currentSeat.seatNo ? toLocalizedDigits(currentSeat.seatNo, language) : "—"}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}