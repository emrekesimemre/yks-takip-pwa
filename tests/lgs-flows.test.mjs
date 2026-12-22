import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";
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

const { normalizeLgsScan, lgsScanSchema } = await import("../lib/lgs-scan.ts");
const { readScan } = await import("../lib/scan.ts");
const { prepareChange, StudentChangeError } = await import("../lib/student-changes.ts");
const { patchStudentSchema, studentPatchToUpdate } = await import("../lib/student-payload.ts");
const { default: Student } = await import("../models/Student.ts");
const { getOverallProgress, getProfileTopics } = await import("../utils/curriculum.ts");
const { findCurriculumMatch } = await import("../utils/topicMatcher.ts");
const { examError, examSeriesKey } = await import("../utils/exam-checks.ts");
const { calculateLgsResult } = await import("../utils/examScoring.ts");
const { calculateExamTotals, calculateExamTotalNet, getEffectiveExamCourses, examNetChanges, analyzeByCourse } =
  await import("../utils/deneme.ts");

const base = { track: "LGS", grade: "8", schoolType: "IHO", mockExams: [], topics: [] };
const row = (courseName, correct, wrong = 0, empty = 0) => ({ courseName, correct, wrong, empty });
const verbal = [row("Türkçe", 20), row("T.C. İnkılap Tarihi", 10), row("DKAB", 10), row("Almanca", 10)];
const numeric = [row("Mat", 20), row("Fen", 20)];
const all = [...verbal, ...numeric];
function exam(scan, id = "e") {
  return { type: "LGS", name: "Limit", date: "2026-12-01", id, courses: scan.courses, lgs: scan.lgs };
}
function change(student, update) {
  const body = patchStudentSchema.parse(update);
  return prepareChange(student, body, studentPatchToUpdate(body));
}

test("old and current LGS history titles resolve to the same IDs and current labels", () => {
  const match = (title, course = "İnkılap") => findCurriculumMatch(title, course, "8", "", "LGS", [], base);
  for (const [id, oldTitle, title] of [
    ["LGS-Inkilap-uyanis", "Millî Uyanış", "Millî Uyanış: Bağımsızlık Yolunda Atılan Adımlar"],
    ["LGS-Inkilap-istiklal", "Ya İstiklal Ya Ölüm", "Millî Bir Destan: Ya İstiklal Ya Ölüm!"],
  ]) {
    assert.equal(match(title)?.id, id);
    assert.equal(match(oldTitle)?.title, title);
    assert.deepEqual(match(oldTitle), match(title));
    assert.equal(match(oldTitle, "Fen"), null);
  }
});

test("LGS scanner infers modes from course aliases and respects explicit partial modes", () => {
  for (const [courses, mode, net, score] of [
    [all, "full_90", 90, 270], [numeric, "sayisal_40", 40, 160],
    [verbal, "sozel_50", 50, 110], [[numeric[1]], "brans", 20, 80],
  ]) {
    const scan = normalizeLgsScan({ courses }, base);
    assert.equal(scan.lgs.mode, mode);
    assert.equal(examError(exam(scan)), "");
    assert.equal(calculateExamTotalNet(exam(scan)), net);
    assert.equal(calculateExamTotals(exam(scan)).maxTotal, net);
    assert.equal(calculateLgsResult(scan.courses, scan.lgs).weightedScore.maxScore, score);
    assert.deepEqual(normalizeLgsScan({ courses, mode }, base).warnings, []);
  }
  for (const [alias, key] of [["İnk.", "LGS-Inkilap"], ["İnkılap", "LGS-Inkilap"], ["Din Kültürü", "LGS-DKAB"],
    ["İngilizce", "LGS-Dil"], ["Fransızca", "LGS-Dil"], ["Yabancı Dil", "LGS-Dil"], ["Fen Bilimleri", "LGS-Fen"]]) {
    const scan = normalizeLgsScan({ courses: [row(alias, "10")] }, base);
    assert.equal(scan.lgs.branchKey, key);
  }
});

