"use client";

import type { Student } from "@/store/useStudentStore";
import type { PlanPreferences } from "@/data/lgsSubjects";
import LgsSubjectSettings from "./LgsSubjectSettings";
import { toast } from "sonner";
import { todayTR } from "@/utils/academic";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import type {
  CourseSolvedQuestions,
  TopicProgress,
} from "@/store/useStudentStore";
import {
  getProfileTopics, isTopicCompleted,
  getTopicSolvedCount,
} from "@/utils/curriculum";
import { assignmentId, lgsAssignmentSubjects, courseTarget, describeWeek, weekTotals, weeklyKey } from "@/utils/weekly";
import { getPacingWarnings } from "@/utils/pacing";
import PacingAlert from "@/components/PacingAlert";
import { useConfirm } from "@/components/ConfirmProvider";
import CourseSolvedQuestionsInput from "@/components/CourseSolvedQuestionsInput";
import {
  FiPrinter,
  FiCheckCircle,
  FiRotateCcw,
  FiTrash2,
} from "react-icons/fi";

type Props = {
  student: Student;
  onSavePreferences: (changes: PlanPreferences) => Promise<boolean>;
  onUpdateActual: (id: string, count: number) => void;
  weeklyNote?: string;
  onSaveNote: (note: string) => void;
  deadline?: string;
  courseKeys?: string[];
  grade?: string;
  field?: string;
  topics: TopicProgress[];
  weeklySelectedTopics: string[];
  weeklySolvedQuestionsByCourse: CourseSolvedQuestions;
  weeklySolvedQuestionsByTopic: CourseSolvedQuestions;
  onToggleWeeklySelection: (topicId: string, selected: boolean) => void;
  onRemoveSchoolAssignments: (ids: string[]) => void;
  onUpdateWeeklyTopicSolvedQuestions: (topicId: string, count: number) => void;
  onPrint: () => void;
  onResetWeeklyPlan: () => void;
};

