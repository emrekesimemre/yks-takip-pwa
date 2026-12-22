import {
  examTemplates, getLgsExamSubjects,
  type Track, type LgsCourseKey, type LgsMode, type LgsSession,
} from "@/data/examTemplates";
import type { MockExamCourseResult } from "@/store/useStudentStore";

export function calculateNet(correct: number, wrong: number, track: Track = "YKS"): number {
  const net = correct - wrong / examTemplates[track].wrongToCorrectRatio;
  return Math.round(net * 100) / 100;
}

export type LgsExamOptions = { isReligiousExempt?: boolean } & (
  | { mode: "brans"; branchKey: LgsCourseKey }
  | { mode: Exclude<LgsMode, "brans">; branchKey?: never }
);

export type EstimatedWeightedScore = {
  isEstimated: true;
  label: string;
  score: number;
  maxScore: number;
};

type Answers = Pick<MockExamCourseResult, "courseKey" | "correct" | "wrong"> & { empty?: number };

/**
 * Raw weighted net, with no normalization or MEB standardization.
 * Missing rows count as blank. Exempt DKAB and out-of-mode rows contribute
 * neither answers nor maximum points. No imputation or redistribution.
 * Round only after adding answer counts, so three separate wrongs cost one net.
 */
export function calculateLgsResult(rows: readonly Answers[], options: LgsExamOptions = { mode: "full_90" }) {
  const subjects = getLgsExamSubjects(options.mode, options);
  const courseNets: Partial<Record<LgsCourseKey, number>> = {};
  const sessionNets: Partial<Record<LgsSession, number>> = {};
  const sessionCounts = new Map<LgsSession, { correct: number; wrong: number }>();
  let correct = 0, wrong = 0, weightedCorrect = 0, weightedWrong = 0;
  let maxScore = 0, totalQuestions = 0;

  for (const subject of subjects) {
    const { key, coefficient, maxQuestions } = subject;
    const matches = rows.filter(row => row.courseKey === key);
    const row = matches[0] ?? { correct: 0, wrong: 0, empty: 0 };
    const counts = [row.correct, row.wrong, row.empty ?? 0];
    if (matches.length > 1 || counts.some(n => !Number.isInteger(n) || n < 0) ||
        counts.reduce((a, b) => a + b, 0) > maxQuestions) {
      throw new RangeError(`${subject.name} için geçersiz veya tekrarlanan sonuç.`);
    }
    courseNets[key] = calculateNet(row.correct, row.wrong, "LGS");
    const session = sessionCounts.get(subject.session) ?? { correct: 0, wrong: 0 };
    session.correct += row.correct;
    session.wrong += row.wrong;
    sessionCounts.set(subject.session, session);
    correct += row.correct;
    wrong += row.wrong;
    totalQuestions += maxQuestions;
    weightedCorrect += row.correct * coefficient;
    weightedWrong += row.wrong * coefficient;
    maxScore += maxQuestions * coefficient;
  }
  for (const [session, counts] of sessionCounts) {
    sessionNets[session] = calculateNet(counts.correct, counts.wrong, "LGS");
  }
  const weightedScore: EstimatedWeightedScore = {
    isEstimated: true,
    label: "Tahmini ağırlıklı net puanı (resmî MEB puanı değildir)",
    score: calculateNet(weightedCorrect, weightedWrong, "LGS"),
    maxScore,
  };
  return { courseNets, sessionNets, totalNet: calculateNet(correct, wrong, "LGS"), totalQuestions, weightedScore };
}