test("scan gives actionable warnings for ambiguous, incomplete, repeated and non-exam rows", () => {
  const scan = normalizeLgsScan({
    mode: "full_90", confidence: 0.2, totalQuestions: 90, warnings: ["Görüntü eğik."],
    courses: [{ courseName: "Mat", correct: 16, wrong: 3 }, row("Matematik", 20), row("Arapça", 10)],
  }, base);
  assert.equal(scan.lgs.mode, "full_90");
  assert.equal(scan.courses.length, 1);
  assert.equal(scan.courses[0].empty, 1);
  for (const text of ["güveni düşük", "Eksik dersler", "birden çok", "uyuşmuyor", "Arapça", "eğik"])
    assert.ok(scan.warnings.some(w => w.includes(text)), text);
  assert.throws(() => normalizeLgsScan({ courses: [row("Müzik", 4)] }, base));
});

test("exempt DKAB is visible in warnings but never scored or accepted in a forged PATCH", () => {
  const student = { ...base, isReligiousExempt: true };
  const scan = normalizeLgsScan({ mode: "full_90", courses: all }, student);
  assert.match(scan.warnings.join(" "), /DKAB muaf/);
  assert.equal(scan.courses.length, 5);
  assert.equal(calculateExamTotals(exam(scan)).maxTotal, 80);
  assert.equal(calculateLgsResult(scan.courses, scan.lgs).weightedScore.maxScore, 260);
  const regular = exam(normalizeLgsScan({ courses: all }, base));
  assert.throws(() => change(student, { mockExams: [regular] }), StudentChangeError);
  assert.throws(() => change(student, { mockExams: [{ ...regular, lgs: scan.lgs }] }), StudentChangeError);
  const partial = normalizeLgsScan({ courses: verbal }, student);
  assert.equal(calculateExamTotals(exam(partial)).maxTotal, 40);
  assert.throws(() => normalizeLgsScan({ courses: [row("DKAB", 10)] }, student), /muaf/);
});

test("Zod rejects invalid D/Y/B, question counts and malformed branches", () => {
  for (const r of [
    row("Mat", 21), row("Fen", 19, 2), row("Türkçe", 20, 0, 1), row("İnk.", 11),
    row("DKAB", 9, 2), row("Almanca", 11), row("Mat", -1), row("Fen", 1.5),
    { ...row("Fen", 10, 2), questionCount: 11 }, row("Türkçe", "10.0"),
  ]) assert.equal(lgsScanSchema.safeParse({ courses: [r] }).success, false);
  const valid = exam(normalizeLgsScan({ courses: numeric }, base));
  for (const lgs of [{ mode: "brans" }, { mode: "brans", branchKey: "Müzik" }, { mode: "fake" }])
    assert.equal(patchStudentSchema.safeParse({ mockExams: [{ ...valid, lgs }] }).success, false);
  for (const courses of [
    [...valid.courses, valid.courses[0]], [{ ...valid.courses[0], wrong: 1 }],
    [{ ...valid.courses[0], courseKey: "IHO-Arapca" }], [{ ...valid.courses[0], courseKey: "LGS-Turkce" }],
  ]) assert.throws(() => change(base, { mockExams: [{ ...valid, courses }] }), StudentChangeError);
});

