import { examError, duplicateExam, resolveTotals } from "@/utils/exam-checks";
import { isDeepStrictEqual } from "node:util";
import type { Student } from "@/store/useStudentStore";
import type { StudentPatchInput } from "./student-payload";
import { describeWeek } from "@/utils/weekly";
import { todayTR } from "@/utils/academic";
import { getProfileCurriculum } from "@/utils/curriculum";
import { validStudentProfile } from "@/data/examTemplates";

type Fields = Record<string, unknown>;

export class StudentChangeError extends Error {}

const emptyWeek = {
  weeklyNote: "",
  weeklySelectedTopics: [],
  weeklySolvedQuestionsByCourse: {},
  weeklySolvedQuestionsByTopic: {},
  weeklyActualByTopic: {},
};

export function prepareChange(
  student: Student,
  body: StudentPatchInput,
  fields: Fields,
) {
  const at = new Date().toISOString();
  const actions = [
    body.archive !== undefined,
    body.archiveWeek,
    body.renewReportLink,
  ].filter(Boolean);
  if (
    actions.length > 1 ||
    (body.archive !== undefined && Object.keys(fields).length)
  ) {
    throw new StudentChangeError("İşlemleri ayrı ayrı uygulayın.");
  }
  if (
    body.archiveWeek &&
    Object.keys(fields).some((key) => !(key in emptyWeek))
  ) {
    throw new StudentChangeError("Haftayı ayrı kapatın.");
  }
  if (body.renewReportLink && Object.keys(fields).length !== 1) {
    throw new StudentChangeError("Bağlantıyı ayrı yenileyin.");
  }
  if (student.archivedAt && body.archive !== false)
    throw new StudentChangeError("Önce öğrenciyi arşivden çıkarın.");
  if (body.meetings?.some((m) => m.date > todayTR()))
    throw new StudentChangeError("Görüşme tarihi gelecekte olamaz.");

  if ((body.track || body.grade || body.schoolType) && !validStudentProfile({ ...student, ...body }))
    throw new StudentChangeError("Sınıf, sınav ve okul türü uyuşmuyor.");

  if (body.schoolGrades) {
    const previous = new Map((student.schoolGrades ?? []).map(g => [g.id, g]));
    const isLgs = (body.track ?? student.track) === "LGS";
    for (const entry of body.schoolGrades) {
      const old = previous.get(entry.id);
      if (!isLgs && entry.score === undefined && !isDeepStrictEqual(old, entry))
        throw new StudentChangeError("Yazılı notu gerekli.");
      if (isLgs && entry.examIndex === 3 && !isDeepStrictEqual(old, entry))
        throw new StudentChangeError("LGS için yalnızca 1. ve 2. yazılı girilebilir.");
    }
  }

  if (body.mockExams) {
    const old = new Map(student.mockExams.map((e) => [e.id, e]));
    if (new Set(body.mockExams.map((e) => e.id)).size !== body.mockExams.length)
      throw new StudentChangeError("Tekrarlanan deneme kimliği.");
    fields.mockExams = body.mockExams.map((e) => {
      const existing = old.get(e.id);
      // Only the server assigns the insertion time. Older exams have no timestamp.
      const recorded = existing ? { ...e, ...(existing.addedAt && { addedAt: existing.addedAt }) } : { ...e, addedAt: at };
      if (existing && isDeepStrictEqual(recorded, existing)) return existing;
      const profile = { ...student, ...body };
      if (Boolean(e.lgs) !== (profile.track === "LGS") || (existing && !!existing.lgs !== !!e.lgs))
        throw new StudentChangeError("Deneme ve öğrenci sınav türü uyuşmuyor.");
      if (e.lgs && !!e.lgs.isReligiousExempt !== !!(existing?.lgs ?? profile).isReligiousExempt)
        throw new StudentChangeError("DKAB muafiyetini kontrol edin.");
      const error = examError(e);
      if (error) throw new StudentChangeError(error);
      if (duplicateExam(e, body.mockExams!))
        throw new StudentChangeError(
          "Bu tarih ve türde aynı deneme veya sonuçlar zaten kayıtlı.",
        );
      return {
        ...recorded,
        courses: resolveTotals(e.courses).rows,
        wrongTopics: e.topics?.length ? [] : e.wrongTopics,
      };
    });
  }
  if (body.archive !== undefined) {
    if (Boolean(student.archivedAt) === body.archive)
      throw new StudentChangeError("Arşiv durumu değişmiş.");
    fields.archivedAt = body.archive ? at : null;
    fields.reportToken = "";
    fields.reportExpiresAt = null;
  } else if (body.renewReportLink) {
    const days = body.reportDays ?? 30;
    fields.reportExpiresAt = days
      ? new Date(Date.now() + days * 86400000)
      : null;
  } else {
    if (body.archiveWeek) {
      const week = describeWeek(student);
      if (!week.items.length && !student.weeklyNote)
        throw new StudentChangeError("Arşivlenecek konu yok.");
      Object.assign(fields, emptyWeek);
      if (week.items.length) {
        fields.weeklyHistory = [
          ...(student.weeklyHistory ?? []),
          { ...week, closedAt: at },
        ];
      }
    }
    if (
      (body.grade && body.grade !== student.grade) ||
      (body.field !== undefined && body.field !== student.field)
    )
      fields.courseKeys = [];
    if (
      body.courseKeys?.length &&
      !Object.keys(getProfileCurriculum({ ...student, courseKeys: body.courseKeys })).length
    ) {
      throw new StudentChangeError("En az bir ders seçin.");
    }
  }
  return fields;
}
