import { resolveLgsSubjects, type PlanPreferences } from "@/data/lgsSubjects";
import type { StudentProfile } from "@/data/examTemplates";
import type { Student, WeeklyRecord } from "@/store/useStudentStore";
import { getCourseGeneralSolvedCount, getCourseKey, getProfileTopics, getTopicMeta } from "./curriculum";

// MongoDB map keys cannot contain periods. Keep the original ID for labels.
export function weeklyKey(id: string) {
  return (id.startsWith("custom::") || id.startsWith("lgs-plan:")) ? id.replaceAll("%", "%25").replaceAll(".", "%2E") : id;
}

export function topicIdFromKey(key: string) {
  return (key.startsWith("custom::") || key.startsWith("lgs-plan:")) ? key.replaceAll("%2E", ".").replaceAll("%25", "%") : key;
}

export function lgsAssignmentSubjects(student: StudentProfile & PlanPreferences) {
  return resolveLgsSubjects(student).filter(s => s.isTrackedInWeeklyPlan &&
    (!s.isExamSubject || (s.key === "LGS-Dil" && (student.foreignLanguage ?? "EN") !== "EN")));
}

// Include the original labels in the ID. Removing an elective never orphans
// existing homework, archived weeks, or the counters under weeklyKey(id).
export function assignmentId(course: string, note: string) {
  return "lgs-plan:" + JSON.stringify([course, note.trim() || "Genel çalışma"]);
}

export function assignmentMeta(id: string) {
  if (!id.startsWith("lgs-plan:")) return;
  try {
    const pair = JSON.parse(id.slice("lgs-plan:".length));
    if (Array.isArray(pair) && pair.length === 2 && pair.every(v => typeof v === "string" && v.trim())) {
      const [course, title] = pair as string[];
      return { id, course, title, exam: course === "Yabancı Dil" ? "LGS" : "Okul" };
    }
  } catch {
    // A malformed historical ID is still removable from the plan.
  }
}

type WeekInput = Partial<Pick<Student,
  "weeklySelectedTopics" | "weeklySolvedQuestionsByCourse" |
  "weeklySolvedQuestionsByTopic" | "weeklyActualByTopic" | "courseKeys" | "track" | "foreignLanguage"
>> & { grade?: string; field?: string };

// Only clear this week's counters. Previously solved questions still count toward lifetime work.
export function removeSchoolAssignments(student: Student, ids: string[]) {
  const removed = new Set(ids);
  const courses = new Set<string>();
  const targets = { ...student.weeklySolvedQuestionsByTopic };
  const actual = { ...student.weeklyActualByTopic };
  const weeklySelectedTopics = student.weeklySelectedTopics.filter(id => {
    if (!removed.has(id)) return true;
    const meta = assignmentMeta(id);
    if (meta?.exam !== "Okul") return true;
    courses.add(meta.course);
    delete targets[weeklyKey(id)];
    delete actual[weeklyKey(id)];
    return false;
  });
  for (const id of weeklySelectedTopics) {
    const meta = assignmentMeta(id);
    if (meta?.exam === "Okul") courses.delete(meta.course);
  }
  const general = { ...student.weeklySolvedQuestionsByCourse };
  for (const course of courses) delete general[getCourseKey("Okul", course)];
  return {
    weeklySelectedTopics,
    weeklySolvedQuestionsByCourse: general,
    weeklySolvedQuestionsByTopic: targets,
    weeklyActualByTopic: actual,
  };
}

export function describeWeek(student: WeekInput) {
  const active = new Map(getProfileTopics(student).map(t => [t.id, t]));
  const items = [...new Set(student.weeklySelectedTopics)].map(id => {
    const priorLanguage = student.track === "LGS" && (student.foreignLanguage ?? "EN") !== "EN"
      && id.startsWith("LGS-Dil-en-");
    const meta = priorLanguage
      ? { id, exam: "LGS", course: "Yabancı Dil", title: "Önceki dil çalışması" }
      : active.get(id) ?? assignmentMeta(id) ?? getTopicMeta(id) ??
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