test("DE/FR accept and edit course-only scans with no English matches or orphan ID dependence", async () => {
  for (const foreignLanguage of ["DE", "FR"]) {
    const student = { ...base, foreignLanguage };
    const scan = normalizeLgsScan({
      courses: [row(foreignLanguage === "DE" ? "Almanca" : "Fransızca", 7, 3)],
      topics: [{ courseName: "Yabancı Dil", topicName: "Friendship", correctCount: 0, wrongCount: 1 }],
    }, student);
    assert.deepEqual(scan.topics, []);
    assert.equal(findCurriculumMatch("Friendship", "Yabancı Dil", "8", "", "LGS", [], student), null);
    assert.equal(findCurriculumMatch("Basınç", "Fen", "8", "", "LGS", [], student).id, "LGS-Fen-basinc");
    const topics = getProfileTopics(student).map(t => ({ id: t.id, isCompleted: true }));
    topics.push({ id: "orphan", isCompleted: false });
    assert.equal(getOverallProgress(topics, student.grade, "", [], student), 100);
    const patch = change(student, { mockExams: [exam(scan)] });
    const doc = new Student({ ...student, ...patch, name: "Ada", teacherEmail: "test@example.invalid" });
    await doc.validate();
    const saved = JSON.parse(JSON.stringify(doc));
    const [old] = saved.mockExams;
    assert.deepEqual(old.lgs, scan.lgs);
    assert.equal(calculateExamTotalNet(old), 6);
    const [edited] = change(saved, { mockExams: [{ ...old, courses: [{ ...old.courses[0], correct: 10, wrong: 0 }] }] }).mockExams;
    assert.equal(calculateExamTotalNet(edited), 10);
    assert.equal(edited.addedAt, old.addedAt);
  }
});

test("answered courses win over topic subtotals and only matching scales share net changes", () => {
  const mat = exam(normalizeLgsScan({ courses: [row("Mat", 17, 3)] }, base), "mat");
  mat.topics = [{ topicName: "Üçgenler", courseKey: "LGS-Matematik", wrongCount: 2 }];
  const fen = exam(normalizeLgsScan({ courses: [numeric[1]] }, base), "fen");
  const both = exam(normalizeLgsScan({ courses: numeric }, base), "both");
  const next = exam(normalizeLgsScan({ courses: [numeric[0]] }, base), "next");
  assert.deepEqual(getEffectiveExamCourses(mat), mat.courses);
  assert.equal(calculateExamTotalNet(mat), 16);
  assert.equal(analyzeByCourse([mat])[0].avgNet, 16);
  assert.notEqual(examSeriesKey(mat), examSeriesKey(fen));
  assert.deepEqual([...examNetChanges([mat, fen, both, next])], [["next", 4]]);
});

test("legacy YKS history survives profile-only changes and adding an LGS exam", () => {
  const yks = { id: "old", date: "2026-01-01", name: "TYT", type: "TYT",
    courses: [{ courseKey: "TYT-Turkce", ...row("Türkçe", 36, 4) }] };
  const legacy = { grade: "12", mockExams: [yks], topics: [{ id: "tyt-tur-1", isCompleted: true }] };
  const profile = { track: "LGS", grade: "8", schoolType: "IHO", foreignLanguage: "FR", isReligiousExempt: false };
  const changed = change(legacy, profile);
  assert.deepEqual(changed, { ...profile, courseKeys: [] });
  const current = { ...legacy, ...changed };
  const lgs = exam(normalizeLgsScan({ courses: all }, current));
  const saved = change(current, { mockExams: [yks, lgs] });
  assert.deepEqual(saved.mockExams[0], yks);
  assert.equal(calculateExamTotalNet(yks), 35);
  assert.deepEqual(change(current, { notes: "ok" }), { notes: "ok" });
  assert.throws(() => change(legacy, { mockExams: [lgs] }), StudentChangeError);
  assert.throws(() => change(current, { track: "YKS" }), StudentChangeError);
});

