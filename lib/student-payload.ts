import { z } from "zod";
import {
  examTemplates, foreignLanguages, gradeLevels, isLgsCourseKey, isLgsMode, resolveStudentProfile,
  schoolTypes, tracks, validStudentProfile,
} from "@/data/examTemplates";

const topicProgressSchema = z.object({
  id: z.string().min(1).max(80),
  isCompleted: z.boolean(),
});

const solvedMapSchema = z
  .record(z.string().min(1).max(300), z.number().int().min(0).max(100_000))
  .refine((value) => Object.keys(value).length <= 2000, {
    message: "Soru kaydı limiti aşıldı.",
  });

const mockExamCourseSchema = z.object({
  courseKey: z.string().min(1).max(80),
  courseName: z.string().max(80).optional(),
  correct: z.number().int().min(0).max(200),
  wrong: z.number().int().min(0).max(200),
  empty: z.number().int().min(0).max(200),
});

const mockExamTopicSchema = z.object({
  courseKey: z.string().max(80).optional(),
  courseName: z.string().max(80).optional(),
  topicName: z.string().min(1).max(200),
  questionCount: z.number().int().min(0).max(100).optional(),
  correctCount: z.number().int().min(0).max(100).optional(),
  wrongCount: z.number().int().min(0).max(100).optional(),
  emptyCount: z.number().int().min(0).max(100).optional(),
  matchedTopicId: z.string().max(300).optional(),
  matchedTopicTitle: z.string().max(200).optional(),
});

const mockExamWrongTopicSchema = z.object({
  courseKey: z.string().max(80).optional(),
  courseName: z.string().max(80).optional(),
  topicName: z.string().min(1).max(200),
  questionCount: z.number().int().min(0).max(100).optional(),
  correctCount: z.number().int().min(0).max(100).optional(),
  wrongCount: z.number().int().min(0).max(100).default(0),
  emptyCount: z.number().int().min(0).max(100).optional(),
  matchedTopicId: z.string().max(300).optional(),
  matchedTopicTitle: z.string().max(200).optional(),
});

const schoolExamEntrySchema = z.object({
  id: z.string().min(1).max(80),
  subject: z.string().min(1).max(80),
  term: z.union([z.literal(1), z.literal(2)]),
  examIndex: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  score: z.number().min(0).max(100).optional(),
  date: z.preprocess(value => value === "" ? undefined : value, z.string().date().optional()),
}).refine(entry => entry.score !== undefined || !!entry.date, "Yazılı notu veya tarihi gerekli.");

const lgsOptionsSchema = z.union([
  z.object({
    mode: z.literal("brans"),
    branchKey: z.string().refine(isLgsCourseKey),
    isReligiousExempt: z.boolean().optional(),
  }).strict(),
  z.object({
    mode: z.string().refine((v): v is Exclude<import("@/data/examTemplates").LgsMode, "brans"> =>
      isLgsMode(v) && v !== "brans"),
    isReligiousExempt: z.boolean().optional(),
  }).strict(),
]);

const mockExamSchema = z.object({
  lgs: lgsOptionsSchema.optional(),
  id: z.string().min(1).max(80),
  name: z.string().trim().min(1).max(120),
  type: z.string().min(1).max(40),
  date: z.string().min(4).max(40),
  courses: z.array(mockExamCourseSchema).max(30),
  topics: z.array(mockExamTopicSchema).max(500).optional(),
  wrongTopics: z.array(mockExamWrongTopicSchema).max(500).optional(),
});

const profileFields = {
  grade: z.enum(gradeLevels).optional(),
  track: z.enum(tracks).optional(),
  schoolType: z.enum(schoolTypes).optional(),
  foreignLanguage: z.enum(foreignLanguages).optional(),
  isReligiousExempt: z.boolean().optional(),
  customSubjects: z.array(z.string().trim().min(1).max(60)).max(100).optional(),
  disabledPlanSubjectKeys: z.array(z.string().trim().min(1).max(80)).max(120).optional(),
};

export const createStudentSchema = z.object({
  ...profileFields,
  name: z.string().trim().min(1, "Öğrenci adı gerekli.").max(80),
  field: z.enum(["sayisal", "esit-agirlik", "sozel", "dil", "genel", ""]).optional().default(""),
  target: z.string().trim().max(80).optional().default(""),
  parentEmail: z.unknown().optional(),
  parentPhone: z.string().trim().max(25).optional().default(""),
  notes: z.string().trim().max(1000).optional().default(""),
}).refine(validStudentProfile, "Sınıf, sınav ve okul türü uyuşmuyor.")
  .transform(input => {
    const profile = resolveStudentProfile(input);
    return { ...input, ...profile, grade: input.grade ?? examTemplates[profile.track].defaultGrade };
  });

const deleteConfirmation = z.object({
  permanent: z.literal(true),
  progressVersion: z.number().int().nonnegative(),
}).strict();

export const deleteStudentSchema = z.union([
  deleteConfirmation.extend({ archivedAt: z.string().datetime() }),
  deleteConfirmation.extend({ confirmedName: z.string().trim().min(1).max(80) }),
]);

