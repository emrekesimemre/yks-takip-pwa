import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { load } from "./route-loader.mjs";

const root = new URL("../", import.meta.url);
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) return next(new URL(specifier.slice(2) + ".ts", root).href, context);
    if (context.parentURL?.startsWith(new URL("utils/", root).href) && specifier.startsWith("./"))
      return next(specifier + ".ts", context);
    return next(specifier, context);
  },
});

const { examTemplates, findLgsExamSubject, getLgsExamSubjects, resolveStudentProfile } =
  await import("../data/examTemplates.ts");
const { calculateNet, calculateCourseNet, calculateExamTotalNet } = await import("../utils/deneme.ts");
const { calculateLgsResult } = await import("../utils/examScoring.ts");
const { resolveLgsSubjects } = await import("../data/lgsSubjects.ts");
const { getLgsCurriculum } = await import("../data/lgsTopics.ts");
const curriculum = await import("../utils/curriculum.ts");
const { normalizeTopics } = await import("../utils/student.ts");
const { describeWeek } = await import("../utils/weekly.ts");
const payload = await import("../lib/student-payload.ts");
const { createStudentSchema, patchStudentSchema, studentPatchToUpdate } = payload;
const { prepareChange, StudentChangeError } = await import("../lib/student-changes.ts");
const { default: Student } = await import("../models/Student.ts");

const answer = (courseKey, correct, wrong = 0) => ({ courseKey, correct, wrong });
const full = getLgsExamSubjects().map(s => answer(s.key, s.maxQuestions));

test("YKS keeps the original net calculation and default profile", () => {
  const old = Student.hydrate({ grade: "11", topics: [{ id: "old", isCompleted: true }] });
  assert.equal(old.schoolType, "IHL");
  assert.equal(new Student({ track: "LGS" }).grade, "8");
  assert.equal(new Student({ track: "LGS" }).schoolType, "GENEL_ORTAOKUL");
  assert.deepEqual(resolveStudentProfile(old), {
    track: "YKS", schoolType: "IHL", foreignLanguage: "EN", isReligiousExempt: false,
  });
  assert.deepEqual(old.modifiedPaths(), []);
  assert.equal(old.topics[0].isCompleted, true);
  assert.equal(examTemplates.YKS.optionCount, 5);
  assert.equal(calculateNet(1, 4), 0);
  assert.equal(calculateExamTotalNet({ type: "TYT", courses: [answer("TYT-Turkce", 10, 3)] }), 9.25);
  assert.deepEqual(studentPatchToUpdate(patchStudentSchema.parse({ notes: "ok" })), { notes: "ok" });
  assert.equal(createStudentSchema.parse({ name: "Ada" }).grade, "12");
  assert.ok(!curriculum.getAllTopics().some(t => t.id.startsWith("LGS-")));
});

test("session metadata, aliases and branch filter match the six exam courses", () => {
  assert.equal(examTemplates.LGS.optionCount, 4);
  assert.equal(full.length, 6);
  for (const [mode, session, total, minutes] of [
    ["sozel_50", "sozel", 50, 75], ["sayisal_40", "sayisal", 40, 80],
  ]) {
    const meta = examTemplates.LGS.sessions[session];
    assert.equal(meta.durationMinutes, minutes);
    assert.equal(meta.totalQuestions, total);
    assert.equal(getLgsExamSubjects(mode).reduce((n, s) => n + s.maxQuestions, 0), total);
  }
  for (const s of getLgsExamSubjects()) {
    for (const name of [s.name, ...s.aliases]) assert.equal(findLgsExamSubject(name)?.key, s.key);
  }
  assert.equal(findLgsExamSubject(" T.C. INKILAP ")?.key, "LGS-Inkilap");
  assert.equal(findLgsExamSubject("Arapça"), undefined);
  assert.equal(findLgsExamSubject("Matematik Uygulamaları"), undefined);
});

test("LGS nets cover blank, perfect, negative and fractional answers without intermediate rounding", () => {
  assert.equal(calculateNet(1, 3, "LGS"), 0);
  assert.equal(calculateCourseNet(answer("LGS-Turkce", 5, 3), "LGS"), 4);
  assert.equal(calculateNet(0, 20, "LGS"), -6.67);
  assert.equal(calculateLgsResult([]).totalNet, 0);
  const result = calculateLgsResult(full);
  assert.equal(result.totalNet, 90);
  assert.equal(result.totalQuestions, examTemplates.LGS.totalQuestions);
  assert.deepEqual(result.sessionNets, { sozel: 50, sayisal: 40 });
  assert.equal(result.weightedScore.score, 270);
  assert.equal(result.weightedScore.maxScore, 270);
  assert.equal(result.weightedScore.isEstimated, true);
  assert.match(result.weightedScore.label, /Tahmini/);
  const negative = calculateLgsResult(full.map(r => answer(r.courseKey, 0, r.correct)));
  assert.equal(negative.totalNet, -30);
  assert.equal(negative.weightedScore.score, -90);
  const mixed = calculateLgsResult(["LGS-Turkce", "LGS-Dil", "LGS-DKAB"].map(key => answer(key, 0, 1)));
  assert.equal(mixed.courseNets["LGS-Dil"], -0.33);
  assert.equal(mixed.sessionNets.sozel, -1);
  assert.equal(mixed.totalNet, -1);
  assert.equal(mixed.weightedScore.score, -2);
});