test("parse route reads only the server key and owned active profile, YKS prompt remains separate", async t => {
  const previous = process.env.GEMINI_API_KEY;
  t.after(() => {
    if (previous == null) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previous;
  });
  const id = "012345678901234567890123";
  let profile = { ...base, isReligiousExempt: true };
  let raw = { studentName: "Ada", courses: all };
  let prompt;
  const request = () => {
    const body = new FormData();
    body.set("studentId", id);
    body.set("file", new File(["%PDF-1.4"], "karne.pdf", { type: "application/pdf" }));
    body.set("free", "true");
    body.set("apiKey", "client-must-be-ignored");
    return new Request("http://localhost/api/mock-exams/parse", { method: "POST", body });
  };
  const { POST } = load("app/api/mock-exams/parse/route", {
    "@/lib/api-auth": { requireTeacherSession: async () => ({ ok: true, scope: { teacherId: "owner" } }) },
    "@/lib/api": { parseObjectIdParam: () => null, jsonError: (error, status) => Response.json({ error }, { status }) },
    "@/lib/quotas": { QuotaError: class extends Error {}, withScanSlot: (_, read) => read() },
    "@/lib/rate-limit": { consumeRateLimit: () => ({ ok: true }) },
    "@/lib/staff": { isProAllowlisted: () => false },
    "@/lib/scan": { readScan },
    "@/lib/mongo": { default: async () => {} },
    "@/models/Student": { default: { findOne(filter) {
      assert.deepEqual(filter, { _id: id, teacherId: "owner", archivedAt: null });
      return { select: () => ({ lean: async () => profile }) };
    } } },
  });
  const fetch = t.mock.method(globalThis, "fetch", async (_, init) => {
    assert.equal(init.headers["x-goog-api-key"], "server-only");
    prompt = JSON.parse(init.body).contents[0].parts[0].text;
    return Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(raw) }] } }] });
  });
  delete process.env.GEMINI_API_KEY;
  assert.equal((await POST(request())).status, 503);
  assert.equal(fetch.mock.callCount(), 0);
  process.env.GEMINI_API_KEY = "server-only";
  const data = await (await POST(request())).json();
  assert.match(prompt, /full_90/);
  assert.match(prompt, /Her konu için ayrı satır/);
  assert.equal(data.lgs.isReligiousExempt, true);
  assert.match(data.warnings.join(" "), /DKAB/);
  raw = { courses: [row("Fen", 24)] };
  const bad = await POST(request());
  assert.equal(bad.status, 422);
  assert.match((await bad.json()).warnings[0], /sınır/);
  profile = {};
  raw = { examType: "TYT", courses: [row("Türkçe", 35, 5)] };
  const yks = await (await POST(request())).json();
  assert.doesNotMatch(prompt, /full_90/);
  assert.equal(yks.examType, "TYT");
  assert.deepEqual(yks.courses, raw.courses);
  profile = null;
  assert.equal((await POST(request())).status, 404);
  assert.equal(fetch.mock.callCount(), 3);
});

