import type { Student, MockExam } from "@/store/useStudentStore";
import { calculateExamTotalNet, formatNet } from "./deneme";
import { todayTR } from "./academic";
import { weeklyKey } from "./weekly";
import { examSeriesKey } from "@/utils/exam-checks";
import { getProfileTopics } from "./curriculum";

type Result = {
  exam: MockExam;
  date: string;
  right: number;
  wrong: number;
  blank: number;
};
const rate = (r: Result) =>
  Math.round((100 * r.right) / (r.right + r.wrong + r.blank));

export function insights(student: Student, type: string) {
  const exams = student.mockExams
    .filter((e) => examSeriesKey(e) === type)
    .sort((a, b) => b.date.localeCompare(a.date));
  const recent = exams.slice(0, 5);
  const active = new Map(
    getProfileTopics(student).map(
      (t) => [t.id, t],
    ),
  );
  const history = new Map<
    string,
    { title: string; course: string; results: Result[] }
  >();
  function collect(e: MockExam) {
    const aggregated = new Map<string, Result>();
    for (const t of e.topics?.length ? e.topics : (e.wrongTopics ?? [])) {
      const course = t.courseName || t.courseKey || "Deneme";
      const id =
        t.matchedTopicId ||
        "custom::" +
          course.replaceAll("::", "-") +
          "::" +
          t.topicName.replaceAll("::", "-");
      const row = aggregated.get(id) ?? {
        exam: e,
        date: e.date,
        right: 0,
        wrong: 0,
        blank: 0,
      };
      row.right += t.correctCount ?? 0;
      row.wrong += t.wrongCount ?? 0;
      row.blank += t.emptyCount ?? 0;
      if (!(row.right + row.wrong + row.blank)) continue;
      if (!aggregated.has(id)) {
        const entry = history.get(id) ?? {
          title: active.get(id)?.title || t.matchedTopicTitle || t.topicName,
          course,
          results: [],
        };
        entry.results.push(row);
        history.set(id, entry);
        aggregated.set(id, row);
      }
    }
  }
  exams.forEach(collect);
  const done = new Set(
    student.topics.filter((t) => t.isCompleted).map((t) => t.id),
  );
  const rows = Array.from(history, ([id, { title, course, results }]) => {
    const sample = results.filter((r) => recent.includes(r.exam)).slice(0, 5);
    const wrong = sample.reduce((n, r) => n + r.wrong, 0);
    const blank = sample.reduce((n, r) => n + r.blank, 0);
    const misses = sample.filter((r) => r.wrong + r.blank).length;
    const delta = sample.length > 1 ? rate(sample[0]) - rate(sample[1]) : null;
    const week = [...(student.weeklyHistory ?? [])]
      .reverse()
      .find((w) => w.items.some((t) => t.id === id));
    const date = week ? todayTR(new Date(week.closedAt)) : "";
    const before = results.find((r) => r.date < date);
    const after = date
      ? results.filter((r) => r.date > date).at(-1)
      : undefined;
    const key = weeklyKey(id);
    const untracked =
      !student.weeklyActualByTopic?.[key] &&
      !done.has(id) &&
      !student.solvedQuestionsByTopic?.[key] &&
      !student.weeklyHistory?.some((w) =>
        w.items.some((t) => t.id === id && t.actual > 0),
      );
    return {
      id,
      title,
      course,
      wrong,
      blank,
      misses,
      delta,
      untracked,
      seen: sample.length,
      week: week?.items.find((t) => t.id === id),
      date,
      before: before ? rate(before) : null,
      after: after ? rate(after) : null,
      target: Math.min(60, 10 * misses + (wrong ? 10 : 0)),
      planned: student.weeklySelectedTopics.includes(id),
    };
  })
    .filter((r) => r.seen || r.week)
    .sort(
      (a, b) => b.misses - a.misses || b.wrong + b.blank - a.wrong - a.blank,
    );
  const nets = recent
    .slice(0, 3)
    .reverse()
    .map((e) => formatNet(calculateExamTotalNet(e)));
  const priorities = rows.filter((r) => r.misses).slice(0, 3);
  const comment = nets.length
    ? [
        "Son " +
          nets.length +
          " sınavın netleri (eskiden yeniye) " +
          nets.join(" → ") +
          ".",
        ...priorities.map(
          (r) =>
            r.title +
            " konusunda " +
            r.seen +
            " ölçümde " +
            r.wrong +
            " yanlış ve " +
            r.blank +
            " boş var.",
        ),
        priorities.length
          ? "Bu konularda yanlışları incelemeyi ve kısa bir tekrar yapmayı öneriyorum."
          : "",
      ]
        .filter(Boolean)
        .join(" ")
    : "";
  return { rows, comment, total: recent.length };
}
