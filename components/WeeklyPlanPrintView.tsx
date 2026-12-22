import type { StudentProfile } from "@/data/examTemplates";
import { describeWeek, courseTarget, weekTotals } from "@/utils/weekly";
import type { CourseSolvedQuestions } from "@/store/useStudentStore";

type Props = StudentProfile & {
  courseKeys?: string[];
  grade?: string;
  field?: string;
  studentName: string;
  weeklyNote?: string;
  weeklySelectedTopics: string[];
  weeklySolvedQuestionsByCourse?: CourseSolvedQuestions;
  weeklySolvedQuestionsByTopic?: CourseSolvedQuestions;
  printVisible?: boolean;
  preview?: boolean;
};

export default function WeeklyPlanPrintView({
  track, foreignLanguage, courseKeys, grade, field, studentName,
  weeklyNote,
  weeklySelectedTopics,
  weeklySolvedQuestionsByCourse = {},
  weeklySolvedQuestionsByTopic = {},
  printVisible = false, preview = false,
}: Props) {
  const week = describeWeek({ track, foreignLanguage, grade, field, courseKeys, weeklySelectedTopics, weeklySolvedQuestionsByCourse, weeklySolvedQuestionsByTopic });
  const selectedTopics = week.items;

  const grouped = selectedTopics.reduce<
    Record<string, NonNullable<(typeof selectedTopics)[number]>[]>
  >((acc, topic) => {
    if (!topic) return acc;
    const key = JSON.stringify([topic.exam, topic.course]);
    if (!acc[key]) acc[key] = [];
    if (!acc[key].some((t) => t.id === topic.id)) {
      acc[key].push(topic);
    }
    return acc;
  }, {});

  const totalQuestions = weekTotals(week).target;

  if (track === "LGS") return (
    <div className={preview ? "weekly-preview" : printVisible ? "hidden print:block" : "hidden"}>
      <article data-pdf-flow="weekly" className="space-y-3 bg-white p-6 text-sm text-slate-900 [overflow-wrap:anywhere] [&>*]:break-inside-avoid">
        <header className="border-b border-indigo-200 pb-3">
          <h1 className="text-xl font-bold">Haftalık Çalışma Programı · LGS</h1>
          <p>{studentName} · {new Date().toLocaleDateString("tr-TR")} · Toplam hedef {totalQuestions} soru</p>
        </header>
        {Object.values(grouped).map(items => {
          const { exam, course } = items[0];
          const target = courseTarget(week, exam, course, weeklySolvedQuestionsByCourse);
          return (
            <section key={items[0].id} data-pdf-rows="" className="rounded-lg border border-slate-200 p-3">
              <h2 className="mb-2 font-bold text-indigo-900">{exam} · {course}{target > 0 && ` · ${target} soru`}</h2>
              {items.map(t => <div key={t.id} className="flex break-inside-avoid items-start gap-2 py-1">
                <span className="mt-0.5 size-4 shrink-0 border border-slate-600" />
                <span className="min-w-0 flex-1">{t.title}</span>
                {t.target > 0 && <span>{t.target} soru</span>}
              </div>)}
            </section>
          );
        })}
        {weeklyNote?.trim() && <section className="rounded-lg border p-3" data-pdf-rows="">
          <h2 className="font-semibold">Öğretmen Notu</h2>
          {weeklyNote.trim().split(/\r?\n/).map((line, i) => <p key={i}>{line || "\u00a0"}</p>)}
        </section>}
      </article>
    </div>
  );

  return (
    <div className={preview ? "weekly-preview" : printVisible ? "hidden print:block" : "hidden"}>
      <div className="p-8 font-sans">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-2xl font-bold text-black mb-0.5">
              Haftalık Çalışma Programı
            </h1>
            <p className="text-gray-600 font-medium">{studentName}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400">
              {new Date().toLocaleDateString("tr-TR", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
            {totalQuestions > 0 && (
              <p className="text-sm font-bold text-black mt-1">
                Toplam Hedef: {totalQuestions} soru
              </p>
            )}
          </div>
        </div>

        {selectedTopics.length === 0 ? (
          <p className="text-gray-500">Bu hafta için konu seçilmedi.</p>
        ) : (
          <div className="space-y-6">
            {Object.entries(grouped).map(([key, groupTopics]) => {
              const { exam, course } = groupTopics[0];
              const courseTotal = courseTarget(week, exam, course, weeklySolvedQuestionsByCourse);

              return (
                <div key={key}>
                  <div className="flex items-baseline justify-between border-b border-gray-300 pb-1 mb-3">
                    <h2 className="text-lg font-semibold text-black">
                      {exam} — {course}
                    </h2>
                    {courseTotal > 0 && (
                      <span className="text-sm font-bold text-black">
                        Hedef: {courseTotal} soru
                      </span>
                    )}
                  </div>
                  <ul className="space-y-2.5">
                    {groupTopics.map((topic, topicIdx) => {
                      const topicCount = topic.target;
                      return (
                        <li
                          key={`${key}__${topic.id}__${topicIdx}`}
                          className="flex items-center gap-3"
                        >
                          <span className="inline-block w-4 h-4 border-2 border-black shrink-0" />
                          <span className="text-black flex-1">
                            {topic.title}
                          </span>
                          {topicCount > 0 && (
                            <span className="text-sm text-gray-600 shrink-0">
                              {topicCount} soru
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}

        {weeklyNote?.trim() && (
          <section className="mt-6 break-inside-avoid rounded-lg border border-gray-300 p-4 text-black">
            <h2 className="font-semibold">Öğretmen Notu</h2>
            <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{weeklyNote}</p>
          </section>
        )}
        <p className="text-xs text-gray-400 mt-10 pt-4 border-t border-gray-200">
          MentorApp — Haftalık Çalışma Programı
        </p>
      </div>
    </div>
  );
}