test("the rendered review, chart and progress tab reflect the profile and selected mode", async () => {
  const react = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const render = (component, props) => renderToStaticMarkup(react.createElement(component, props));
  const stub = { default: () => null };
  const deps = {
    react, "react/jsx-runtime": await import("react/jsx-runtime"),
    "framer-motion": await import("framer-motion"),
    "react-icons/fi": await import("react-icons/fi"),
    sonner: { toast: {} },
    "@/components/ConfirmProvider": { useConfirm: () => () => true },
    "@/components/ui/FieldSelect": stub,
    "@/data/examTemplates": await import("../data/examTemplates.ts"),
    "@/data/denemeCourses": await import("../data/denemeCourses.ts"),
    "@/utils/deneme": await import("../utils/deneme.ts"),
    "@/utils/exam-checks": await import("../utils/exam-checks.ts"),
    "@/utils/academic": await import("../utils/academic.ts"),
    "@/utils/examScoring": await import("../utils/examScoring.ts"),
    "@/utils/curriculum": await import("../utils/curriculum.ts"),
    "@/utils/topicMatcher": await import("../utils/topicMatcher.ts"),
  };
  const form = load("components/LgsExamForm", deps, ".tsx");
  const tab = load("components/MockExamTab", {
    ...deps, "@/components/LgsExamForm": form,
    "@/components/AddMockExamModal": stub, "@/components/ConfirmModal": stub,
    "@/components/MockExamReportModal": stub, "@/components/UploadMockExamModal": stub,
  }, ".tsx");
  const progress = load("components/GeneralProgressTab", {
    ...deps, "@/components/CourseSolvedQuestionsInput": stub, "@/components/ExtraTopicProgress": stub,
  }, ".tsx");
  const student = { ...base, name: "Ada", foreignLanguage: "FR", isReligiousExempt: true };
  const scan = normalizeLgsScan({ courses: all, mode: "full_90" }, student);
  const review = render(form.default, { student, scan });
  const combined = normalizeLgsScan({ courses: [row("İnk.", 8, 1, 1)], topics: [{
    courseName: "İnk.", topicName: "Millî Uyanış; Ya İstiklal Ya Ölüm", correct: 0, wrong: 1, blank: 1,
  }] }, student);
  const warning = render(form.default, { student, scan: combined });
  assert.match(warning, /role="alert".*Birden fazla konu.*Millî Uyanış; Ya İstiklal Ya Ölüm.*0\/1\/1/);
  assert.match(warning, /Konu analizi · 0 kayıt/);
  assert.match(review, /Ağırlıklı Ham Skor: 260 \/ 260/);
  assert.match(review, /Resmî MEB puanı veya yüzdelik dilim değildir/);
  assert.match(review, /DKAB muaf/);
  assert.doesNotMatch(review, /aria-label="Din Kültürü ve Ahlak Bilgisi Doğru"/);
  const tests = [exam(scan), exam(normalizeLgsScan({ courses: numeric }, student), "numeric")];
  const chart = render(tab.default, { student, mockExams: tests, filterType: examSeriesKey(tests[1]) });
  assert.match(chart, /Tavan 40 net/);
  assert.match(chart, /Ağırlıklı Ham Skor: 160 \/ 160/);
  assert.doesNotMatch(chart, /260 \/ 260/);
  const tree = render(progress.default, {
    profile: student, topics: [{ id: "old", isCompleted: true }], solvedQuestionsByCourse: {},
    solvedQuestionsByTopic: {}, week: { items: [{ id: "old", title: "Yabancı eski konu" }] },
  });
  assert.match(tree, /Bu yabancı dil için hazır konu listesi tanımlı değil/);
  assert.match(tree, /Mevsimler ve İklim/);
  assert.doesNotMatch(tree, /Friendship|Arapça|Yabancı eski konu/);
});

test("all six LGS courses retain partial topic lists without changing course scores", () => {
  const courses = all.map(c => row(c.courseName, c.correct - 3, 2, 1));
  const scan = normalizeLgsScan({
    courses, mode: "full_90", date: " 9.12.2026 ",
    topics: [
      { courseName: "TÜRKÇE", topicName: "Sözcük", wrongCount: "1", correctCount: null, emptyCount: null },
      { courseName: "İnk.", topicName: "Millî Uyanış", questionCount: 0, wrongCount: 2 },
      { courseName: "Din Kültürü", topicName: "Kader", questionCount: 4, correctCount: 2, wrongCount: 1, emptyCount: null },
      { courseName: "Yabancı Dil", topicName: "Friendship", correct: 1, wrong: 1, blank: 1 },
      { courseName: "LGS-Matematik", topicName: "Üçgenler", questionCount: 3, wrongCount: 1 },
      { courseName: "Fen Bilimleri", topicName: "Basınç", questionCount: 2, wrongCount: 1, emptyCount: 0 },
    ],
  }, base);
  assert.equal(scan.date, "2026-12-09");
  assert.equal(scan.topics.length, 6);
  assert.deepEqual(scan.topics.map(t => t.courseName), scan.courses.map(t => t.courseName));
  assert.deepEqual(scan.topics.map(t => [t.questionCount, t.correctCount, t.wrongCount, t.emptyCount]),
    [[1, 0, 1, 0], [2, 0, 2, 0], [4, 2, 1, 1], [3, 1, 1, 1], [1, 0, 1, 0], [2, 1, 1, 0]]);
  const plain = exam(normalizeLgsScan({ courses }, base));
  const result = { ...exam(scan), topics: scan.topics.map((t, i) => ({ ...t, courseKey: scan.courses[i].courseKey })) };
  assert.equal(examError(result), "");
  assert.equal(calculateExamTotalNet(result), calculateExamTotalNet(plain));
  assert.equal(change(base, { mockExams: [result] }).mockExams[0].topics.length, 6);
});

