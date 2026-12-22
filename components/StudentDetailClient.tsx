"use client";

import WeeklyPdfDialog from "./WeeklyPdfDialog";
import { isAndroidApp } from "@/utils/exportPdf";
import MobileNav from "./MobileNav";
import { useMobile } from "./ui/useMobile";
import { useAndroidBack } from "@/components/ui/useAndroidBack";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  useStudentStore,
  type Student,
  type MockExam,
  type SchoolExamEntry,
} from "@/store/useStudentStore";
import Link from "next/link";
import { toast } from "sonner";
import GeneralProgressTab from "@/components/GeneralProgressTab";
import WeeklyPlanTab from "@/components/WeeklyPlanTab";
import WeeklyPlanPrintView from "@/components/WeeklyPlanPrintView";
import DevelopmentReportModal from "@/components/DevelopmentReportModal";
import MockExamTab from "@/components/MockExamTab";
import LgsSchoolGrades from "@/components/LgsSchoolGrades";
import SchoolGradesTab from "@/components/SchoolGradesTab";
import ConfirmModal from "@/components/ConfirmModal";
import AddStudentModal from "@/components/AddStudentModal";
import { StudentDetailSkeleton } from "./ui/StudentSkeletons";
import PageTransition from "@/components/ui/PageTransition";
import {
  getOverallProgress,
  getCourseKey,
} from "@/utils/curriculum";
import { normalizeSolvedQuestions, normalizeTopics } from "@/utils/student";
import {
  FiMessageSquare,
  FiArrowLeft,
  FiArchive,
  FiTrash2,
  FiEdit2,
  FiTrendingUp,
  FiBook,
  FiCalendar,
  FiBarChart2,
  FiFileText,
} from "react-icons/fi";

import { weekTotals, describeWeek, removeSchoolAssignments, topicTotalUpdate, weeklyAnswerUpdate, weeklyKey } from "@/utils/weekly";
import StudentTools from "@/components/StudentTools";
import { changeStudent, deleteStudent, saveProgress, waitForSaves, type ProgressUpdate } from "@/utils/student-saves";

type MainTab = "progress" | "weekly" | "exams" | "school" | "meetings";

const mobileLabels = {
  weekly: "Haftalık Program", progress: "Konu İlerlemesi", exams: "Denemeler",
  school: "Yazılılar", meetings: "Görüşmeler",
};
const tabs: { id: MainTab; label: string; icon: typeof FiBook }[] = [
  { id: "weekly", label: "Haftalık Plan", icon: FiCalendar },
  { id: "progress", label: "Genel İlerleme", icon: FiBook },
  { id: "exams", label: "Deneme Analizi", icon: FiBarChart2 },
  { id: "school", label: "Okul Notları", icon: FiBook },
  { id: "meetings", label: "Görüşmeler", icon: FiMessageSquare },
];