export default function WeeklyPlanTab({
  student, onSavePreferences, onUpdateActual,
  weeklyNote = "", onSaveNote,
  deadline, courseKeys, grade,
  field,
  topics,
  weeklySelectedTopics,
  weeklySolvedQuestionsByCourse,
  weeklySolvedQuestionsByTopic,
  onToggleWeeklySelection,
  onRemoveSchoolAssignments,
  onUpdateWeeklyTopicSolvedQuestions,
  onPrint,
  onResetWeeklyPlan,
}: Props) {
  const ask = useConfirm();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const note = draft ?? weeklyNote;
  const dirty = note.trim() !== weeklyNote;
  const empty = !weeklySelectedTopics.length && !note.trim();

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const lgs = student.track === "LGS";
  const incompleteTopics = getProfileTopics(student).filter(t => !isTopicCompleted(t.id, topics));
  const options = lgs ? lgsAssignmentSubjects(student) : [];
  const warnings = getPacingWarnings(
    topics,
    weeklySelectedTopics,
    undefined,
    deadline ? new Date(deadline + "T23:59:59+03:00") : undefined,
    grade, field, courseKeys, student,
  );

  const week = describeWeek(student);
  const totals = weekTotals(week);
  const available = new Set(incompleteTopics.map(t => t.id));
  const visible = [...week.items.filter(t => !available.has(t.id)), ...incompleteTopics];
  const grouped = visible.reduce<
    Record<string, typeof incompleteTopics>
  >((acc, topic) => {
    const key = `${topic.exam} - ${topic.course}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(topic);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Bu Haftanın Planı
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {lgs ? "Konu seçin veya ders için ödev ekleyin. Hedef ve çözülen soru sayısını bu ekranda güncelleyebilirsiniz." :
              "Konuyu seçip soru hedefini girin. Çözülen soru sayısını İlerleme sekmesine girin."}
          </p>
        </div>
        <div className="flex max-md:flex-wrap items-center gap-2 shrink-0">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onResetWeeklyPlan}
            disabled={empty}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-slate-700 text-sm font-semibold rounded-xl hover:bg-red-50 hover:text-red-600 border border-slate-200 hover:border-red-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
            title="Mevcut planı kaydet ve haftayı sıfırla"
          >
            <FiRotateCcw />
            Haftayı Sıfırla
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onPrint}
            disabled={empty}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-xl hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
          >
            <FiPrinter />
            PDF / Yazdır
          </motion.button>
        </div>
      </div>

      <section className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-sm text-indigo-950">Bu hafta · {week.items.length} konu</strong>
          <span className="text-sm font-semibold text-indigo-800">
            Toplam hedef · {totals.target} soru
          </span>
        </div>
      </section>
      {deadline && <p className="text-sm font-semibold text-indigo-800">
        Konu bitirme hedefi · {deadline.split("-").reverse().join(".")}
        {deadline < todayTR() && " · Hedef tarihi geçti"}
      </p>}
      <PacingAlert warnings={warnings} />
      {lgs && <>
        <LgsSubjectSettings student={student} onSave={onSavePreferences} />
        {options.length > 0 && (
          <form className="rounded-xl border border-slate-200 p-4" onSubmit={event => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const course = String(form.get("course"));
            const id = assignmentId(course, String(form.get("note")));
            if (id.length > 300 || weeklyKey(id).length > 300) return toast.error("Ders veya ödev adını kısaltın.");
            if (weeklySelectedTopics.includes(id)) return toast.error("Bu ödev zaten planda.");
            onToggleWeeklySelection(id, true);
            setExpanded((course === "Yabancı Dil" ? "LGS" : "Okul") + " - " + course);
            event.currentTarget.reset();
          }}>
            <h3 className="mb-2 font-semibold">Okul dersi veya serbest ödev</h3>
            <div className="grid items-end gap-2 text-sm sm:grid-cols-[1fr_1.5fr_auto]">
              <label className="min-w-0">Ders
                <select className="input-premium" name="course">
                  {options.map(s => <option key={s.key} value={s.name}>{s.name}</option>)}
                </select>
              </label>
              <label>Çalışma başlığı (isteğe bağlı)
                <input className="input-premium" name="note" maxLength={100} placeholder="Genel çalışma" />
              </label>
              <button className="btn-primary" type="submit">Plana ekle</button>
            </div>
          </form>
        )}
      </>}


      {visible.length === 0 ? (
        <div className="text-center py-16 rounded-xl bg-gradient-to-br from-green-50 to-emerald-50 border border-green-100">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-green-100 flex items-center justify-center">
            <FiCheckCircle className="text-3xl text-green-600" />
          </div>
          <p className="text-lg font-semibold text-green-800">
            Tüm konular tamamlanmış!
          </p>
          <p className="text-sm text-green-600 mt-1">
            Harika bir ilerleme kaydettiniz.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Object.entries(grouped).map(([group, groupTopics]) => {
            const { exam, course } = groupTopics[0];
            const school = lgs && exam === "Okul";
            const open = expanded === group;
            const selected = groupTopics.filter(t => weeklySelectedTopics.includes(t.id)).length;
            const weeklySolved = courseTarget(week, exam, course, weeklySolvedQuestionsByCourse);

            return (
              <div
                key={group}
                className={`rounded-xl border border-slate-100 bg-slate-50/50 p-4${lgs ? " min-w-0 [overflow-wrap:anywhere]" : ""}`}
              >
                <button type="button" aria-expanded={open} onClick={() => setExpanded(open ? null : group)}
                  className="md:hidden min-h-12 w-full flex items-center justify-between text-left gap-2">
                  <span className="font-semibold">{group}
                    <span className="block text-xs text-blue-700">{selected} konu seçili · {weeklySolved} soru</span>
                  </span>
                  <span className="text-xl text-blue-700">{open ? "−" : "+"}</span>
                </button>
                <div className="hidden md:block border-b border-slate-100 pb-3 mb-3">
                  <h3 className="font-bold text-base text-slate-800">
                    {group}
                  </h3>
                  <CourseSolvedQuestionsInput
                    label="Bu hafta çözülecek soru sayısı"
                    value={weeklySolved}
                    onChange={() => {}}
                    disabled
                  />
                </div>
                {school && (
                  <button type="button" className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-red-700 hover:bg-red-50"
                    aria-label={course + " dersini bu haftadan kaldır"}
                    onClick={async () => {
                      if (groupTopics.length > 1 && !await ask(
                        `${course} dersindeki ${groupTopics.length} ödev bu haftadan kaldırılsın mı? Ders tanımı ve yazılı notları korunur.`,
                        "Bu haftadan kaldır", true,
                      )) return;
                      onRemoveSchoolAssignments(groupTopics.map(t => t.id));
                    }}>
                    <FiTrash2 aria-hidden="true" /> Bu haftadan kaldır
                  </button>
                )}
                <div className={`space-y-1 md:max-h-72 md:overflow-y-auto md:pr-1 ${open ? "mt-3 md:mt-0" : "max-md:hidden"}`}>
                  {groupTopics.map((topic) => {
                    const isSelected = weeklySelectedTopics.includes(topic.id);
                    const topicWeeklySolved = getTopicSolvedCount(
                      weeklySolvedQuestionsByTopic,
                      weeklyKey(topic.id),
                    );
                    return (
                      <div
                        key={topic.id}
                        className={`flex flex-wrap items-start gap-3 p-2.5 rounded-lg transition-all ${
                          isSelected
                            ? "bg-blue-50 ring-1 ring-blue-200 border border-blue-100"
                            : "hover:bg-white border border-transparent"
                        }`}
                      >
                        {school ? (
                          <div className="flex w-full items-center justify-between gap-2 text-sm text-slate-800">
                            <span>{topic.title}</span>
                            <button type="button" aria-label={course + " · " + topic.title + " ödevini sil"}
                              className="flex size-11 shrink-0 items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
                              onClick={() => onRemoveSchoolAssignments([topic.id])}>
                              <FiTrash2 size={16} aria-hidden="true" />
                            </button>
                          </div>
                        ) : <>
                          <label
                            className="mt-0.5 shrink-0 cursor-pointer max-md:flex max-md:items-center max-md:gap-3 max-md:min-h-11 max-md:w-full"
                            aria-label={`${topic.title} seç`}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() =>
                                onToggleWeeklySelection(topic.id, !isSelected)
                              }
                              className="w-4 h-4 max-md:size-6 max-md:shrink-0 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                            />
                            <span className="md:hidden text-sm text-slate-700">{topic.title}</span>
                          </label>
                          <span className="max-md:hidden flex-1 min-w-0 text-sm text-slate-700 leading-snug">
                            {topic.title}
                          </span>
                        </>}
                        {isSelected && (
                          <div className={`flex w-full justify-end gap-3 text-xs text-slate-600${lgs ? " flex-wrap" : ""}`}>
                            {lgs && <label className="flex items-center gap-1">Çözülen
                              <CourseSolvedQuestionsInput compact label={topic.title + " çözülen"}
                                value={student.weeklyActualByTopic?.[weeklyKey(topic.id)] ?? 0}
                                onChange={value => onUpdateActual(topic.id, value)} />
                            </label>}
                            <label className="flex items-center gap-1">Hedef
                              <CourseSolvedQuestionsInput compact label={`${topic.title} hedef`}
                                value={topicWeeklySolved}
                                onChange={count => onUpdateWeeklyTopicSolvedQuestions(topic.id, count)} />
                            </label>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {weeklySelectedTopics.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="border-t border-slate-100 pt-5"
        >
          <h3 className="text-sm font-bold text-slate-700 mb-3">
            Seçilen Konular
            <span className="ml-2 text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
              {Array.from(new Set(weeklySelectedTopics)).length}
            </span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {Array.from(new Set(weeklySelectedTopics)).map((id) => {
              const meta = week.items.find(item => item.id === id);
              if (!meta) return null;
              return (
                <span
                  key={id}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-800 text-xs font-medium rounded-full border border-blue-100${lgs ? " max-w-full [overflow-wrap:anywhere]" : ""}`}
                >
                  {meta.exam} {meta.course}: {meta.title}
                  <button
                    onClick={() => lgs && meta.exam === "Okul" ? onRemoveSchoolAssignments([id]) : onToggleWeeklySelection(id, false)}
                    className="ml-0.5 w-4 h-4 flex items-center justify-center text-blue-500 hover:text-blue-900 hover:bg-blue-100 rounded-full transition-colors"
                    aria-label="Kaldır"
                  >
                    ×
                  </button>
                </span>
              );
            })}
          </div>
        </motion.div>
      )}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="weekly-note" className="text-sm font-semibold text-slate-800">
            Öğretmen Notu <span className="font-normal text-slate-500">(isteğe bağlı)</span>
          </label>
          <span className="text-xs text-slate-500">{note.length}/500</span>
        </div>
        <textarea
          id="weekly-note"
          aria-describedby="weekly-note-help"
          rows={3}
          maxLength={500}
          className="mt-2 block w-full resize-y rounded-xl border border-slate-200 p-3 text-sm text-slate-800"
          placeholder="Bu hafta paragraf sorularında süre tutmayı unutma."
          value={note}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            if (dirty) onSaveNote(note.trim());
            setDraft(null);
          }}
        />
        <p id="weekly-note-help" className="mt-2 text-xs text-slate-500">
          Alandan çıkınca kaydedilir. Öğrencinin PDF çıktısında görünür ve haftayı sıfırladığınızda silinir.
        </p>
      </section>
    </div>
  );
}
