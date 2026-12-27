'use client';

import { serverRequest } from "@/lib/serverActionClient";
import Image from "next/image";
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Check, Copy } from 'lucide-react';
import { toast } from 'react-toastify';
import { authClient } from '@/lib/auth-client';
import siteConfig, { getSiteText } from '@/config/siteConfig';
import { sortSubjectsByClassOrder } from '@/lib/subjectConfig';
import {
  getSemesterMarkState,
  isModelTestOnlyRecord,
  isSpokenEnglishSubject,
  localizeClassName,
} from '@/lib/resultCalculations';
import { toLocalizedDigits } from '@/lib/studentUtils';
import { useLanguage } from '@/context/LanguageContext';

function StudentResultSearchContent() {
    const { t, language, dir } = useLanguage();
    const ld = (v) => toLocalizedDigits(v, language);
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const { data: session } = authClient.useSession();
    const user = session?.user;
    const userRef = useRef(user);
    useEffect(() => {
        userRef.current = user;
    }, [user]);

    const [searchId, setSearchId] = useState('');
    const [year, setYear] = useState('২০২৬');
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [copiedLink, setCopiedLink] = useState(false);
    const [syllabusMap, setSyllabusMap] = useState({});

    useEffect(() => {
        const fetchSyllabus = async () => {
            try {
                const res = await serverRequest(`${process.env.NEXT_PUBLIC_SERVER_API}/api/syllabus`);
                const json = await res.json();
                if (json?.success && json?.classSubjects) {
                    setSyllabusMap(json.classSubjects);
                }
            } catch (err) {
                console.error("Failed to fetch syllabus:", err);
            }
        };
        fetchSyllabus();
    }, []);

    const requestIdRef = useRef(0);
    const lastExecutedQueryRef = useRef('');

    const executeSearch = useCallback(async (targetId, targetYear, syncUrl = true) => {
        const trimmedId = (targetId || '').trim();
        if (!trimmedId) return;

        const currentReqId = ++requestIdRef.current;
        setLoading(true);
        setErrorMsg('');
        setResult(null);

        try {
            const res = await serverRequest(`${process.env.NEXT_PUBLIC_SERVER_API}/api/results/student/${trimmedId}?year=${encodeURIComponent(targetYear)}`, {
                headers: {
                    'x-user-email': userRef.current?.email || '',
                    'x-user-role': userRef.current?.role || '',
                }
            });
            const data = await res.json();
            if (currentReqId !== requestIdRef.current) return;

            if (data.success) {
                setResult(data);
                if (syncUrl) {
                    const params = new URLSearchParams(searchParams.toString());
                    params.delete('studentId');
                    params.delete('id');
                    params.set('roll', trimmedId);
                    if (targetYear) {
                        params.set('year', targetYear);
                    }
                    const nextQs = params.toString();
                    if (nextQs !== searchParams.toString()) {
                        router.replace(`${pathname}?${nextQs}`, { scroll: false });
                    }
                }
            } else {
                setResult(null);
                setErrorMsg(data.message || t('examResults.results.noResultFound'));
            }
        } catch (err) {
            if (currentReqId !== requestIdRef.current) return;
            console.error("Student Result Fetch Error:", err);
            setErrorMsg(t('examResults.common.serverError'));
        } finally {
            if (currentReqId === requestIdRef.current) {
                setLoading(false);
            }
        }
    }, [pathname, router, searchParams, t]);

    useEffect(() => {
        const urlRoll = (
            searchParams.get('roll') ||
            searchParams.get('studentId') ||
            searchParams.get('id') ||
            ''
        ).trim();
        const urlYear = (searchParams.get('year') || '২০২৬').trim();

        if (!urlRoll) return;

        const queryKey = `${urlRoll}|${urlYear}`;
        if (lastExecutedQueryRef.current === queryKey) return;

        lastExecutedQueryRef.current = queryKey;
        setSearchId(urlRoll);
        setYear(urlYear);
        executeSearch(urlRoll, urlYear, true);
    }, [searchParams, executeSearch]);

    const handleSearch = async (e) => {
        e.preventDefault();
        const trimmedId = searchId.trim();
        if (!trimmedId) return;

        const queryKey = `${trimmedId}|${year}`;
        lastExecutedQueryRef.current = queryKey;
        await executeSearch(trimmedId, year, true);
    };

    const handleCopyLink = async () => {
        if (typeof window === 'undefined') return;
        try {
            const params = new URLSearchParams();
            const resolvedId = String(result?.student?.studentId || searchId.trim() || '').trim();
            if (resolvedId) params.set('roll', resolvedId);
            if (year) params.set('year', year);
            const qs = params.toString();
            const shareUrl = `${window.location.origin}${pathname}${qs ? `?${qs}` : ''}`;

            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(shareUrl);
            } else {
                const textArea = document.createElement('textarea');
                textArea.value = shareUrl;
                textArea.style.position = 'fixed';
                textArea.style.opacity = '0';
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
            }
            setCopiedLink(true);
            toast.success(t('examResults.common.linkCopiedToast'));
            setTimeout(() => setCopiedLink(false), 2500);
        } catch (err) {
            console.error('Copy link error:', err);
            toast.error(t('examResults.common.linkCopyFailedToast'));
        }
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div dir={dir} className="exam-result-page p-4 sm:p-6 bg-slate-100 dark:bg-surface-dark min-h-screen transition-colors">
            <div className="max-w-4xl mx-auto">
                {/* সার্চ ফিল্টার কার্ড - প্রিন্টের সময় লুকানো থাকবে */}
                <div className="print:hidden exam-result-card bg-white dark:bg-surface-card p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-border-soft mb-6">
                    <h2 className="text-lg font-black text-primary-dark dark:text-accent-soft mb-4">{t('examResults.results.parentTitle')}</h2>
                    <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
                        <div className="flex-1">
                            <input
                                type="text"
                                placeholder={t('examResults.results.parentIdPlaceholder')}
                                value={searchId}
                                onChange={(e) => setSearchId(e.target.value)}
                                className="exam-result-input w-full border border-slate-300 dark:border-border-soft bg-white dark:bg-surface-subtle text-slate-900 dark:text-text-body rounded-xl p-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-accent focus:outline-none"
                                required
                            />
                        </div>
                        <div className="w-full sm:w-36">
                            <input
                                type="text"
                                placeholder={t('examResults.common.sessionYear')}
                                value={year}
                                onChange={(e) => setYear(e.target.value)}
                                className="exam-result-input w-full border border-slate-300 dark:border-border-soft bg-white dark:bg-surface-subtle text-slate-900 dark:text-text-body rounded-xl p-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-accent focus:outline-none"
                                required
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="bg-primary dark:bg-accent text-white font-bold px-6 py-2.5 rounded-xl text-xs sm:text-sm hover:bg-primary-hover dark:hover:bg-accent-hover transition-colors disabled:opacity-50 cursor-pointer"
                        >
                            {loading ? t('examResults.results.searching') : t('examResults.results.viewResult')}
                        </button>
                    </form>
                    {errorMsg && <p className="text-xs text-rose-600 dark:text-rose-400 font-bold mt-3">{errorMsg}</p>}
                </div>

                {/* রেজাল্ট মার্কশিট (Print Friendly) */}
                {result && (
                    <div id="mark-sheet" className="print-paper-sheet bg-white p-6 sm:p-10 rounded-2xl shadow-md border border-slate-300 print:shadow-none print:border-none print:p-0 text-slate-900">
                        {/* মাদরাসা হেডার */}
                        <div className="text-center border-b-2 border-primary-dark pb-5 mb-6">
                            <div className="flex items-center justify-center gap-3 mb-2">
                                <div className="bg-white rounded-xl px-2 py-1 ring-1 ring-border-soft/80 shadow-xs shrink-0 flex items-center justify-center">
                                    <Image
                                        src={siteConfig.assets.logo}
                                        alt={`${siteConfig.name.short} Logo`}
                                        width={180}
                                        height={128}
                                        unoptimized
                                        priority
                                        className="h-12 w-auto object-contain"
                                    />
                                </div>
                                <div>
                                    <h1 className="text-xl sm:text-2xl font-black text-primary-dark">{getSiteText(siteConfig.name, language)}</h1>
                                    <p className="text-xs font-semibold text-primary">{getSiteText(siteConfig.address, language)}</p>
                                </div>
                            </div>
                            <span className="inline-block bg-amber-400 text-primary-dark font-black px-4 py-1 rounded-full text-xs uppercase tracking-widest mt-1">
                                {t('examResults.results.academicMarksheet')} - {result.year ? ld(String(result.year).split(/[-–/]/)[0].trim()) : ''}
                            </span>
                        </div>

                        {/* শিক্ষার্থী প্রোফাইল সামারি */}
                        <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm bg-slate-50 p-4 rounded-xl border border-slate-200 mb-6">
                            <div className="text-start">
                                <p className="text-slate-600">{t('examResults.common.studentName')}: <strong className="text-slate-900 font-bold">{result.student.name}</strong></p>
                                <p className="text-slate-600 mt-1">{t('examResults.common.idNo')}: <strong className="text-primary font-mono font-bold">{ld(result.student.studentId)}</strong></p>
                            </div>
                            <div className="text-end">
                                <p className="text-slate-600">{t('examResults.common.class')}: <strong className="text-slate-900 font-bold">{localizeClassName(result.student.class, language)}</strong></p>
                                <p className="text-slate-600 mt-1">{t('examResults.common.rollNumber')}: <strong className="text-slate-900 font-bold">{result.student.roll ? ld(result.student.roll) : t('examResults.common.na')}</strong></p>
                            </div>
                        </div>

                        {/* নম্বর টেবিল */}
                        <div className="overflow-x-auto mb-8">
                            <table className="w-full border-collapse border border-slate-300 text-xs sm:text-sm">
                                <thead>
                                    <tr className="bg-primary-dark text-amber-300 print:bg-slate-100 print:text-slate-800 text-center font-bold">
                                        <th className="border border-slate-300 p-3 text-start w-1/4">{t('examResults.common.subject')}</th>
                                        <th className="border border-slate-300 p-3 w-1/4">{t('examResults.common.firstTerm')}</th>
                                        <th className="border border-slate-300 p-3 w-1/4">{t('examResults.common.secondTerm')}</th>
                                        <th className="border border-slate-300 p-3 w-1/4">{t('examResults.common.thirdTerm')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 text-center">
                                    {(() => {
                                        const uniqueSubjects = sortSubjectsByClassOrder(
                                            Array.from(
                                                new Map(
                                                    (result.results || [])
                                                        .filter((item) => !isModelTestOnlyRecord(item))
                                                        .map((item, idx) => [
                                                        String(
                                                            item?.subjectCode ||
                                                                item?.subjectId ||
                                                                item?.subjectName ||
                                                                item?.subject ||
                                                                `subject-${idx}`
                                                        ).trim(),
                                                        item,
                                                    ])
                                                ).values()
                                            ),
                                            result?.student?.class,
                                            syllabusMap,
                                            (item) => item?.subject || item?.subjectName
                                        );
                                        if (uniqueSubjects.length === 0) {
                                            return (
                                                <tr>
                                                    <td colSpan="4" className="p-4 text-slate-500">{t('examResults.results.noSubjectInputYet')}</td>
                                                </tr>
                                            );
                                        }
                                        return uniqueSubjects.map((item, idx) => {
                                            const isSpoken = isSpokenEnglishSubject(item);
                                            const renderMarkCell = (term, isAnnual = false) => {
                                                if (isSpoken && !isAnnual) {
                                                    return <span className="text-slate-400 font-semibold">-</span>;
                                                }
                                                const state = getSemesterMarkState(term);
                                                if (state.status === "empty") {
                                                    return <span className="text-slate-400 font-semibold">-</span>;
                                                }
                                                if (state.status === "absent") {
                                                    return (
                                                        <span className="inline-block px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-300 font-bold text-xs sm:text-sm">
                                                            {t('examResults.common.absent')}
                                                        </span>
                                                    );
                                                }
                                                const ct = state.ct;
                                                const exam = state.exam;
                                                const total = state.total;
                                                
                                                return (
                                                    <div className={`flex flex-col items-center justify-center py-1 ${isAnnual ? 'bg-surface-tint/40' : ''}`}>
                                                        <span className={`text-sm sm:text-base font-extrabold ${isAnnual ? 'text-primary-dark' : 'text-slate-800'}`}>{ld(total)}</span>
                                                        <span className={`text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                                                            isAnnual 
                                                                ? 'text-primary bg-surface-tint border-border-soft' 
                                                                : 'text-slate-500 bg-slate-100/80 border-slate-200/50'
                                                        }`}>
                                                            {t('examResults.results.ctLabel')}: {ld(ct)} + {t('examResults.results.examLabel')}: {ld(exam)}
                                                        </span>
                                                    </div>
                                                );
                                            };

                                            return (
                                                <tr
                                                    key={String(
                                                        item.subjectCode ||
                                                            item.subjectId ||
                                                            item.subjectName ||
                                                            item.subject ||
                                                            idx
                                                    ).trim()}
                                                    className="hover:bg-slate-50"
                                                >
                                                    <td className="border border-slate-300 p-2.5 text-start font-bold text-slate-800">{item.subject}</td>
                                                    <td className="border border-slate-300 p-2.5">{renderMarkCell(item.term1)}</td>
                                                    <td className="border border-slate-300 p-2.5">{renderMarkCell(item.term2)}</td>
                                                    <td className="border border-slate-300 p-2.5">{renderMarkCell(item.annual, true)}</td>
                                                </tr>
                                            );
                                        });
                                    })()}
                                </tbody>
                            </table>
                        </div>

                        {/* স্বাক্ষর এলাকা */}
                        <div className="mt-16 pt-6 flex justify-between text-xs text-slate-700 font-bold border-t border-slate-200">
                            <div className="text-center"><p className="border-t border-slate-400 pt-1 w-28 sm:w-32">{t('examResults.common.classTeacherSign')}</p></div>
                            <div className="text-center"><p className="border-t border-slate-400 pt-1 w-28 sm:w-32">{t('examResults.common.guardianSign')}</p></div>
                            <div className="text-center"><p className="border-t border-slate-400 pt-1 w-28 sm:w-32">{t('examResults.common.principalAlt')}</p></div>
                        </div>

                        {/* প্রিন্ট ও লিংক কপি বাটন */}
                        <div className="print:hidden mt-8 flex flex-wrap items-center justify-center gap-3">
                            <button
                                type="button"
                                onClick={handleCopyLink}
                                aria-label={t('examResults.common.copyLinkTitle')}
                                className="bg-primary-dark hover:bg-primary text-amber-300 font-bold px-5 py-2.5 rounded-xl shadow-md transition-colors text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
                            >
                                {copiedLink ? (
                                    <>
                                        <Check className="w-4 h-4" />
                                        <span>{t('examResults.common.copied')}</span>
                                    </>
                                ) : (
                                    <>
                                        <Copy className="w-4 h-4" />
                                        <span>{t('examResults.results.shareLinkBtn')}</span>
                                    </>
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={handlePrint}
                                className="bg-primary hover:bg-primary-hover text-white font-bold px-6 py-2.5 rounded-xl shadow-md transition-colors text-xs sm:text-sm cursor-pointer"
                            >
                                🖨️ {t('examResults.results.printOrPdf')}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function StudentResultSearch() {
    const { t } = useLanguage();
    return (
        <Suspense
            fallback={
                <div className="p-6 text-center text-slate-500 dark:text-text-muted font-bold">
                    {t('examResults.common.loading')}
                </div>
            }
        >
            <StudentResultSearchContent />
        </Suspense>
    );
}
