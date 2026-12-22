"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { StudentProfile } from "@/data/examTemplates";
import type {
  CourseSolvedQuestions,
  TopicProgress,
} from "@/store/useStudentStore";
import {
  getCourseKey,
  getProfileCurriculum,
  getCourseGeneralSolvedCount,
  getTopicSolvedCount,
} from "@/utils/curriculum";
import CourseSolvedQuestionsInput from "@/components/CourseSolvedQuestionsInput";
import { FiCheck, FiSearch } from "react-icons/fi";

import ExtraTopicProgress from "@/components/ExtraTopicProgress";
import type { describeWeek } from "@/utils/weekly";

type Props = {
  profile: StudentProfile;
  week: ReturnType<typeof describeWeek>;
  onUpdateActual: (id: string, count: number) => void;
  courseKeys?: string[];
  grade?: string;
  field?: string;
  topics: TopicProgress[];
  solvedQuestionsByCourse: CourseSolvedQuestions;
  solvedQuestionsByTopic: CourseSolvedQuestions;
  onToggleCompletion: (topicId: string, isCompleted: boolean) => void;
  onUpdateSolvedQuestions: (
    exam: string,
    course: string,
    count: number,
  ) => void;
  onUpdateTopicSolvedQuestions: (topicId: string, count: number) => void;
};