test("partial modes do not count courses outside the selected session or branch", () => {
  const verbal = calculateLgsResult(full, { mode: "sozel_50" });
  assert.deepEqual(verbal.sessionNets, { sozel: 50 });
  assert.equal(verbal.totalNet, 50);
  assert.equal(verbal.weightedScore.score, 110);
  const numeric = calculateLgsResult(full, { mode: "sayisal_40" });
  assert.deepEqual(numeric.sessionNets, { sayisal: 40 });
  assert.equal(numeric.totalNet, 40);
  assert.equal(numeric.weightedScore.score, 160);
  const branch = calculateLgsResult(full, { mode: "brans", branchKey: "LGS-Fen" });
  assert.deepEqual(branch.courseNets, { "LGS-Fen": 20 });
  assert.equal(branch.weightedScore.maxScore, 80);
});

test("exemption omits DKAB even if supplied, with no redistribution or division by zero", () => {
  const options = { mode: "full_90", isReligiousExempt: true };
  const result = calculateLgsResult(full, options);
  assert.equal(result.totalQuestions, 80);
  assert.equal(result.totalNet, 80);
  assert.deepEqual(result.sessionNets, { sozel: 40, sayisal: 40 });
  assert.equal(result.weightedScore.maxScore, 260);
  assert.equal(result.weightedScore.score, 260);
  assert.deepEqual(calculateLgsResult(full.filter(r => r.courseKey !== "LGS-DKAB"), options), result);
  const exemptOnly = calculateLgsResult(full, { ...options, mode: "brans", branchKey: "LGS-DKAB" });
  assert.equal(exemptOnly.totalNet, 0);
  assert.equal(exemptOnly.weightedScore.maxScore, 0);
  assert.equal(exemptOnly.weightedScore.score, 0);
});

test("duplicate, impossible and non-integer counts fail explicitly", () => {
  for (const rows of [
    [full[0], full[0]], [answer("LGS-Dil", 11)], [answer("LGS-Fen", -1)],
    [answer("LGS-Dil", 0, 1.5)], [answer("LGS-Dil", NaN)], [{ ...full[0], empty: 1 }],
  ]) assert.throws(() => calculateLgsResult(rows), RangeError);
});

test("IHO adds four courses to the common set, overrides and electives stay personal", () => {
  const common = resolveLgsSubjects({ schoolType: "GENEL_ORTAOKUL" });
  assert.deepEqual(common.filter(s => !s.isExamSubject).map(s => s.name),
    ["Görsel Sanatlar", "Müzik", "Beden Eğitimi ve Spor", "Teknoloji ve Tasarım"]);
  const iho = resolveLgsSubjects({ schoolType: "IHO" });
  assert.deepEqual(iho.slice(common.length).map(s => s.name),
    ["Kur'an-ı Kerim", "Arapça", "Peygamberimizin Hayatı", "Temel Dini Bilgiler"]);
  for (const set of [common, iho]) {
    assert.deepEqual(set.filter(s => s.isExamSubject), getLgsExamSubjects());
    assert.ok(set.every(s => s.isTrackedInWeeklyPlan && s.hasTopicTree === s.isExamSubject));
  }
  const personal = resolveLgsSubjects({
    schoolType: "IHO", customSubjects: [" Yazarlık ", "Yazarlık", "Matematik"],
    disabledPlanSubjectKeys: ["IHO-Arapca", "LGS-Muzik", "LGS-Turkce"],
  });
  assert.equal(personal.length, iho.length + 1);
  assert.deepEqual(personal.filter(s => !s.isTrackedInWeeklyPlan).map(s => s.name), ["Müzik", "Arapça"]);
  assert.deepEqual(personal.at(-1), {
    key: "custom::Yazarlık", name: "Yazarlık", isExamSubject: false, hasTopicTree: false, isTrackedInWeeklyPlan: true,
  });
  assert.deepEqual(resolveLgsSubjects({ schoolType: "IHO" }), iho);
});