const isoDay = z.string().date();
export const patchStudentSchema = z.object({
  archive: z.boolean().optional(),
  // Reject obsolete actions even when an old client also sends editable fields.
  undo: z.never().optional(),
  reportComment: z.string().trim().max(1500).optional(),
  reportDays: z.union([z.literal(0), z.literal(1), z.literal(7), z.literal(30), z.literal(90)]).optional(),
  deadline: z.union([isoDay, z.literal("")]).optional(),
  courseKeys: z.array(z.string().min(1).max(150)).max(100).optional(),
  meetings: z.array(z.object({
    id: z.string().uuid(), date: isoDay,
    kind: z.enum(["Öğrenci", "Veli"]), note: z.string().trim().min(1).max(3000),
  })).max(1000).optional(),
  schoolYear: z.never().optional(),
  newYear: z.never().optional(),
  progressVersion: z.number().int().nonnegative().optional(),
  archiveWeek: z.boolean().optional(),
  weeklyActualByTopic: solvedMapSchema.optional(),
  weeklyNote: z.string().trim().max(500).optional(),
  topics: z.array(topicProgressSchema).max(2000).optional(),
  weeklySelectedTopics: z.array(z.string().min(1).max(300)).max(500).optional(),
  solvedQuestionsByCourse: solvedMapSchema.optional(),
  solvedQuestionsByTopic: solvedMapSchema.optional(),
  weeklySolvedQuestionsByCourse: solvedMapSchema.optional(),
  weeklySolvedQuestionsByTopic: solvedMapSchema.optional(),
  mockExams: z.array(mockExamSchema).max(200).optional(),
  schoolGrades: z.array(schoolExamEntrySchema).max(300).optional(),
  name: z.string().trim().min(1, "Öğrenci adı boş olamaz.").max(80).optional(),
  ...profileFields,
  field: z.enum(["sayisal", "esit-agirlik", "sozel", "dil", "genel", ""]).optional(),
  target: z.string().trim().max(80).optional(),
  parentEmail: z.unknown().optional(),
  parentPhone: z.string().trim().max(25).optional(),
  renewReportLink: z.literal(true).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export type StudentPatchInput = z.infer<typeof patchStudentSchema>;

export function zodErrorMessage(error: z.ZodError) {
  return error.issues[0]?.message || "Geçersiz istek.";
}

export function sanitizeMapKeys(
  map?: Record<string, number>,
): Record<string, number> | undefined {
  if (!map) return undefined;
  const sanitized: Record<string, number> = {};
  for (const [key, value] of Object.entries(map)) {
    const safeKey = key.replace(/\./g, "");
    sanitized[safeKey] = value;
  }
  return sanitized;
}

export function studentPatchToUpdate(body: StudentPatchInput) {
  const updateFields: Record<string, unknown> = {};
  for (const key of ["reportComment", "deadline", "courseKeys", "meetings", "weeklyNote"] as const) {
    if (body[key] !== undefined) updateFields[key] = body[key];
  }
  for (const key of Object.keys(profileFields) as (keyof typeof profileFields)[]) {
    if (body[key] !== undefined) updateFields[key] = body[key];
  }
  if (body.weeklyActualByTopic !== undefined) updateFields.weeklyActualByTopic = sanitizeMapKeys(body.weeklyActualByTopic);
  if (body.topics !== undefined) updateFields.topics = body.topics;
  if (body.weeklySelectedTopics !== undefined) {
    updateFields.weeklySelectedTopics = body.weeklySelectedTopics;
  }
  if (body.solvedQuestionsByCourse !== undefined) {
    updateFields.solvedQuestionsByCourse = sanitizeMapKeys(
      body.solvedQuestionsByCourse,
    );
  }
  if (body.solvedQuestionsByTopic !== undefined) {
    updateFields.solvedQuestionsByTopic = sanitizeMapKeys(
      body.solvedQuestionsByTopic,
    );
  }
  if (body.weeklySolvedQuestionsByCourse !== undefined) {
    updateFields.weeklySolvedQuestionsByCourse = sanitizeMapKeys(
      body.weeklySolvedQuestionsByCourse,
    );
  }
  if (body.weeklySolvedQuestionsByTopic !== undefined) {
    updateFields.weeklySolvedQuestionsByTopic = sanitizeMapKeys(
      body.weeklySolvedQuestionsByTopic,
    );
  }
  if (body.mockExams !== undefined) updateFields.mockExams = body.mockExams;
  if (body.schoolGrades !== undefined) updateFields.schoolGrades = body.schoolGrades;
  if (body.name !== undefined) updateFields.name = body.name;
  if (body.field !== undefined) updateFields.field = body.field;
  if (body.target !== undefined) updateFields.target = body.target;
  if (body.parentPhone !== undefined) updateFields.parentPhone = body.parentPhone;
  if (body.renewReportLink) updateFields.reportToken = crypto.randomUUID();
  if (body.notes !== undefined) updateFields.notes = body.notes;
  return updateFields;
}