export default function GeneralProgressTab({
  profile, courseKeys, grade,
  field,
  topics,
  solvedQuestionsByCourse,
  solvedQuestionsByTopic,
  week,
  onUpdateActual,
  onToggleCompletion,
  onUpdateSolvedQuestions,
  onUpdateTopicSolvedQuestions,
}: Props) {
  const weeklyItems = new Map(week.items.map((item) => [item.id, item]));
  const studentCurriculum = getProfileCurriculum({ ...profile, grade, field, courseKeys });
  const curriculumIds = new Set(
    Object.values(studentCurriculum).flatMap((courses) =>
      Object.values(courses).flatMap((items) => items.map((item) => item.id)),
    ),
  );
  const examSections = Object.keys(studentCurriculum);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [selectedExam, setSelectedExam] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const activeExam =
    selectedExam && examSections.includes(selectedExam)
      ? selectedExam
      : (examSections[0] ?? "TYT");

  const selectExam = (exam: string) => {
    setSelectedExam(exam);
    setSearchTerm("");
  };

  const getTopicProgress = (topicId: string) =>
    topics.find((t) => t.id === topicId)?.isCompleted ?? false;

  const activeCurriculum =
    studentCurriculum[activeExam] ?? Object.values(studentCurriculum)[0] ?? {};
  const query = searchTerm.trim().toLowerCase();
  const extraTopics = profile.track === "LGS" ? [] : week.items.filter(
    (item) => !curriculumIds.has(item.id) && item.title.toLowerCase().includes(query),
  );
  const hasSearchMatches =
    extraTopics.length > 0 ||
    !query ||
    Object.values(activeCurriculum).some((courseTopics) =>
      courseTopics.some((topic) => topic.title.toLowerCase().includes(query)),
    );

  return (
    <div>
      {examSections.length > 1 && (
        <div className="inline-flex max-md:flex-wrap p-1 bg-slate-100 rounded-xl mb-6">
          {examSections.map((exam) => (
            <button
              key={exam}
              onClick={() => selectExam(exam)}
              className={`relative px-6 py-2 text-sm font-semibold rounded-lg transition-colors ${
                activeExam === exam
                  ? "text-blue-700"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {activeExam === exam && (
                <motion.div
                  layoutId="examTab"
                  className="absolute inset-0 bg-white rounded-lg shadow-sm"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <span className="relative">{exam} Konuları</span>
            </button>
          ))}
        </div>
      )}

      <div className="relative mb-6">
        <FiSearch className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Konu ara..."
          className="input-premium input-with-icon"
          aria-label="Konu ara"
        />
      </div>

      {!hasSearchMatches ? (
        <p className="text-sm text-slate-500 text-center py-10">
          Eşleşen konu bulunamadı.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Object.entries(activeCurriculum).map(
            ([courseName, courseTopics], idx) => {
              const completed = courseTopics.filter(t => getTopicProgress(t.id)).length;
              const total = courseTopics.length;
              const progress = { completed, total, percentage: total ? Math.round(100 * completed / total) : 0 };
              const generalSolved = getCourseGeneralSolvedCount(
                solvedQuestionsByCourse,
                activeExam,
                courseName,
              );
              const solvedCount = courseTopics.reduce(
                (sum, t) => sum + getTopicSolvedCount(solvedQuestionsByTopic, t.id), generalSolved,
              );
              const key = getCourseKey(activeExam, courseName);
              const open = !!query || expanded === key;
              const visibleTopics = query
                ? courseTopics.filter((topic) =>
                    topic.title.toLowerCase().includes(query),
                  )
                : courseTopics;

              if (query && visibleTopics.length === 0) return null;
              if (profile.track === "LGS" && !total) return (
                <div key={key} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <h3 className="font-bold">{courseName}</h3>
                  <p className="mt-2 text-sm text-slate-600">Bu yabancı dil için hazır konu listesi tanımlı değil; deneme netleri ders bazlı takip edilir.</p>
                </div>
              );

              return (
                <motion.div
                  key={getCourseKey(activeExam, courseName)}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 hover:border-blue-100 hover:bg-white transition-all"
                >
                  <div>
                    <button type="button" disabled={!!query} aria-expanded={open}
                      onClick={() => setExpanded(open ? null : key)}
                      className="md:hidden flex items-center justify-between text-left gap-2 min-h-12 w-full mb-2">
                      <span className="font-bold">{courseName}
                        <span className="block text-xs text-blue-700">{progress.completed}/{progress.total} konu · {solvedCount} soru</span>
                      </span>
                      {!query && <span className="text-xl text-blue-700">{open ? "−" : "+"}</span>}
                    </button>
                    <div className="max-md:hidden flex justify-between items-center mb-2">
                      <h3 className="font-bold text-base text-slate-800">
                        {courseName}
                      </h3>
                      <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                        {progress.completed}/{progress.total}
                      </span>
                    </div>
                    <div className="progress-bar mb-1">
                      <motion.div
                        className="progress-bar-fill"
                        initial={{ width: 0 }}
                        animate={{ width: `${progress.percentage}%` }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                      />
                    </div>
                    <p className="text-xs text-slate-400 mb-3">
                      %{progress.percentage} tamamlandı
                    </p>
                    <div className="max-md:hidden">
                    <CourseSolvedQuestionsInput
                      label="Toplam çözülen soru"
                      value={solvedCount}
                      onChange={() => {}}
                      disabled
                    />
                    </div>
                  </div>

                  <div className={`space-y-1 mt-4 md:max-h-64 md:overflow-y-auto md:pr-1 ${open ? "" : "max-md:hidden"}`}>
                    {visibleTopics.map((topic) => {
                      const isCompleted = getTopicProgress(topic.id);
                      const topicSolved = getTopicSolvedCount(
                        solvedQuestionsByTopic,
                        topic.id,
                      );
                      const weeklyItem = weeklyItems.get(topic.id);
                      const isWorking =
                        !isCompleted && (weeklyItem || topicSolved > 0);
                      const workingBadgeLabel =
                        topicSolved > 0 ? "Çalışılıyor" : "Planda";

                      return (
                        <div
                          key={topic.id}
                          className={`flex flex-wrap items-start gap-3 p-2.5 rounded-lg transition-all ${
                            isCompleted
                              ? "bg-green-50/60 border border-green-100"
                              : isWorking
                                ? "bg-amber-50/70 border border-amber-200 shadow-2xs"
                                : "hover:bg-white border border-transparent hover:border-slate-100"
                          }`}
                        >
                          <label className="relative mt-0.5 shrink-0 cursor-pointer max-md:flex max-md:items-center max-md:gap-2 max-md:min-h-11 max-md:w-full">
                            <input
                              type="checkbox"
                              checked={isCompleted}
                              onChange={() =>
                                onToggleCompletion(topic.id, !isCompleted)
                              }
                              aria-label={topic.title}
                              className="sr-only peer"
                            />
                            <div
                              className={`w-4 h-4 max-md:size-6 shrink-0 peer-focus-visible:ring-2 rounded border-2 flex items-center justify-center transition-all ${
                                isCompleted
                                  ? "bg-green-500 border-green-500"
                                  : isWorking
                                    ? "border-amber-400 bg-white hover:border-amber-500"
                                    : "border-slate-300 bg-white"
                              }`}
                            >
                              {isCompleted && (
                                <FiCheck className="text-white text-[10px]" />
                              )}
                            </div>
                            <span className={`md:hidden text-sm ${isCompleted ? "line-through text-slate-500" : ""}`}>{topic.title}</span>
                          </label>
                          <div className="flex-1 min-w-0 flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`max-md:hidden text-sm leading-snug ${
                                isCompleted
                                  ? "line-through text-slate-400"
                                  : isWorking
                                    ? "text-slate-800 font-medium"
                                    : "text-slate-700"
                              }`}
                            >
                              {topic.title}
                            </span>
                            {isWorking && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                  topicSolved > 0
                                    ? "bg-amber-100 text-amber-800 border-amber-200"
                                    : "bg-amber-100/70 text-amber-700 border-amber-200/80"
                                }`}
                              >
                                {workingBadgeLabel}
                              </span>
                            )}
                          </div>
                          {weeklyItem ? (
                            <span className="text-xs text-slate-600">
                              Genel toplam <strong>{topicSolved}</strong>
                            </span>
                          ) : (
                            <CourseSolvedQuestionsInput
                              compact
                              label={`${topic.title} genel çözülen soru`}
                              value={topicSolved}
                              onChange={(count) =>
                                onUpdateTopicSolvedQuestions(topic.id, count)
                              }
                            />
                          )}
                          {weeklyItem && (
                            <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2 text-xs text-slate-700">
                              <span>Haftalık hedef <strong>{weeklyItem.target}</strong></span>
                              <label className="flex items-center gap-1">
                                Bu hafta çözülen
                                <CourseSolvedQuestionsInput
                                  compact
                                  label={`${activeExam} ${courseName} ${topic.title} haftalık çözülen soru`}
                                  value={weeklyItem.actual}
                                  onChange={(count) => onUpdateActual(topic.id, count)}
                                />
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    <div className="flex items-start gap-3 p-2.5 rounded-lg bg-slate-100/80 border border-slate-200 mt-2">
                      <span className="flex-1 min-w-0 text-sm font-medium text-slate-600">
                        Genel
                      </span>
                      <CourseSolvedQuestionsInput
                        compact
                        label="Genel çözülen soru"
                        value={generalSolved}
                        onChange={(count) =>
                          onUpdateSolvedQuestions(activeExam, courseName, count)
                        }
                      />
                    </div>
                  </div>
                </motion.div>
              );
            },
          )}
          {extraTopics.length > 0 && (
            <ExtraTopicProgress items={extraTopics} onUpdateActual={onUpdateActual} />
          )}
        </div>
      )}
    </div>
  );
}
