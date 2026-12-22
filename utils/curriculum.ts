import {
  allCurriculums,
  getCurriculumForStudent,
  masterCurriculum,
  type Course,
} from "@/data/subjects";
import type { TopicProgress } from "@/store/useStudentStore";
import { examTemplates, type StudentProfile } from "@/data/examTemplates";
import { getLgsCurriculum } from "@/data/lgsTopics";

type CurriculumProfile = StudentProfile & { grade?: string; field?: string; courseKeys?: string[] };

export function getProfileCurriculum(student: CurriculumProfile): Record<string, Course> {
  if (student.track !== "LGS")
    return getCurriculumForStudent(student.grade, student.field, student.courseKeys);

  // Stored YKS course selections must never hide one of the six LGS subjects.
  return { LGS: getLgsCurriculum(student.foreignLanguage) };
}

export type ExamType = string;

export type TopicMeta = {
  id: string;
  title: string;
  course: string;
  exam: string;
};

export function getAllTopics(): TopicMeta[] {
  const result: TopicMeta[] = [];
  const seenIds = new Set<string>();

  Object.entries(allCurriculums).forEach(([section, courses]) => {
    Object.entries(courses).forEach(([course, topics]) => {
      topics.forEach((topic) => {
        if (!seenIds.has(topic.id)) {
          seenIds.add(topic.id);
          result.push({
            id: topic.id,
            title: topic.title,
            course,
            exam: section.startsWith("11. Sınıf")
              ? "11. Sınıf"
              : section.startsWith("9. Sınıf")
                ? "9. Sınıf"
                : section,
          });
        }
      });
    });
  });

  return result;
}

export function getStudentTopics(grade?: string, field?: string, courseKeys?: string[]): TopicMeta[] {
  return getProfileTopics({ grade, field, courseKeys });
}

export function getProfileTopics(student: CurriculumProfile): TopicMeta[] {
  const studentCurriculum = getProfileCurriculum(student);
  const result: TopicMeta[] = [];
  const seenIds = new Set<string>();

  Object.entries(studentCurriculum).forEach(([section, courses]) => {
    Object.entries(courses).forEach(([course, topics]) => {
      topics.forEach((topic) => {
        if (!seenIds.has(topic.id)) {
          seenIds.add(topic.id);
          result.push({
            id: topic.id,
            title: topic.title,
            course,
            exam: section,
          });
        }
      });
    });
  });

  return result;
}

export function getTopicMeta(topicId: string): TopicMeta | undefined {
  if (topicId.startsWith("custom::")) {
    const parts = topicId.split("::");
    const course = parts[1] || "Deneme";
    const title = parts.slice(2).join("::") || parts[1] || "Özel Konu";
    return {
      id: topicId,
      title,
      course,
      exam: "Deneme",
    };
  }
  return getAllTopics().find((t) => t.id === topicId);
}

export function isTopicCompleted(
  topicId: string,
  topics: TopicProgress[],
): boolean {
  return topics.find((t) => t.id === topicId)?.isCompleted ?? false;
}

