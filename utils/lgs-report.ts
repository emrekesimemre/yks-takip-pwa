import { examTemplates } from "@/data/examTemplates";
import { getCourseGeneralSolvedCount, getProfileCurriculum } from "@/utils/curriculum";
import type { MockExam, SchoolExamEntry, Student } from "@/store/useStudentStore";
import { calculateLgsResult, type EstimatedWeightedScore } from "@/utils/examScoring";
import { examSeriesKey, lgsExamLabel } from "@/utils/exam-checks";
import { formatNet } from "@/utils/deneme";
import { assignmentMeta } from "@/utils/weekly";

export function schoolPlanAssignments(ids: string[] = []) {
  return [...new Set(ids)].flatMap(id => {
    const assignment = assignmentMeta(id);
    return assignment?.exam === "Okul" ? [assignment] : [];
  });
}

export function schoolPlanCourses(ids: string[] = []) {
  return [...new Set(schoolPlanAssignments(ids).map(item => item.course))];
}

// Only the six exam courses contribute to the development report. Dashboard
// totals also include school homework and therefore have a different scope.
export function lgsReportProgress(input: Pick<Student,
  "foreignLanguage" | "topics" | "solvedQuestionsByCourse" | "solvedQuestionsByTopic"
>) {
  const { LGS } = getProfileCurriculum({ track: "LGS", foreignLanguage: input.foreignLanguage });
  const done = new Set(input.topics.filter(t => t.isCompleted).map(t => t.id));
  const courses = Object.entries(LGS).map(([name, units]) => ({
    name, total: units.length, completed: units.filter(unit => done.has(unit.id)).length,
    solved: units.reduce((sum, unit) => sum + (input.solvedQuestionsByTopic[unit.id] ?? 0),
      getCourseGeneralSolvedCount(input.solvedQuestionsByCourse, "LGS", name)),
  }));
  const total = courses.reduce((n, c) => n + c.total, 0);
  const completed = courses.reduce((n, c) => n + c.completed, 0);
  const solved = courses.reduce((n, c) => n + c.solved, 0);
  return { courses, total, completed, solved, percentage: total ? Math.round(100 * completed / total) : 0 };
}

export function reportedGrades(entries: SchoolExamEntry[], today: string) {
  return entries.filter(entry => entry.score != null || (entry.date && entry.date >= today))
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "") || a.subject.localeCompare(b.subject, "tr")
      || a.term - b.term || a.examIndex - b.examIndex);
}

export function reportGradeGroups(entries: SchoolExamEntry[], today: string) {
  const visible = reportedGrades(entries, today);
  return [
    { title: "Yaklaşan yazılılar", rows: visible.filter(g => g.score == null) },
    { title: "Girilen yazılı notları", rows: visible.filter(g => g.score != null) },
  ].filter(group => group.rows.length > 0);
}

type Attempt = Pick<MockExam, "id" | "name" | "date"> & {
  net: number;
  sessions: ReturnType<typeof calculateLgsResult>["sessionNets"];
  score: EstimatedWeightedScore;
};

export function lgsReportSeries(exams: MockExam[]) {
  const groups = new Map<string, { label: string; ceiling: number; attempts: Attempt[] }>();
  for (const exam of [...exams].sort((a, b) => a.date.localeCompare(b.date))) {
    const options = exam.lgs;
    if (!options) continue;
    // The current student profile must never re-score a past attempt.
    const result = calculateLgsResult(exam.courses, options);
    const key = examSeriesKey(exam);
    const base = lgsExamLabel({ ...options, isReligiousExempt: false });
    const mode = options.mode === "brans" ? base + " Branş" :
      options.mode === "full_90" ? "Tam Deneme" :
      examTemplates.LGS.sessions[examTemplates.LGS.modes[options.mode].sessions[0]].name;
    const label = mode + (options.isReligiousExempt ? " — DKAB Muaf" : "") + ` (${result.totalQuestions} soru)`;
    const group = groups.get(key) ?? { label, ceiling: result.totalQuestions, attempts: [] as Attempt[] };
    group.attempts.push({
      id: exam.id, name: exam.name, date: exam.date, net: result.totalNet,
      sessions: result.sessionNets, score: result.weightedScore,
    });
    groups.set(key, group);
  }
  return Array.from(groups, ([key, group]) => ({
    key, ...group,
    average: group.attempts.reduce((sum, entry) => sum + entry.net, 0) / group.attempts.length,
  }));
}

export function lgsReportDraft(exams: MockExam[]) {
  const series = lgsReportSeries(exams);
  if (!series.length) return "Henüz LGS denemesi kaydedilmedi.";
  return series.map(({ label, attempts }) => {
    const nets = attempts.slice(-3).map(attempt => formatNet(attempt.net));
    if (nets.length === 1) return `${label} · ${nets[0]} net.`;
    return `${label} · Son ${nets.length} denemede ${nets.join(" → ")} net.`;
  }).join("\n");
}
