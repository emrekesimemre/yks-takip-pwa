import { getCurriculumForStudent } from "@/data/subjects";

function normalize(text: string): string {
  return text
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .replace(/[^a-z0-9]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type TopicMatchResult = {
  id: string;
  title: string;
  courseName: string;
  examSection: string;
};

export function findCurriculumMatch(
  topicName: string,
  courseHint?: string,
  grade?: string,
  field?: string,
  examType?: string,
  courseKeys?: string[],
): TopicMatchResult | null {
  const target = normalize(topicName);
  const hint = normalize(courseHint ?? "");
  if (!target || !hint) return null;
  const hits: TopicMatchResult[] = [];
  for (const [section, courses] of Object.entries(
    getCurriculumForStudent(grade, field, courseKeys),
  )) {
    if (
      examType &&
      ["TYT", "AYT", "YDT"].includes(examType) &&
      section !== examType
    )
      continue;
    for (const [courseName, list] of Object.entries(courses)) {
      const name = normalize(courseName);
      if (
        name !== hint &&
        !(name === "biyoloji kimya" && ["biyoloji", "kimya"].includes(hint))
      )
        continue;
      for (const { id, title } of list) {
        if (normalize(title) === target)
          hits.push({ id, title, courseName, examSection: section });
      }
    }
  }
  return hits.length === 1 ? hits[0] : null;
}