test("topic IDs are unique, language-specific and preserved on profile changes", () => {
  const courses = getLgsCurriculum();
  assert.deepEqual(Object.keys(courses), getLgsExamSubjects().map(s => s.name));
  assert.deepEqual(Object.values(courses).map(topics => topics.length), [13, 7, 5, 10, 12, 7]);
  const ids = Object.values(courses).flat().map(t => t.id);
  assert.equal(new Set(ids).size, 54);
  for (const language of ["DE", "FR"]) {
    assert.deepEqual(getLgsCurriculum(language)["Yabancı Dil"], []);
    assert.equal(curriculum.getProfileTopics({ track: "LGS", foreignLanguage: language }).length, 44);
  }
  const stored = [{ id: "old", isCompleted: true }, { id: ids[0], isCompleted: true }];
  const merged = normalizeTopics(stored, { track: "LGS" });
  assert.equal(merged.length, 55);
  assert.deepEqual(merged.filter(t => t.isCompleted), stored.toReversed());
  const week = describeWeek({ track: "LGS", weeklySelectedTopics: [ids[0]] });
  assert.equal(week.items[0].title, "Sözcükte Anlam");
});

test("profile and dated grades survive validation and persistence without replacing older data", async () => {
  const student = createStudentSchema.parse({ name: "Ada", track: "LGS" });
  assert.equal(student.grade, "8");
  assert.equal(student.schoolType, "GENEL_ORTAOKUL");
  for (const fields of [{ grade: "8" }, { track: "LGS", grade: "9" }, { schoolType: "IHO" }])
    assert.equal(createStudentSchema.safeParse({ name: "Ada", ...fields }).success, false);
  const grade = { id: "a", subject: "Arapça", term: 1, examIndex: 2, score: 100, date: "2026-12-01" };
  const patch = {
    schoolType: "IHO", foreignLanguage: "FR", isReligiousExempt: true,
    customSubjects: ["Ek"], disabledPlanSubjectKeys: ["LGS-Muzik"], schoolGrades: [grade],
  };
  const fields = studentPatchToUpdate(patchStudentSchema.parse(patch));
  assert.deepEqual(prepareChange(student, patch, fields), patch);
  assert.throws(() => prepareChange(student, { grade: "12" }, { grade: "12" }), StudentChangeError);
  for (const invalid of [{ score: -1 }, { score: 101 }, { date: "2026-02-30" }])
    assert.equal(patchStudentSchema.safeParse({ schoolGrades: [{ ...grade, ...invalid }] }).success, false);
  const doc = new Student({ ...student, ...fields, teacherEmail: "test@example.invalid" });
  await doc.validate();
  const saved = doc.toObject();
  for (const key of Object.keys(patch)) assert.deepEqual(saved[key], patch[key]);
});

test("POST initializes only the chosen curriculum, using an in-memory save", async () => {
  const { POST } = load("app/api/students/route", {
    "next/server": { NextResponse: Response },
    "@/lib/quotas": { withStudentSlot: (_, save) => save(), QuotaError: class extends Error {} },
    "@/lib/api": { readJsonBody: async req => ({ ok: true, data: await req.json() }) },
    "@/lib/api-auth": { requireTeacherSession: async () => ({ ok: true, email: "test@example.invalid" }) },
    "@/lib/mail": { parseOptionalEmail: () => "" },
    "@/lib/mongo": { default: async () => {} },
    "@/models/Student": { default: class extends Student { async save() { await this.validate(); } } },
    "@/utils/curriculum": curriculum,
    "@/lib/student-payload": payload,
  });
  for (const fields of [{}, { track: "LGS", schoolType: "IHO", foreignLanguage: "DE" }]) {
    const res = await POST(new Request("http://localhost/", {
      method: "POST", body: JSON.stringify({ name: "Ada", ...fields }),
    }));
    assert.equal(res.status, 201);
    const saved = await res.json();
    assert.equal(saved.track, fields.track ?? "YKS");
    assert.ok(saved.topics.length);
    if (fields.track) assert.equal(saved.topics.length, 44);
    assert.ok(saved.topics.every(t => t.id.startsWith("LGS-") === Boolean(fields.track)));
  }
});

test("LGS course counters round-trip through PATCH and Mongoose with stable map keys", async () => {
  for (const subject of getLgsExamSubjects()) {
    const key = curriculum.getCourseKey("LGS", subject.name);
    assert.equal(key, subject.key);
    assert.deepEqual(curriculum.parseCourseKey(key), { exam: "LGS", course: subject.name });
    const patch = patchStudentSchema.parse({ weeklySolvedQuestionsByCourse: { [key]: 12 } });
    const doc = new Student({
      name: "Ada", teacherEmail: "test@example.invalid", track: "LGS", grade: "8",
      ...studentPatchToUpdate(patch),
    });
    await doc.validate();
    const counters = doc.toObject().weeklySolvedQuestionsByCourse;
    assert.equal(curriculum.getCourseGeneralSolvedCount(counters, "LGS", subject.name), 12);
  }
  assert.equal(curriculum.getCourseKey("9. Sınıf", "Tarih"), "9 Sınıf-Tarih");
});