export function getCourseProgress(
  exam: string,
  course: string,
  topics: TopicProgress[],
  grade?: string,
  field?: string,
  courseKeys?: string[],
): { completed: number; total: number; percentage: number } {
  const studentCurriculum = getCurriculumForStudent(grade, field, courseKeys);
  const courseTopics =
    studentCurriculum[exam]?.[course] ??
    allCurriculums[exam]?.[course] ??
    (masterCurriculum as unknown as Record<string, Course>)[exam]?.[course] ??
    [];
  const total = courseTopics.length;
  const completed = courseTopics.filter((t) =>
    isTopicCompleted(t.id, topics),
  ).length;
  return {
    completed,
    total,
    percentage: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

export function getOverallProgress(
  topics: TopicProgress[],
  grade?: string,
  field?: string,
  courseKeys?: string[],
  profile?: StudentProfile,
): number {
  const studentTopics = getProfileTopics({ ...profile, grade, field, courseKeys });
  if (studentTopics.length === 0) return 0;
  const completed = studentTopics.filter((t) => isTopicCompleted(t.id, topics)).length;
  return Math.round((completed / studentTopics.length) * 100);
}

export function getExamProgress(
  exam: string,
  topics: TopicProgress[],
  grade?: string,
  field?: string,
  courseKeys?: string[],
): { completed: number; total: number; percentage: number } {
  const applicableTopics = getStudentTopics(grade, field, courseKeys).filter(t => t.exam === exam);
  const total = applicableTopics.length;
  const completed = applicableTopics.filter((t) =>
    isTopicCompleted(t.id, topics),
  ).length;
  return {
    completed,
    total,
    percentage: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

export type CourseProgressItem = {
  course: string;
  completed: number;
  total: number;
  percentage: number;
};

export function getCourseProgressList(
  exam: string,
  topics: TopicProgress[],
  grade?: string,
  field?: string,
  courseKeys?: string[],
): CourseProgressItem[] {
  const studentCurriculum = getCurriculumForStudent(grade, field, courseKeys);
  const courses =
    studentCurriculum[exam] ??
    allCurriculums[exam] ??
    (masterCurriculum as unknown as Record<string, Course>)[exam] ??
    {};

  return Object.keys(courses).map((course) => ({
    course,
    ...getCourseProgress(exam, course, topics, grade, field, courseKeys),
  }));
}

export function getIncompleteTopics(
  topics: TopicProgress[],
  grade?: string,
  field?: string,
  courseKeys?: string[],
): TopicMeta[] {
  const list = getStudentTopics(grade, field, courseKeys);
  return list.filter((t) => !isTopicCompleted(t.id, topics));
}

export function getCourseKey(exam: string, course: string): string {
  // LGS display names can contain periods, which MongoDB map keys reject.
  if (exam === "LGS") {
    const subject = examTemplates.LGS.subjects.find(s => s.name === course);
    if (subject) return subject.key;
  }
  return `${exam.replace(/\./g, "")}-${course}`;
}

export function formatExamCourseLabel(exam: string, course: string): string {
  return `${exam} ${course}`;
}

export function parseCourseKey(key: string): { exam: string; course: string } {
  const subject = examTemplates.LGS.subjects.find(s => s.key === key);
  if (subject) return { exam: "LGS", course: subject.name };
  const [exam, ...rest] = key.split("-");
  return { exam, course: rest.join("-") };
}

export function getTopicSolvedCount(
  record: Record<string, number> | undefined,
  topicId: string,
): number {
  return record?.[topicId] ?? 0;
}

export function getCourseTopicSolvedSum(
  record: Record<string, number> | undefined,
  exam: string,
  course: string,
  grade?: string,
  field?: string,
  courseKeys?: string[],
): number {
  const studentCurriculum = getCurriculumForStudent(grade, field, courseKeys);
  const courseTopics =
    studentCurriculum[exam]?.[course] ??
    allCurriculums[exam]?.[course] ??
    (masterCurriculum as unknown as Record<string, Course>)[exam]?.[course] ??
    [];
  return courseTopics.reduce(
    (sum, topic) => sum + getTopicSolvedCount(record, topic.id),
    0,
  );
}

export function getCourseGeneralSolvedCount(
  courseRecord: Record<string, number> | undefined,
  exam: string,
  course: string,
): number {
  if (!courseRecord) return 0;
  return (
    courseRecord[getCourseKey(exam, course)] ??
    courseRecord[`${exam}-${course}`] ??
    0
  );
}

export function getCourseSolvedCount(
  courseRecord: Record<string, number> | undefined,
  exam: string,
  course: string,
  topicRecord?: Record<string, number> | undefined,
  grade?: string,
  field?: string,
  courseKeys?: string[],
): number {
  return (
    getCourseTopicSolvedSum(topicRecord, exam, course, grade, field, courseKeys) +
    getCourseGeneralSolvedCount(courseRecord, exam, course)
  );
}

export function getExtraSolvedQuestions(record: Record<string, number> = {}) {
  return Object.entries(record).reduce(
    (total, [key, count]) => key.startsWith("custom::") ? total + count : total, 0,
  );
}

export function getTotalSolvedQuestions(
  courseRecord: Record<string, number> | Map<string, number> | undefined,
  topicRecord?: Record<string, number> | Map<string, number> | undefined,
  grade?: string,
  field?: string,
  courseKeys?: string[],
  profile?: StudentProfile,
): number {
  const normalizedTopics =
    topicRecord instanceof Map
      ? Object.fromEntries(topicRecord)
      : (topicRecord ?? {});
  const normalizedCourses =
    courseRecord instanceof Map
      ? Object.fromEntries(courseRecord)
      : (courseRecord ?? {});

  const curriculum = getProfileCurriculum({ ...profile, grade, field, courseKeys });
  let total = getExtraSolvedQuestions(normalizedTopics);
  // Homework contributes to the lifetime count, never to topic completion.
  if (profile?.track === "LGS") {
    for (const [key, count] of Object.entries(normalizedTopics)) {
      if (key.startsWith("lgs-plan:")) total += count;
    }
  }
  for (const [exam, courses] of Object.entries(curriculum)) {
    for (const [course, topics] of Object.entries(courses)) {
      total += getCourseGeneralSolvedCount(normalizedCourses, exam, course);
      for (const topic of topics) total += getTopicSolvedCount(normalizedTopics, topic.id);
    }
  }
  return total;
}