export default function StudentDetailClient({
  studentId, initialView = "weekly",
}: Readonly<{
  initialView?: "weekly" | "scan" | "exams";
  studentId: string;
}>) {
  const {
    currentStudent,
    setCurrentStudent,
      setEditingStudent,
  } = useStudentStore();
  const router = useRouter();
  useAndroidBack(true, () => {
    if (window.history.length > 1) router.back();
    else router.replace("/dashboard?view=list");
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const mobile = useMobile();
  const [examFilter, setExamFilter] = useState("ALL");
  const [actionsOpen, setActionsOpen] = useState(false);
  const [selectedTab, setActiveTab] = useState<MainTab>(initialView === "weekly" ? "weekly" : "exams");
  const activeTab = !mobile && selectedTab === "meetings" ? "weekly" : selectedTab;
  const tabBar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!mobile) return;
    const bar = tabBar.current;
    const selected = bar?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (bar && selected) bar.scrollTo({ left: selected.offsetLeft - (bar.clientWidth - selected.offsetWidth) / 2 });
  }, [activeTab, mobile, isLoading]);
  const [openScan, setOpenScan] = useState(initialView === "scan");
  const [isSaving, setIsSaving] = useState(false);
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [confirmedName, setConfirmedName] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showDevelopmentReport, setShowDevelopmentReport] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [isPrintingWeekly, setIsPrintingWeekly] = useState(false);
  const saveVersionRef = useRef(0);
  const [saveResult, setSaveResult] = useState<"saved" | "error" | null>(null);

  useEffect(() => {
    const resetWeeklyPrint = () => setIsPrintingWeekly(false);
    window.addEventListener("afterprint", resetWeeklyPrint);
    return () => window.removeEventListener("afterprint", resetWeeklyPrint);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const fetchStudentDetail = async () => {
      setIsLoading(true);
      setLoadFailed(false);
      setSaveResult(null);
      saveVersionRef.current++;
      setIsSaving(false);
      try {
        await waitForSaves(studentId);
        if (controller.signal.aborted) return;
        const res = await fetch(`/api/students/${studentId}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (!res.ok) {
          if (res.status !== 404) {
            setLoadFailed(true);
            toast.error("Öğrenci bilgileri yüklenemedi.");
          }
          setCurrentStudent(null);
          return;
        }

        const data = await res.json();
        if (controller.signal.aborted) return;
        setCurrentStudent({
          ...data,
          notes: data.notes ?? "",
          topics: normalizeTopics(data.topics, data),
          weeklySelectedTopics: data.weeklySelectedTopics ?? [],
          solvedQuestionsByCourse: normalizeSolvedQuestions(
            data.solvedQuestionsByCourse,
          ),
          solvedQuestionsByTopic: normalizeSolvedQuestions(
            data.solvedQuestionsByTopic,
          ),
          weeklySolvedQuestionsByCourse: normalizeSolvedQuestions(
            data.weeklySolvedQuestionsByCourse,
          ),
          weeklySolvedQuestionsByTopic: normalizeSolvedQuestions(
            data.weeklySolvedQuestionsByTopic,
          ),
          mockExams: data.mockExams ?? [],
          schoolGrades: data.schoolGrades ?? [],
        });
      } catch (error) {
        if (controller.signal.aborted) return;
        setLoadFailed(true);
        console.error("Öğrenci detayı çekilemedi:", error);
        toast.error("Öğrenci bilgileri yüklenemedi.");
        setCurrentStudent(null);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void fetchStudentDetail();
    return () => {
      controller.abort();
      setCurrentStudent(null);
    };
  }, [studentId, setCurrentStudent]);

  const persistUpdate = useCallback(
    async (updates: ProgressUpdate, archiveWeek = false) => {
      const version = ++saveVersionRef.current;
      setIsSaving(true);
      const saved = await saveProgress(studentId, updates, archiveWeek);
      if (version === saveVersionRef.current) {
        setIsSaving(false);
        setSaveResult(saved ? "saved" : "error");
      }
      return saved;
    },
    [studentId],
  );

  const handleToggleCompletion = useCallback(
    (topicId: string, isCompleted: boolean) => {
      const student = useStudentStore.getState().currentStudent;
      if (!student) return;

      const hasTopic = student.topics.some((t) => t.id === topicId);
      const updatedTopics = hasTopic
        ? student.topics.map((t) =>
            t.id === topicId ? { ...t, isCompleted } : t,
          )
        : [...student.topics, { id: topicId, isCompleted }];

      void persistUpdate({ topics: updatedTopics });
    },
    [persistUpdate],
  );

  const handleToggleWeeklySelection = useCallback(
    (topicId: string, selected: boolean) => {
      const student = useStudentStore.getState().currentStudent;
      if (!student) return;

      const current = Array.from(new Set(student.weeklySelectedTopics ?? []));
      const updated = selected
        ? current.includes(topicId)
          ? current
          : [...current, topicId]
        : current.filter((id) => id !== topicId);

      void persistUpdate({ weeklySelectedTopics: updated });
    },
    [persistUpdate],
  );

  const handleSaveSchoolGrades = useCallback(
    (grades: SchoolExamEntry[], customSubjects?: string[]) => {
      void persistUpdate({ schoolGrades: grades, ...(customSubjects && { customSubjects }) });
    },
    [persistUpdate],
  );

  const handleAddTopicsToPlan = useCallback(
    (topicIds: string[]) => {
      const student = useStudentStore.getState().currentStudent;
      if (!student) return;

      const current = Array.from(new Set(student.weeklySelectedTopics ?? []));
      const uniqueIncoming = Array.from(new Set(topicIds));
      const newTopics = uniqueIncoming.filter((id) => !current.includes(id));
      if (newTopics.length === 0) return;

      const updated = [...current, ...newTopics];
      void persistUpdate({ weeklySelectedTopics: updated }).then(saved => {
        if (saved) toast.success(`${newTopics.length} konu haftalık plana eklendi.`);
      });
    },
    [persistUpdate],
  );

  const handleUpdateSolvedQuestions = useCallback(
    (exam: string, course: string, count: number) => {
      const student = useStudentStore.getState().currentStudent;
      if (!student) return;

      const key = getCourseKey(exam, course);
      const updated = {
        ...(student.solvedQuestionsByCourse ?? {}),
        [key]: count,
      };

      void persistUpdate({ solvedQuestionsByCourse: updated });
    },
    [persistUpdate],
  );

  const handleUpdateTopicSolvedQuestions = useCallback(
    (topicId: string, count: number) => {
      const student = useStudentStore.getState().currentStudent;
      if (!student) return;

      void persistUpdate(topicTotalUpdate(student, topicId, count));
    },
    [persistUpdate],
  );

  const handleUpdateWeeklyTopicSolvedQuestions = useCallback(
    (topicId: string, count: number) => {
      const student = useStudentStore.getState().currentStudent;
      if (!student) return;

      const updated = {
        ...(student.weeklySolvedQuestionsByTopic ?? {}),
        [weeklyKey(topicId)]: count,
      };

      void persistUpdate({ weeklySolvedQuestionsByTopic: updated });
    },
    [persistUpdate],
  );

  const handleAddMockExam = useCallback(
    async (exam: MockExam, planIds: string[] = []) => {
      const student = useStudentStore.getState().currentStudent;
      if (!student) return false;
      return persistUpdate({
        mockExams: [...(student.mockExams ?? []), exam],
        ...(planIds.length ? {
          weeklySelectedTopics: [...new Set([...student.weeklySelectedTopics, ...planIds])],
        } : {}),
      });
    },
    [persistUpdate],
  );

  const handleDeleteMockExam = useCallback(
    (examId: string) => {
      const student = useStudentStore.getState().currentStudent;
      if (!student) return;

      const updated = (student.mockExams ?? []).filter((e) => e.id !== examId);
      void persistUpdate({ mockExams: updated });
    },
    [persistUpdate],
  );

  const handleUpdateMockExam = useCallback(
    async (exam: MockExam) => {
      const student = useStudentStore.getState().currentStudent;
      if (!student) return false;

      const updated = (student.mockExams ?? []).map((e) =>
        e.id === exam.id ? exam : e,
      );
      return persistUpdate({ mockExams: updated });
    },
    [persistUpdate],
  );

  const handleActual = (id: string, value: number) => {
    const student = useStudentStore.getState().currentStudent;
    if (!student) return;
    const updates = weeklyAnswerUpdate(student, id, value);
    if (updates.solvedQuestionsByTopic[weeklyKey(id)] > 100_000) {
      toast.error("Konunun toplam soru sayısı 100.000’i aşamaz.");
      return;
    }
    void persistUpdate(updates);
  };

  const handleResetWeeklyPlan = useCallback(async () => {
    const updates: ProgressUpdate = {
      weeklyNote: "",
      weeklySelectedTopics: [],
      weeklyActualByTopic: {},
      weeklySolvedQuestionsByCourse: {},
      weeklySolvedQuestionsByTopic: {},
    };
    const saved = await persistUpdate(updates, true);
    if (saved) {
      toast.success("Haftalık plan sıfırlandı.");
    }
  }, [persistUpdate]);

  const handleWeeklyPrint = () => {
    if (mobile || isAndroidApp()) return setPdfOpen(true);
    printWeek();
  };

  const printWeek = () => {
    setIsPrintingWeekly(true);
    requestAnimationFrame(() => {
      window.print();
    });
  };

  const handleArchiveStudent = async () => {
    if (!currentStudent?._id) return;

    setIsDeleting(true);
    try {
      await changeStudent(currentStudent, { archive: true });
      toast.success("Öğrenci arşive alındı.");
      router.push("/dashboard");
    } catch (error) {
      setShowArchiveConfirm(false);
      toast.error(error instanceof Error ? error.message : "Arşivleme başarısız.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (
      isDeleting || isSaving || !deleteTarget || deleteTarget._id !== studentId ||
      !confirmedName.trim() || confirmedName.trim() !== deleteTarget.name
    ) return;

    setIsDeleting(true);
    try {
      await deleteStudent(deleteTarget, { confirmedName: confirmedName.trim() });
      toast.success(`${deleteTarget.name} kalıcı olarak silindi.`);
      router.replace("/dashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Öğrenci silinemedi.");
    } finally {
      setDeleteTarget(null);
      setIsDeleting(false);
    }
  };

  const navigation = (
    <div className="md:hidden">
      <MobileNav tab="list" navigate={tab =>
        router.push(tab === "summary" ? "/dashboard" : "/dashboard?view=" + tab)} />
    </div>
  );

  if (isLoading) {
    return <><StudentDetailSkeleton />{navigation}</>;
  }

  if (!currentStudent || currentStudent._id !== studentId) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-slate-700">
          {loadFailed ? "Öğrenci bilgileri yüklenemedi" : "Öğrenci bulunamadı"}
        </h2>
        {loadFailed && (
          <button className="btn-primary block mx-auto" onClick={() => window.location.reload()}>Tekrar dene</button>
        )}
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 mt-4 font-medium"
        >
          <FiArrowLeft />
          Dashboard&apos;a Dön
        </Link>
      </div>
    );
  }

  const overallProgress = getOverallProgress(
    currentStudent.topics,
    currentStudent.grade,
    currentStudent.field, currentStudent.courseKeys, currentStudent,
  );
  const week = describeWeek(currentStudent);
  const { actual, target, percent } = weekTotals(week);
  const weeklyProgress = (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap justify-between gap-2 font-semibold">
        <span>Haftalık hedef</span>
        <span>{percent === null ? "Hedef yok" : "%" + percent}</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-teal-600" style={{width: Math.min(100, percent ?? 0) + "%"}} />
      </div>
      <div className="flex flex-wrap justify-between gap-x-2 text-xs text-slate-600">
        <span>{actual} / {target} soru</span>
        {target > 0 && <span>{actual >= target ? "Hedef tamamlandı" : (target - actual) + " soru kaldı"}</span>}
      </div>
    </div>
  );
  const weeklySelected = [...new Set(currentStudent.weeklySelectedTopics)];
  const solvedQuestions = currentStudent.solvedQuestionsByCourse ?? {};
  const solvedQuestionsByTopic = currentStudent.solvedQuestionsByTopic ?? {};
  const weeklySolvedQuestions =
    currentStudent.weeklySolvedQuestionsByCourse ?? {};
  const weeklySolvedQuestionsByTopic =
    currentStudent.weeklySolvedQuestionsByTopic ?? {};
  const mockExams = currentStudent.mockExams ?? [];

  const circumference = 2 * Math.PI * 42;
  const strokeDashoffset =
    circumference - (overallProgress / 100) * circumference;

  const gradeBadgeText = (() => {
    if (currentStudent.track === "LGS") return "8. Sınıf (LGS)";
    const g = currentStudent.grade || "12";
    const fieldMap: Record<string, string> = {
      sayisal: "SAY",
      "esit-agirlik": "EA",
      sozel: "SÖZ",
      dil: "DİL",
    };
    const fText =
      currentStudent.field && fieldMap[currentStudent.field]
        ? ` · ${fieldMap[currentStudent.field]}`
        : "";
    if (g === "9") return "9. Sınıf";
    if (g === "10") return "10. Sınıf";
    if (g === "11") return `11. Sınıf${fText}`;
    if (g === "mezun") return `Mezun${fText}`;
    return `12. Sınıf (YKS)${fText}`;
  })();

  return (
    <>
    <PageTransition fadeOnly>
      <div className="mobile-dashboard space-y-6 max-md:space-y-3 max-md:pb-24 max-md:pt-[env(safe-area-inset-top)] print:hidden w-full min-w-0 overflow-x-hidden">
        {/* Hero header */}
        <div className="card-premium overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />
          <div className="p-4 sm:p-6 flex flex-col gap-6 max-md:gap-3">
            <div className="min-w-0 w-full">
              <Link
                href={mobile ? "/dashboard?view=list" : "/dashboard"}
                className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-blue-600 mb-3 max-md:text-blue-700 max-md:min-h-10 font-medium transition-colors"
              >
                <FiArrowLeft className="text-xs" />
                {mobile ? "Öğrenciler" : "Geri Dön"}
              </Link>
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-xl sm:text-2xl font-bold text-white shadow-lg shadow-blue-500/25 shrink-0">
                  {currentStudent.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-3xl font-bold text-slate-900 tracking-tight truncate">
                      {currentStudent.name}
                    </h1>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0">
                      {gradeBadgeText}
                    </span>
                  </div>
                  <p className="text-slate-500 mt-0.5 font-medium flex items-center gap-1.5 min-w-0">
                    <FiTrendingUp className="text-blue-500 shrink-0" />
                    <span className="truncate">
                      Hedef: {currentStudent.target || "Belirtilmedi"}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center justify-between gap-4 w-full">
              <div className="max-md:hidden relative w-20 h-20 sm:w-24 sm:h-24 shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 96 96">
                  <circle
                    cx="48"
                    cy="48"
                    r="42"
                    fill="none"
                    stroke="#f1f5f9"
                    strokeWidth="6"
                  />
                  <motion.circle
                    cx="48"
                    cy="48"
                    r="42"
                    fill="none"
                    stroke="url(#progressGradient)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: 1, ease: "easeOut" }}
                  />
                  <defs>
                    <linearGradient
                      id="progressGradient"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor="#2563eb" />
                      <stop offset="100%" stopColor="#6366f1" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl sm:text-2xl font-bold text-blue-600">
                    %{overallProgress}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">
                    İlerleme
                  </span>
                </div>
              </div>

              <div className="hidden md:block w-64 shrink-0">{weeklyProgress}</div>
              <div className="flex min-w-0 flex-col items-center md:items-end gap-2 w-full md:flex-1">
                {!isSaving && saveResult === "saved" && (
                  <span role="status" className="text-xs text-emerald-700">Kaydedildi</span>
                )}
                {!isSaving && saveResult === "error" && (
                  <button onClick={() => window.location.reload()} className="text-xs text-red-700 underline">
                    Kaydedilemedi · Güncel verileri yükle
                  </button>
                )}
                {isSaving && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-xs text-blue-500 font-medium animate-pulse-soft"
                  >
                    Kaydediliyor...
                  </motion.span>
                )}
                <div className="flex md:hidden w-full items-center justify-between border-t border-slate-100 pt-1">
                  <span className="text-sm font-semibold text-blue-700">Genel konu · %{overallProgress}</span>
                  <button className="min-h-11 px-2 text-sm font-semibold text-slate-700"
                    aria-expanded={actionsOpen} onClick={() => setActionsOpen(!actionsOpen)}>
                    Öğrenci işlemleri {actionsOpen ? "−" : "+"}
                  </button>
                </div>
                <div className="w-full md:hidden space-y-2 text-sm">
                  <div className="h-1.5 rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-blue-600" style={{width: overallProgress + "%"}} />
                  </div>
                  {weeklyProgress}
                </div>
                <div className={`flex flex-wrap items-center justify-center sm:justify-end gap-2 w-full sm:w-auto max-md:[&>button]:min-h-11 ${actionsOpen ? "" : "max-md:hidden"}`}>
                  <button
                    disabled={isSaving}
                    onClick={() => setShowDevelopmentReport(true)}
                    className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors font-medium"
                  >
                    <FiFileText />
                    Gelişim Raporu (PDF)
                  </button>
                  <button
                    disabled={isSaving}
                    onClick={() => setEditingStudent(currentStudent)}
                    className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors font-medium"
                  >
                    <FiEdit2 />
                    Düzenle
                  </button>
                  <button
                    disabled={isSaving || isDeleting}
                    onClick={() => setShowArchiveConfirm(true)}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-800 hover:bg-slate-100 px-3 py-1.5 rounded-lg transition-colors font-medium"
                  >
                    <FiArchive />
                    Arşivle
                  </button>
                  <button
                    type="button"
                    disabled={isSaving || isDeleting}
                    onClick={() => {
                      setConfirmedName("");
                      setDeleteTarget(currentStudent);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors font-medium"
                  >
                    <FiTrash2 />
                    Kalıcı sil
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {currentStudent.notes?.trim() ? (
          <div className="card-premium p-4 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
              Notlar
            </p>
            <p className="text-sm text-slate-700 whitespace-pre-wrap wrap-anywhere leading-relaxed">
              {currentStudent.notes.trim()}
            </p>
          </div>
        ) : null}

        <StudentTools student={currentStudent} disabled={isSaving || isDeleting} />

        {/* Tabs */}
        <div className="card-premium overflow-hidden">
          <div ref={tabBar} aria-label="Öğrenci bölümleri" role="group" className="relative flex max-md:overflow-x-auto [scrollbar-width:none] border-b border-slate-100">
            {tabs.filter(t => mobile || t.id !== "meetings").map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                aria-pressed={activeTab === id}
                onClick={() => { setOpenScan(false); setActiveTab(id); }}
                className={`relative max-md:flex-none max-md:whitespace-nowrap max-md:px-4 md:flex-1 flex items-center justify-center gap-2 py-4 text-sm font-semibold transition-colors ${
                  activeTab === id
                    ? "text-blue-700"
                    : "text-slate-500 hover:text-slate-700 hover:bg-slate-50/80"
                }`}
              >
                <Icon className="text-base" />
                <span>{mobile ? mobileLabels[id] : label}</span>
                {activeTab === id && (
                  <motion.div
                    layoutId="activeTab"
                    className="tab-indicator left-0 right-0"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
              </button>
            ))}
          </div>

          <div className="p-4 sm:p-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={JSON.stringify([activeTab, currentStudent.grade, currentStudent.field, currentStudent.courseKeys])}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                {activeTab === "meetings" ? (
                  <StudentTools student={currentStudent} disabled={isSaving || isDeleting} meetingsOnly />
                ) : activeTab === "progress" ? (
                  <GeneralProgressTab profile={currentStudent}
                    courseKeys={currentStudent.courseKeys}
                    grade={currentStudent.grade}
                    field={currentStudent.field}
                    topics={currentStudent.topics}
                    week={week}
                    onUpdateActual={handleActual}
                    solvedQuestionsByCourse={solvedQuestions}
                    solvedQuestionsByTopic={solvedQuestionsByTopic}
                    onToggleCompletion={handleToggleCompletion}
                    onUpdateSolvedQuestions={handleUpdateSolvedQuestions}
                    onUpdateTopicSolvedQuestions={
                      handleUpdateTopicSolvedQuestions
                    }
                  />
                ) : activeTab === "weekly" ? (
                  <WeeklyPlanTab
                    student={currentStudent}
                    onSavePreferences={persistUpdate}
                    onUpdateActual={handleActual}
                    weeklyNote={currentStudent.weeklyNote}
                    onSaveNote={(weeklyNote) => void persistUpdate({ weeklyNote })}
                    deadline={currentStudent.deadline}
                    courseKeys={currentStudent.courseKeys}
                    grade={currentStudent.grade}
                    field={currentStudent.field}
                    topics={currentStudent.topics}
                    weeklySelectedTopics={weeklySelected}
                    weeklySolvedQuestionsByCourse={weeklySolvedQuestions}
                    weeklySolvedQuestionsByTopic={weeklySolvedQuestionsByTopic}
                    onToggleWeeklySelection={handleToggleWeeklySelection}
                    onRemoveSchoolAssignments={ids => {
                      const student = useStudentStore.getState().currentStudent;
                      if (student?.track === "LGS") void persistUpdate(removeSchoolAssignments(student, ids));
                    }}
                    onUpdateWeeklyTopicSolvedQuestions={
                      handleUpdateWeeklyTopicSolvedQuestions
                    }
                    onPrint={handleWeeklyPrint}
                    onResetWeeklyPlan={() => setShowResetConfirm(true)}
                  />
                ) : activeTab === "school" ? (
                  currentStudent.track === "LGS" ?
                  <LgsSchoolGrades student={currentStudent} entries={currentStudent.schoolGrades}
                    onSave={handleSaveSchoolGrades} disabled={isSaving} /> :
                  <SchoolGradesTab
                    grade={currentStudent.grade}
                    schoolGrades={currentStudent.schoolGrades}
                    customSubjects={currentStudent.customSubjects}
                    isSaving={isSaving}
                    onSave={handleSaveSchoolGrades}
                  />
                ) : (
                  <MockExamTab student={currentStudent} filterType={examFilter} setFilterType={setExamFilter} openScan={openScan} onScanClose={() => setOpenScan(false)}
                    studentName={currentStudent.name}
                    target={currentStudent.target}
                    grade={currentStudent.grade}
                    field={currentStudent.field}
                    mockExams={mockExams.filter(e => Boolean(e.lgs) === (currentStudent.track === "LGS"))}
                    weeklySelectedTopics={weeklySelected}
                    onAddTopicsToPlan={handleAddTopicsToPlan}
                    onAddExam={handleAddMockExam}
                    onUpdateExam={handleUpdateMockExam}
                    onDeleteExam={handleDeleteMockExam}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {pdfOpen && <WeeklyPdfDialog student={currentStudent} onClose={() => setPdfOpen(false)}
        onPrint={() => { setPdfOpen(false); printWeek(); }} />}
      <WeeklyPlanPrintView
        track={currentStudent.track}
        foreignLanguage={currentStudent.foreignLanguage}
        weeklyNote={currentStudent.weeklyNote}
        courseKeys={currentStudent.courseKeys}
        grade={currentStudent.grade}
        field={currentStudent.field}
        studentName={currentStudent.name}
        weeklySelectedTopics={weeklySelected}
        weeklySolvedQuestionsByCourse={weeklySolvedQuestions}
        weeklySolvedQuestionsByTopic={weeklySolvedQuestionsByTopic}
        printVisible={isPrintingWeekly}
      />

      <DevelopmentReportModal
        examFilter={examFilter}
        student={currentStudent}
        isOpen={showDevelopmentReport}
        onClose={() => setShowDevelopmentReport(false)}
        studentId={currentStudent._id}
        studentName={currentStudent.name}
        grade={currentStudent.grade}
        field={currentStudent.field}
        target={currentStudent.target}
        parentEmail={currentStudent.parentEmail}
        reportToken={currentStudent.reportToken}
        topics={currentStudent.topics}
        solvedQuestionsByCourse={solvedQuestions}
        solvedQuestionsByTopic={solvedQuestionsByTopic}
        mockExams={mockExams}
        schoolGrades={currentStudent.schoolGrades}
      />

      <AddStudentModal />

      <ConfirmModal
        isOpen={showArchiveConfirm}
        title="Öğrenciyi arşivle"
        message={`"${currentStudent.name}" arşive alınsın mı? Rapor bağlantısı kapanır. Öğrenciyi arşivden geri alabilirsiniz.`}
        confirmLabel="Arşivle"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleArchiveStudent}
        onCancel={() => !isDeleting && setShowArchiveConfirm(false)}
      />

      <ConfirmModal
        isOpen={!!deleteTarget && deleteTarget._id === studentId}
        title="Öğrenciyi kalıcı olarak sil"
        message="Öğrenci kaydı, ödevler, konu ilerlemesi, denemeler, notlar ve görüşmeler silinecek. Bu işlem geri alınamaz."
        confirmation={{
          expected: deleteTarget?.name ?? "",
          value: confirmedName,
          onChange: setConfirmedName,
        }}
        confirmLabel="Kalıcı sil"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handlePermanentDelete}
        onCancel={() => !isDeleting && setDeleteTarget(null)}
      />

      <ConfirmModal
        isOpen={showResetConfirm}
        title="Haftayı Sıfırla"
        message={weeklySelected.length
          ? "Bu haftanın konuları, hedefleri ve çözülen soru sayıları deneme analizi ve Excel için saklanacak. Öğretmen notu silinecek. Yeni plan boş başlayacak. Genel toplam değişmeyecek."
          : "Bu haftanın öğretmen notu silinecek. Genel toplam değişmeyecek."}
        confirmLabel="Haftayı Sıfırla"
        variant="danger"
        onConfirm={() => {
          setShowResetConfirm(false);
          void handleResetWeeklyPlan();
        }}
        onCancel={() => setShowResetConfirm(false)}
      />
    </PageTransition>
    {navigation}
    </>
  );
}
