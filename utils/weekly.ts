import type { Student, WeeklyRecord } from "@/store/useStudentStore";
import { getCourseGeneralSolvedCount, getStudentTopics, getTopicMeta } from "./curriculum";

// MongoDB map keys cannot contain periods. Keep the original ID for labels.
export function weeklyKey(id: string) {
  return id.startsWith("custom::") ? id.replaceAll("%", "%25").replaceAll(".", "%2E") : id;
}

export function topicIdFromKey(key: string) {
  return key.startsWith("custom::") ? key.replaceAll("%2E", ".").replaceAll("%25", "%") : key;
}

type WeekInput = Partial<Pick<Student,
  "weeklySelectedTopics" | "weeklySolvedQuestionsByCourse" |
  "weeklySolvedQuestionsByTopic" | "weeklyActualByTopic" | "courseKeys"
>> & { grade?: string; field?: string };

export function describeWeek(student: WeekInput) {
  const active = new Map(getStudentTopics(student.grade, student.field, student.courseKeys).map(t => [t.id, t]));
  const items = [...new Set(student.weeklySelectedTopics)].map(id => {
    const meta = active.get(id) ?? getTopicMeta(id) ??
      { id, exam: "Ek konular", course: "Diğer", title: id };
    return {
      ...meta,
      target: student.weeklySolvedQuestionsByTopic?.[weeklyKey(id)] ?? 0,
      actual: student.weeklyActualByTopic?.[weeklyKey(id)] ?? 0,
    };
  });
  const courses = new Map(items.map(t => [JSON.stringify([t.exam, t.course]), t]));
  const extraTarget = [...courses.values()].reduce((n, t) =>
    n + getCourseGeneralSolvedCount(student.weeklySolvedQuestionsByCourse, t.exam, t.course), 0);
  return { items, extraTarget };
}

export function weekTotals(week: Pick<WeeklyRecord, "items" | "extraTarget">) {
  const target = week.items.reduce((n, item) => n + item.target, week.extraTarget);
  const actual = week.items.reduce((n, item) => n + item.actual, 0);
  return { target, actual, percent: target ? Math.round(actual * 100 / target) : null };
}

export function courseTarget(week: ReturnType<typeof describeWeek>, exam: string, course: string,
  general: Student["weeklySolvedQuestionsByCourse"]) {
  const selected = week.items.filter(t => t.exam === exam && t.course === course);
  if (!selected.length) return 0;
  return selected.reduce((n, t) => n + t.target, getCourseGeneralSolvedCount(general, exam, course));
}

type TopicCounts = Pick<Student, "weeklyActualByTopic" | "solvedQuestionsByTopic">;

// Removing a topic from the plan makes its total editable again. Keep the
// retained weekly count within that total in the same save.
export function topicTotalUpdate(student: TopicCounts, id: string, total: number) {
  const key = weeklyKey(id);
  const actual = student.weeklyActualByTopic?.[key] ?? 0;
  return {
    solvedQuestionsByTopic: { ...student.solvedQuestionsByTopic, [key]: total },
    ...(actual > total && {
      weeklyActualByTopic: { ...student.weeklyActualByTopic, [key]: total },
    }),
  };
}

// Persist both counters together so correcting a weekly entry only changes
// the total by the difference. Closing a week never adds it again.
export function weeklyAnswerUpdate(
  student: TopicCounts,
  id: string,
  count: number,
) {
  const key = weeklyKey(id);
  const previous = student.weeklyActualByTopic?.[key] ?? 0;
  const total = student.solvedQuestionsByTopic?.[key] ?? 0;
  // Older records had independent inputs. A smaller total cannot include
  // the whole previous entry, so preserve it as prior work.
  const priorWork = total >= previous ? total - previous : total;
  return {
    weeklyActualByTopic: { ...student.weeklyActualByTopic, [key]: count },
    solvedQuestionsByTopic: {
      ...student.solvedQuestionsByTopic,
      [key]: priorWork + count,
    },
  };
}