test("bad LGS topic rows explain the issue without consuming valid rows or fabricating dates", () => {
  const courses = [row("Mat", 16, 3, 1)];
  const topic = { courseName: "Mat", topicName: "Üçgenler" };
  const topics = [
    { ...topic, correctCount: 3, wrongCount: 1, emptyCount: 0, questionCount: 5 },
    { ...topic, wrongCount: 2, questionCount: 1 },
    { ...topic, wrongCount: -1 },
    { ...topic, wrongCount: 0, wrong: 1 },
    { ...topic, courseName: "Robotik", wrongCount: 1 },
    { ...topic, topicName: " ", wrongCount: 1 },
    { ...topic, questionCount: 4 },
    { ...topic, wrongCount: 4 },
    { ...topic, correctCount: 4, wrongCount: 2, emptyCount: 1, questionCount: 7 },
    { ...topic, correctCount: 14 },
    { ...topic, wrongCount: 1 },
  ];
  const scan = normalizeLgsScan({ courses, topics, date: "31/02/2026" }, base);
  assert.deepEqual(scan.topics.map(t => t.questionCount), [7, 1]);
  for (const reason of ["uyuşmadığı", "geçersiz", "farklı sayılar", "eşleşmedi", "Konu adı", "D/Y/B sayısı", "ders değerini", "dersin soru sayısını"])
    assert.ok(scan.warnings.some(w => w.includes(reason)), reason);
  assert.equal(scan.date, "");
  assert.equal(normalizeLgsScan({ courses }, base).date, "");
  assert.equal(normalizeLgsScan({ courses, examDate: "29/02/2028" }, base).date, "2028-02-29");
  assert.equal(normalizeLgsScan({ courses, date: "2026-12-09" }, base).date, "2026-12-09");
  const partial = normalizeLgsScan({ courses: [{ courseName: "Fen", correct: 12, wrong: 3, blank: 2 }] }, base);
  assert.equal(partial.courses[0].empty, 2);
});

