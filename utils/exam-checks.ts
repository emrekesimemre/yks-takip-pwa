import {
  denemeCoursesByType,
  getDenemeCourseDef,
  getDenemeCourseDefByName,
} from "@/data/denemeCourses";
import type {
  MockExam,
  MockExamCourseResult as Course,
} from "@/store/useStudentStore";

export const labelKey = (s: string) =>
  s
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("ı", "i")
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim();

export function courseKey(type: string, name: string) {
  return (
    getDenemeCourseDefByName(type, name)?.key ??
    "UNMAPPED-" + labelKey(name).replaceAll(" ", "-").slice(0, 70)
  );
}

export const count = (c: Course) => c.correct + c.wrong + c.empty;
export const tytGroups = [
  ["TYT-Fen", "TYT-Fizik", "TYT-Kimya", "TYT-Biyoloji"],
  ["TYT-Sosyal", "TYT-Tarih", "TYT-Cografya", "TYT-Felsefe", "TYT-Din"],
];

// For existing records prefer detailed rows only when all three totals agree.
export function resolveTotals(courses: Course[]) {
  let rows = courses;
  let conflict = "";
  for (const [parent, ...keys] of tytGroups) {
    const total = rows.find((c) => c.courseKey === parent && count(c));
    const parts = rows.filter((c) => keys.includes(c.courseKey) && count(c));
    if (!total || !parts.length) continue;
    const equal = (["correct", "wrong", "empty"] as const).every(
      (k) => total[k] === parts.reduce((sum, c) => sum + c[k], 0),
    );
    if (!equal)
      conflict =
        "Ana ders toplamıyla alt dersler uyuşmuyor. Karneyi kontrol edip tekrar eden satırları kaldırın.";
    rows = rows.filter((c) => (equal ? c !== total : !parts.includes(c)));
  }
  return { rows, conflict };
}

export function tytSummary(courses: Course[], parent: string) {
  const keys = tytGroups.find(group => group[0] === parent)?.slice(1) ?? [];
  const parts = courses.filter(c => keys.includes(c.courseKey) && count(c));
  if (!parts.length) return courses.find(c => c.courseKey === parent);
  return parts.reduce((sum, c) => ({
    ...sum, correct: sum.correct + c.correct, wrong: sum.wrong + c.wrong, empty: sum.empty + c.empty,
  }), { courseKey: parent, correct: 0, wrong: 0, empty: 0 });
}

export function incompleteTyt(type: string, courses: Course[]) {
  if (type !== "TYT") return "";
  const n = resolveTotals(courses).rows.reduce((sum, c) => sum + count(c), 0);
  return n > 0 && n < 120 ? `${n}/120 soru girildi. ${120 - n} soru eksik. Boşları kontrol edin.` : "";
}

export function duplicateExam(exam: MockExam, list: MockExam[]) {
  const signature = (e: MockExam) =>
    resolveTotals(e.courses)
      .rows.filter(count)
      .map((c) => [c.courseKey, c.correct, c.wrong, c.empty].join("/"))
      .sort()
      .join("|");
  const scores = signature(exam);
  return list.some(
    (e) =>
      e.id !== exam.id &&
      e.type === exam.type &&
      e.date === exam.date &&
      (labelKey(e.name) === labelKey(exam.name) ||
        (!!scores && scores === signature(e))),
  );
}

export function examError(e: MockExam) {
  if (!e.name.trim() || !Object.hasOwn(denemeCoursesByType, e.type))
    return "Deneme adını ve türünü kontrol edin.";
  const date = new Date(e.date);
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== e.date)
    return "Geçerli sınav tarihini seçin.";
  const { rows, conflict } = resolveTotals(e.courses);
  if (conflict) return conflict;
  const seen = new Set<string>();
  const topics = e.topics?.length ? e.topics : (e.wrongTopics ?? []);
  if (!rows.some(count) && !topics.length)
    return "Ders sonucu veya konu ekleyin.";
  const valid = (n: number) => Number.isInteger(n) && n >= 0 && n <= 200;
  for (const c of rows) {
    if (!count(c) && c.correct === 0 && c.wrong === 0 && c.empty === 0)
      continue;
    const def = getDenemeCourseDef(e.type, c.courseKey);
    if (
      !def &&
      (!c.courseKey.startsWith("UNMAPPED-") ||
        !c.courseName?.trim() ||
        courseKey(e.type, c.courseName) !== c.courseKey)
    )
      return "Ders ve sınav türü uyuşmuyor.";
    if (seen.has(c.courseKey))
      return "Aynı ders iki kez girilmiş. Dersleri kontrol edin.";
    seen.add(c.courseKey);
    if (
      ![c.correct, c.wrong, c.empty].every(valid) ||
      count(c) > (def?.maxQuestions ?? 200)
    )
      return (
        (def?.name || c.courseName) +
        " soru sayısını kontrol edin. Üst sınır " +
        (def?.maxQuestions ?? 200)
      );
  }
  if (e.type === "TYT" && rows.reduce((sum, c) => sum + count(c), 0) > 120)
    return "TYT toplamı 120 soruyu aşamaz.";
  const groups = new Map<string, number>();
  for (const t of topics) {
    const parts = [t.correctCount ?? 0, t.wrongCount ?? 0, t.emptyCount ?? 0];
    const sum = parts.reduce((a, b) => a + b, 0);
    if (
      !t.topicName.trim() ||
      !sum ||
      !parts.every(valid) ||
      sum > 100 ||
      (t.questionCount != null && t.questionCount !== sum)
    )
      return (
        "Konu soru sayısı ile doğru, yanlış ve boş toplamını kontrol edin · " +
        t.topicName
      );
    if (t.courseKey) {
      const n = (groups.get(t.courseKey) ?? 0) + sum;
      groups.set(t.courseKey, n);
      const lesson = rows.find((c) => c.courseKey === t.courseKey);
      if (lesson && n > count(lesson))
        return (
          "Konu toplamı dersin soru sayısını aşıyor · " +
          (t.courseName || t.courseKey)
        );
      if (n > (getDenemeCourseDef(e.type, t.courseKey)?.maxQuestions ?? 200))
        return "Konu toplamı ders sınırını aşıyor.";
    }
  }
  if (
    !rows.some(count) &&
    e.type === "TYT" &&
    Array.from(groups.values()).reduce((a, b) => a + b, 0) > 120
  )
    return "TYT toplamı 120 soruyu aşamaz.";
  return "";
}
