import { getProfileCurriculum, isTopicCompleted } from "@/utils/curriculum";
import { examTemplates, type StudentProfile } from "@/data/examTemplates";
import type { TopicProgress } from "@/store/useStudentStore";

/** YKS / Okul hazırlık dönemindeki hedef tarihi:
 * 8, 9, 10 ve 11. sınıflar için bir sonraki 15 Haziran (okul kapanışı).
 * 12 ve mezun (YKS) için 31 Mart, ardından 15 Haziran’a kadar telafi dönemi.
 */
export function getPacingTargetDate(from: Date = new Date(), grade?: string): Date {
  const year = from.getFullYear();
  if (grade === examTemplates.LGS.defaultGrade || grade === "9" || grade === "10" || grade === "11") {
    const juneEnd = new Date(year, 5, 15, 23, 59, 59, 999);
    if (from.getTime() <= juneEnd.getTime()) {
      return juneEnd;
    }
    return new Date(year + 1, 5, 15, 23, 59, 59, 999);
  }

  const marchEnd = new Date(year, 2, 31, 23, 59, 59, 999);
  if (from.getTime() <= marchEnd.getTime()) {
    return marchEnd;
  }
  const catchUpEnd = new Date(year, 5, 15, 23, 59, 59, 999);
  if (from <= catchUpEnd) return catchUpEnd;
  return new Date(year + 1, 2, 31, 23, 59, 59, 999);
}

export const PACING_TARGET_DATE = getPacingTargetDate();

export type CoursePacingKey = `${string}-${string}`;

const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

export function getWeeksRemaining(
  from: Date = new Date(),
  to: Date = getPacingTargetDate(from),
): number {
  const diff = to.getTime() - from.getTime();
  if (diff <= 0) return 1;
  return Math.max(1, Math.ceil(diff / MS_PER_WEEK));
}

export function getWeeklyTargetPerCourse(
  incompleteCount: number,
  weeksRemaining: number,
): number {
  if (incompleteCount === 0) return 0;
  const pace = incompleteCount / weeksRemaining;
  // Haftalık tempo 1'in altındaysa hedefe göre öndesiniz; bu hafta zorunlu seçim yok.
  if (pace < 1) return 0;
  return Math.ceil(pace);
}

export type PacingWarning = {
  exam: string;
  course: string;
  incompleteCount: number;
  weeklyTarget: number;
  selectedThisWeek: number;
  deficit: number;
  weeksRemaining: number;
  targetDate: Date;
};

export function getPacingWarnings(
  topics: TopicProgress[],
  weeklySelectedTopics: string[],
  from: Date = new Date(),
  targetDate?: Date,
  grade?: string,
  field?: string,
  courseKeys?: string[],
  profile?: StudentProfile,
): PacingWarning[] {
  const effectiveTargetDate = targetDate ?? getPacingTargetDate(from, grade);
  const weeksRemaining = getWeeksRemaining(from, effectiveTargetDate);
  const warnings: PacingWarning[] = [];
  const studentCurriculum = getProfileCurriculum({ ...profile, grade, field, courseKeys });

  Object.entries(studentCurriculum).forEach(([exam, courses]) => {
    Object.entries(courses).forEach(([course, courseTopics]) => {
      const incomplete = courseTopics.filter(
        (t) => !isTopicCompleted(t.id, topics),
      );
      if (incomplete.length === 0) return;

      const weeklyTarget = getWeeklyTargetPerCourse(
        incomplete.length,
        weeksRemaining,
      );
      const courseTopicIds = new Set(incomplete.map((t) => t.id));
      const selectedThisWeek = weeklySelectedTopics.filter((id) =>
        courseTopicIds.has(id),
      ).length;

      const deficit = weeklyTarget - selectedThisWeek;
      if (deficit > 0) {
        warnings.push({
          exam,
          course,
          incompleteCount: incomplete.length,
          weeklyTarget,
          selectedThisWeek,
          deficit,
          weeksRemaining,
          targetDate: effectiveTargetDate,
        });
      }
    });
  });

  return warnings;
}

const TARGET_MONTH_NAMES = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
] as const;

export function formatPacingTargetLabel(targetDate: Date): string {
  const month = TARGET_MONTH_NAMES[targetDate.getMonth()];
  return `${month} ${targetDate.getFullYear()}`;
}