test("failed parse requests return actionable errors, refund the last Free slot and never log document data", async t => {
  const previous = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "test-only";
  t.after(() => {
    if (previous == null) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previous;
  });
  const reset = new Date(Date.now() + 86400000);
  let used = 5;
  const query = value => ({ select: () => ({ lean: async () => value }) });
  const quotas = load("lib/quotas", {
    mongoose: {}, "@/lib/accounts": {}, "@/models/Student": {},
    "@/lib/plans": await import("../lib/plans.ts"),
    "@/models/Staff": { default: {
      findOne: () => query(null),
      findOneAndUpdate(filter, update) {
        if (used >= filter.$or[0].aiScanCount.$lt) return query(null);
        used += update.$inc.aiScanCount;
        return query({ aiScanResetAt: reset });
      },
      async updateOne(filter, update) {
        assert.equal(filter._id, "owner");
        assert.equal(filter.aiScanResetAt, reset);
        assert.equal(filter.aiScanCount.$gt, 0);
        used += update.$inc.aiScanCount;
      },
    } },
  });
  const { POST } = load("app/api/mock-exams/parse/route", {
    "@/lib/api-auth": { requireTeacherSession: async () => ({ ok: true, teacherId: "owner", plan: "free" }) },
    "@/lib/api": { parseObjectIdParam: () => null, jsonError: (error, status) => Response.json({ error }, { status }) },
    "@/lib/quotas": quotas,
    "@/lib/rate-limit": { consumeRateLimit: () => ({ ok: true }) },
    "@/lib/staff": { isProAllowlisted: () => false },
    "@/lib/scan": { readScan }, "@/lib/mongo": { default: async () => {} },
    "@/models/Student": { default: { findOne: () => query(base) } },
  });
  function submit(signal) {
    const body = new FormData();
    body.set("studentId", "012345678901234567890123");
    body.set("file", new File(["%PDF-private"], "private.pdf", { type: "application/pdf" }));
    body.set("free", "true");
    return POST(new Request("http://localhost/api/mock-exams/parse", { method: "POST", body, signal }));
  }
  const logs = t.mock.method(console, "warn", () => {});
  const fetch = t.mock.method(globalThis, "fetch");
  for (const [failure, status, message] of [
    [429, 429, /istek sınırına/], [503, 503, /yoğun/], [504, 504, /zaman aşımına/],
    [new DOMException("private", "TimeoutError"), 504, /zaman aşımına/],
    [new TypeError("private"), 502, /bağlantı kesildi/],
    ["private", 422, /eksik veri/],
    [JSON.stringify({ courses: [row("Fen", 21)] }), 422, /sınırı/],
  ]) {
    fetch.mock.mockImplementation(async () => {
      assert.equal(used, 6);
      if (failure instanceof Error) throw failure;
      if (typeof failure === "number") return new Response("private", { status: failure });
      return Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: failure }] } }] });
    });
    const calls = fetch.mock.callCount();
    const response = await submit();
    assert.equal(response.status, status);
    assert.match((await response.json()).error, message);
    assert.equal(fetch.mock.callCount(), calls + 1);
    assert.equal(used, 5);
  }
  assert.ok(logs.mock.callCount() >= 5);
  for (const { arguments: args } of logs.mock.calls) {
    assert.deepEqual(Object.keys(args[1]).sort(), ["status", "type"]);
    assert.doesNotMatch(JSON.stringify(args), /private|test-only/);
  }
  const controller = new AbortController();
  fetch.mock.mockImplementation(async (_, { signal }) => {
    controller.abort();
    signal.throwIfAborted();
  });
  assert.equal((await submit(controller.signal)).status, 499);
  assert.equal(used, 5);
  fetch.mock.mockImplementation(async () => Response.json({
    candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify({ courses: all }) }] } }],
  }));
  assert.equal((await submit()).status, 200);
  assert.equal(used, 6);
  assert.equal((await submit()).status, 403);
  assert.equal(used, 6);
});

test("combined LGS topics are shown once for review and never consume or multiply the lesson totals", () => {
  for (const delimiter of [";", ","]) {
    const topicName = "Millî Uyanış" + delimiter + " Ya İstiklal Ya Ölüm";
    const combined = { topicName, courseName: "İnk.", correctCount: 0, wrongCount: 1, emptyCount: 1 };
    const courses = [row("İnkılap", 8, 1, 1)];
    const scan = normalizeLgsScan({ courses, topics: [combined] }, base);
    assert.deepEqual(scan.topics, []);
    assert.ok(scan.warnings.some(w => w.includes("Birden fazla konu") && w.includes("ayrı ayrı")));
    assert.equal(scan.warnings.filter(w => w.includes(topicName) && w.includes("0/1/1")).length, 1);
    const detail = { ...combined, topicName: "Millî Uyanış" };
    const mixed = normalizeLgsScan({ courses, topics: [combined, detail] }, base);
    assert.deepEqual(mixed.topics.map(t => t.topicName), [detail.topicName]);
    assert.equal(calculateExamTotalNet(exam(mixed)), calculateExamTotalNet(exam(scan)));
  }
});
