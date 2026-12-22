import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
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

const deps = {
  react: React, "react/jsx-runtime": await import("react/jsx-runtime"),
  "react-icons/fi": await import("react-icons/fi"), "framer-motion": await import("framer-motion"),
  "@/components/ConfirmProvider": { useConfirm: () => async () => true },
  sonner: { toast: {} }, recharts: await import("recharts"),
};
for (const file of ["data/subjects", "data/denemeCourses", "data/examTemplates", "data/lgsSubjects",
  "utils/weekly", "utils/academic", "utils/pacing", "utils/curriculum", "utils/deneme", "utils/lgs-report"])
  deps["@/" + file] = await import("../" + file + ".ts");

function view(name) {
  return load("components/" + name, deps, ".tsx");
}
deps["./LgsDevelopmentReport"] = view("LgsDevelopmentReport");
deps["./LgsSubjectSettings"] = view("LgsSubjectSettings");
deps["@/components/PacingAlert"] = view("PacingAlert");
deps["@/components/CourseSolvedQuestionsInput"] = view("CourseSolvedQuestionsInput");
const Report = view("DevelopmentReportView").default;
const Print = view("WeeklyPlanPrintView").default;
const Plan = view("WeeklyPlanTab").default;
const Grades = view("LgsSchoolGrades").default;
const render = (component, props) => renderToStaticMarkup(React.createElement(component, props));
const { assignmentId, weeklyKey, topicIdFromKey, describeWeek, weekTotals, lgsAssignmentSubjects } = deps["@/utils/weekly"];
const { lgsReportSeries, schoolPlanCourses, reportedGrades } = deps["@/utils/lgs-report"];
const { getLgsExamSubjects } = deps["@/data/examTemplates"];
const { patchStudentSchema, studentPatchToUpdate } = await import("../lib/student-payload.ts");
const { prepareChange, StudentChangeError } = await import("../lib/student-changes.ts");
const { default: Student } = await import("../models/Student.ts");
const base = {
  name: "Çağrı", studentName: "Çağrı", grade: "8", track: "LGS", topics: [], mockExams: [],
  schoolGrades: [], weeklySelectedTopics: [], weeklySolvedQuestionsByCourse: {},
  weeklySolvedQuestionsByTopic: {}, solvedQuestionsByTopic: {}, solvedQuestionsByCourse: {},
};
const write = (student, data) => {
  const body = patchStudentSchema.parse(data);
  return { ...student, ...prepareChange(student, body, studentPatchToUpdate(body)) };
};
const entry = { id: "one", subject: "Arapça", term: 1, examIndex: 1, score: 0 };
const long = "Öğrenci. % Çalışma :: " + "ğ".repeat(38);

test("weekly presets toggle independently and removed elective homework survives printing and archive", async () => {
  assert.equal(lgsAssignmentSubjects(base).length, 4);
  const iho = { ...base, schoolType: "IHO", schoolGrades: [entry] };
  assert.equal(lgsAssignmentSubjects(iho).length, 8);
  const extra = write(iho, { customSubjects: [long], disabledPlanSubjectKeys: ["IHO-Arapca"] });
  assert.ok(!lgsAssignmentSubjects(extra).some(s => s.name === "Arapça"));
  assert.equal(lgsAssignmentSubjects(extra).at(-1).name, long);
  const id = assignmentId(long, "2. etkinlik :: %2E");
  const key = weeklyKey(id);
  assert.ok(!key.includes("."));
  assert.equal(topicIdFromKey(key), id);
  const planned = write(extra, {
    weeklySelectedTopics: [id], weeklySolvedQuestionsByTopic: { [key]: 12 }, weeklyActualByTopic: { [key]: 6 },
  });
  const removed = write(planned, { customSubjects: [], disabledPlanSubjectKeys: [] });
  assert.ok(lgsAssignmentSubjects(removed).some(s => s.name === "Arapça"));
  assert.equal(lgsAssignmentSubjects(removed).length, 8);
  assert.deepEqual(removed.schoolGrades, [entry]);
  const doc = new Student({ ...removed, teacherEmail: "teacher@example.invalid" });
  await doc.validate();
  const saved = doc.toObject();
  const week = describeWeek(saved);
  assert.deepEqual(weekTotals(week), { target: 12, actual: 6, percent: 50 });
  assert.equal(week.items[0].course, long);
  assert.ok(render(Print, { ...removed, preview: true }).includes(long));
  const closed = write(saved, { archiveWeek: true });
  assert.deepEqual(closed.weeklyHistory[0].items, week.items);
  assert.deepEqual(closed.weeklySelectedTopics, []);
});

test("DE and FR allow optional homework and never display old English units on screen or in print", () => {
  for (const foreignLanguage of ["DE", "FR"]) {
    const student = { ...base, foreignLanguage, schoolType: "IHO",
      weeklySelectedTopics: ["LGS-Dil-en-friendship", assignmentId("Yabancı Dil", "Okuma çalışması")] };
    assert.equal(lgsAssignmentSubjects(student)[0].name, "Yabancı Dil");
    assert.equal(describeWeek(student).items.length, 2);
    for (const html of [render(Plan, { ...student, student }), render(Print, { ...student, preview: true })]) {
      assert.match(html, /Okuma çalışması/);
      assert.doesNotMatch(html, /Friendship|Teen Life|TYT|AYT|Edebiyat/);
    }
    assert.equal(schoolPlanCourses(student.weeklySelectedTopics).length, 0);
  }
  assert.equal(describeWeek({ ...base, weeklySelectedTopics: ["LGS-Dil-en-friendship"] }).items[0].title, "Friendship");
});

test("written exams accept 0, 100, empty date and date-only entries, preserving inactive subjects", async () => {
  const future = { ...entry, id: "two", examIndex: 2, date: "2028-02-29" };
  delete future.score;
  const updated = write(base, { schoolGrades: [{ ...entry, date: "" }, future] });
  assert.equal(updated.schoolGrades[0].date, undefined);
  assert.equal(updated.schoolGrades[1].score, undefined);
  assert.equal(write(base, { schoolGrades: [{ ...entry, score: 100 }] }).schoolGrades[0].score, 100);
  for (const bad of [{ score: -1 }, { score: 101 }, { date: "2027-02-29" }, { score: undefined, date: "" }])
    assert.equal(patchStudentSchema.safeParse({ schoolGrades: [{ ...entry, ...bad }] }).success, false);
  assert.throws(() => write(base, { schoolGrades: [{ ...entry, examIndex: 3 }] }), StudentChangeError);
  assert.throws(() => write({ track: "YKS" }, { schoolGrades: [future] }), StudentChangeError);
  const disabled = write({ ...updated, schoolType: "IHO" }, { disabledPlanSubjectKeys: ["IHO-Arapca"] });
  const doc = new Student({ ...disabled, teacherEmail: "teacher@example.invalid" });
  await doc.validate();
  const saved = doc.toObject();
  assert.deepEqual(saved.schoolGrades, [entry, future]);
  const html = render(Grades, { student: saved, entries: saved.schoolGrades });
  assert.match(html, /Pasif ders/);
  assert.match(html, /2028-02-29/);
  assert.match(html, /Ort. 0/);
  assert.doesNotMatch(html, /NaN|3\. Yazılı/);
  assert.deepEqual(reportedGrades([future, entry], "2028-03-01"), [entry]);
  assert.deepEqual(write(disabled, { schoolGrades: [entry] }).schoolGrades, [entry]);
});

function exam(id, mode, exempt = false, branchKey, perfect = true) {
  const lgs = { mode, isReligiousExempt: exempt, branchKey };
  return { id, name: "Sınav " + id, date: "2026-12-01", type: "LGS", lgs,
    courses: getLgsExamSubjects(mode, lgs).map(s => ({
      courseKey: s.key, correct: perfect ? s.maxQuestions : 0, wrong: 0, empty: perfect ? 0 : s.maxQuestions,
    })) };
}
test("report charts separate each mode, exemption snapshot and branch with the correct ceiling", () => {
  const mockExams = [exam("1", "full_90", false, undefined, false), exam("2", "full_90"),
    exam("3", "full_90", true), exam("4", "sozel_50"), exam("5", "sozel_50", true),
    exam("6", "sayisal_40"), exam("7", "brans", false, "LGS-Matematik"), exam("8", "brans", false, "LGS-Dil")];
  const groups = lgsReportSeries(mockExams);
  assert.deepEqual(groups.map(g => g.average), [45, 80, 50, 40, 40, 20, 10]);
  assert.equal(new Set(groups.map(g => g.key)).size, 7);
  const html = render(Report, { ...base, isReligiousExempt: true, foreignLanguage: "DE", mockExams });
  assert.equal(html, render(Report, { ...base, isReligiousExempt: false, foreignLanguage: "DE", mockExams }));
  assert.equal(html.match(/net gelişimi/g).length, 7);
  assert.match(html, /Tam Deneme — DKAB Muaf \(80 soru\)/);
  assert.match(html, /Matematik Branş \(20 soru\)/);
  for (const score of [270, 260, 110, 100, 160, 80, 10])
    assert.ok(html.includes("Ağırlıklı Ham Skor: " + score + " / " + score));
  assert.equal(html.match(/Resmî MEB puanı veya yüzdelik dilim değildir\./g).length, 8);
  assert.match(html, /Bu yabancı dil için hazır konu listesi tanımlı değil/);
  assert.doesNotMatch(html, /NaN|Tahmini Puan|TYT|AYT|Arapça|Friendship/);
});

test("YKS and LGS report headers include a printable, escaped coach signature", () => {
  for (const track of ["YKS", "LGS"]) {
    const html = render(Report, { ...base, grade: track === "LGS" ? "8" : "12", track,
      signature: "Çağla & Ali · Rehber Öğretmen" });
    assert.ok(html.includes("Çağla &amp; Ali · Rehber Öğretmen"));
  }
});

test("school box appears only for real grades, upcoming dates or school assignments", () => {
  const title = "Yaklaşan Yazılılar / Okul Dersleri Özeti";
  const empty = render(Report, { ...base, customSubjects: ["Boş ders"] });
  assert.ok(!empty.includes(title));
  assert.match(empty, /Henüz LGS denemesi/);
  assert.doesNotMatch(empty, /NaN|undefined/);
  const scheduled = { ...entry, score: undefined, date: "2999-01-01" };
  for (const fields of [{ schoolGrades: [entry] }, { schoolGrades: [scheduled] },
    { schoolCourses: schoolPlanCourses([assignmentId(long, "")]) }])
    assert.ok(render(Report, { ...base, ...fields }).includes(title));
  assert.ok(!render(Report, { ...base, schoolGrades: [{ ...scheduled, date: "2000-01-01" }] }).includes(title));
});

test("legacy YKS report and weekly print retain the old layout and omit LGS attempts", () => {
  const legacy = { ...base, grade: "12", track: undefined, schoolGrades: [entry],
    weeklySelectedTopics: ["tyt-tur-1"], weeklySolvedQuestionsByTopic: { "tyt-tur-1": 40 } };
  const print = render(Print, legacy);
  assert.match(print, /TYT — Türkçe/);
  assert.match(print, /Sözcükte Anlam/);
  assert.match(print, /40 soru/);
  const html = render(Report, legacy);
  assert.equal(html, render(Report, { ...legacy, track: "YKS", mockExams: [exam("1", "full_90")] }));
  assert.match(html, /TYT/);
  assert.match(html, /AYT/);
  assert.doesNotMatch(html + print, /data-pdf-flow|Ağırlıklı Ham Skor|NaN/);
});

test("dashboard and admin totals include homework once, with six exam subjects and no school topics", async () => {
  const id = assignmentId("Arapça", "Okuma");
  const key = weeklyKey(id);
  const student = write({ ...base, _id: "1", schoolType: "IHO", courseKeys: ["LGS::Matematik"] }, {
    weeklySelectedTopics: [id], weeklySolvedQuestionsByTopic: { [key]: 15 },
    ...deps["@/utils/weekly"].weeklyAnswerUpdate(base, id, 8),
    schoolGrades: [entry], disabledPlanSubjectKeys: ["IHO-Arapca"],
  });
  const courses = deps["@/utils/curriculum"].getProfileCurriculum(student).LGS;
  assert.equal(Object.keys(courses).length, 6);
  assert.ok(!Object.hasOwn(courses, "Arapça"));
  const week = describeWeek(student);
  assert.deepEqual(weekTotals(week), { target: 15, actual: 8, percent: 53 });
  const flags = deps["@/utils/academic"].weeklyFlags(student);
  assert.equal(flags.missing, false);
  assert.equal(flags.behind, true);
  const route = load("app/api/admin/overview/route", {
    ...deps, "next/server": { NextResponse: Response }, "@/lib/api": {},
    "@/lib/api-auth": { requireAdminSession: async () => ({ ok: true }) },
    "@/lib/mongo": { default: async () => {} },
    "@/lib/staff": { listTeachers: async () => [], publicTeacherEmail: x => x },
    "@/models/Student": { default: { find: () => ({
      select(fields) {
        assert.ok(fields.track && fields.weeklySelectedTopics && fields.weeklyActualByTopic);
        return this;
      },
      sort() { return this; }, limit() { return this; }, lean: async () => [student],
    }) } },
    "@/utils/student": await import("../utils/student.ts"),
  });
  const { students: [summary] } = await (await route.GET()).json();
  assert.equal(summary.weeklyTopicCount, 1);
  assert.equal(summary.weeklySolvedQuestions, 15);
  assert.equal(summary.weeklyActual, 8);
  assert.equal(summary.totalSolvedQuestions, 8);
  assert.equal(summary.progress, 0);
});

test("İHL retains the third written exam and legacy course selection without LGS options", () => {
  const third = { ...entry, subject: "Kelam", examIndex: 3, score: 85 };
  const student = write({ ...base, track: "YKS", grade: "12", schoolType: "IHL" }, {
    schoolGrades: [third], weeklySelectedTopics: ["tyt-tur-1"],
  });
  assert.deepEqual(student.schoolGrades, [third]);
  const grades = render(view("SchoolGradesTab").default, student);
  assert.match(grades, /Kelam/);
  assert.match(grades, /Mesleki Arapça/);
  assert.match(grades, /value="85"/);
  const plan = render(Plan, { ...student, student });
  assert.match(plan, /Sözcükte Anlam/);
  assert.doesNotMatch(plan + grades, /LGS|Okul ve seçmeli dersleri yönet|NaN/);
});

test("removing a school task or card persists through PATCH and GET without deleting grades or archived work", async () => {
  const { removeSchoolAssignments } = deps["@/utils/weekly"];
  const course = "Robotik Kodlama";
  const first = assignmentId(course, "1. etkinlik");
  const second = assignmentId(course, "");
  const music = assignmentId("Müzik", "Nota");
  const ids = [first, second, music, "LGS-Turkce-sozcuk"];
  const counters = n => Object.fromEntries(ids.map(id => [weeklyKey(id), n]));
  const original = {
    ...base, teacherEmail: "teacher@example.invalid", customSubjects: [course],
    schoolGrades: [{ ...entry, subject: course }], weeklySelectedTopics: ids,
    weeklySolvedQuestionsByCourse: { "Okul-Robotik Kodlama": 6, "LGS-Turkce": 4 },
    weeklyActualByTopic: counters(2), weeklySolvedQuestionsByTopic: counters(5),
    solvedQuestionsByTopic: counters(7), weeklyNote: "Devam",
  };
  const weeklyHistory = write(original, { archiveWeek: true }).weeklyHistory;
  let doc = new Student({ ...original, weeklyHistory });
  const id = doc.id;
  const server = { NextResponse: Response };
  const { GET, PATCH } = load("app/api/students/[id]/route", {
    "next/server": server, "@/lib/api": load("lib/api", { "next/server": server, mongoose: await import("mongoose") }),
    "@/lib/api-auth": { requireTeacherSession: async () => ({ ok: true, scope: {} }) },
    "@/lib/student-changes": await import("../lib/student-changes.ts"),
    "@/lib/student-payload": await import("../lib/student-payload.ts"),
    "@/lib/mail": {}, "@/lib/quotas": { QuotaError: class extends Error {} },
    "@/lib/mongo": { default: async () => {} },
    "@/models/Student": { default: {
      findOne: async () => doc,
      findOneAndUpdate: (_, { $set, $inc }) => ({ exec: async () => {
        doc = new Student({ ...doc.toObject(), ...$set, progressVersion: doc.progressVersion + $inc.progressVersion });
        await doc.validate();
        return doc;
      } }),
    } },
  });
  const params = { params: Promise.resolve({ id }) };
  const url = "https://example.invalid/api/students/" + id;
  const reload = async () => (await GET(new Request(url), params)).json();
  const start = await reload();
  const plan = student => render(Plan, { ...student, student });
  assert.match(plan(start), /Robotik Kodlama · 1\. etkinlik ödevini sil/);
  assert.match(plan(start), /Robotik Kodlama dersini bu haftadan kaldır/);
  for (const removed of [[first], [second], [music]]) {
    const student = await reload();
    const changes = removeSchoolAssignments(student, removed);
    const response = await PATCH(new Request(url, {
      method: "PATCH", body: JSON.stringify({ ...changes, progressVersion: student.progressVersion, archiveWeek: false }),
    }), params);
    assert.equal(response.status, 200);
    const saved = await reload();
    assert.deepEqual(saved.weeklySelectedTopics, student.weeklySelectedTopics.filter(id => !removed.includes(id)));
    assert.deepEqual(saved.weeklySolvedQuestionsByCourse,
      saved.weeklySelectedTopics.includes(second) ? start.weeklySolvedQuestionsByCourse : { "LGS-Turkce": 4 });
    for (const key of ["weeklyActualByTopic", "weeklySolvedQuestionsByTopic"]) {
      const expected = { ...student[key] };
      for (const id of removed) delete expected[weeklyKey(id)];
      assert.deepEqual(saved[key], expected);
    }
    for (const key of ["customSubjects", "schoolGrades", "weeklyHistory", "weeklyNote", "solvedQuestionsByTopic"])
      assert.deepEqual(saved[key], start[key]);
    if (removed.includes(second)) assert.doesNotMatch(plan(saved), /Okul - Robotik Kodlama/);
  }
  const cleared = removeSchoolAssignments(start, [first, second]);
  assert.deepEqual(cleared.weeklySelectedTopics, [music, ids[3]]);
  assert.deepEqual(describeWeek({ ...start, ...cleared }).items.map(t => t.course), ["Müzik", "Türkçe"]);
});

const ReportModal = load("components/DevelopmentReportModal", {
  ...deps, "react-icons/fa": await import("react-icons/fa"),
  "@/components/DevelopmentReportView": { default: Report },
  "@/components/ui/useAndroidBack": { useAndroidBack() {} },
  "@/components/ui/soft-motion": { useSoftTransition() {} },
  "@/components/ui/FieldSelect": { default: () => null },
  "@/lib/report-token": await import("../lib/report-token.ts"),
  "@/utils/exam-insights": await import("../utils/exam-insights.ts"),
  "@/utils/exam-checks": await import("../utils/exam-checks.ts"),
  "@/utils/exportPdf": {}, "@/utils/student-saves": {},
}, ".tsx").default;

function reportDraft(student, examFilter = "ALL") {
  const modal = render(ReportModal, { ...student, student, studentId: "1", isOpen: true, examFilter });
  return modal.match(/<textarea[^>]*>([\s\S]*?)<\/textarea>/)[1];
}

test("LGS draft covers both full series even with a filter and keeps saved lines in the web and PDF report", () => {
  const student = { ...base, mockExams: [exam("a", "full_90"), exam("b", "full_90", true)] };
  const draft = reportDraft(student, "LGS:full_90::muaf");
  const lines = ["Tam Deneme (90 soru) · 90 net.", "Tam Deneme — DKAB Muaf (80 soru) · 80 net."];
  assert.deepEqual(draft.split("\n"), lines);
  assert.doesNotMatch(draft, /Son 1 sınavın|eskiden yeniye|Tam 90/);
  const saved = write(student, { reportComment: draft });
  const html = render(Report, saved);
  assert.ok(html.includes('data-pdf-rows=""><h2 class="font-bold">Öğretmen değerlendirmesi</h2><p>' +
    lines.join("</p><p>") + "</p>"));
  assert.equal(reportDraft({ ...saved, mockExams: [] }), draft);
  assert.equal(reportDraft(base), "Henüz LGS denemesi kaydedilmedi.");
});

test("LGS draft orders up to three recent nets within each session or branch", () => {
  const branch = (day, correct) => ({
    ...exam(String(day), "brans", false, "LGS-Matematik"), date: "2026-12-0" + day,
    courses: [{ courseKey: "LGS-Matematik", correct, wrong: 0, empty: 20 - correct }],
  });
  const mockExams = [branch(4, 18), branch(1, 7), branch(3, 15), branch(2, 12),
    exam("s", "sozel_50"), exam("n", "sayisal_40"), exam("f", "brans", false, "LGS-Fen")];
  assert.deepEqual(reportDraft({ ...base, mockExams }).split("\n"), [
    "Matematik Branş (20 soru) · Son 3 denemede 12 → 15 → 18 net.",
    "Sözel (50 soru) · 50 net.", "Sayısal (40 soru) · 40 net.", "Fen Bilimleri Branş (20 soru) · 20 net.",
  ]);
  assert.equal(reportDraft({ ...base, mockExams: mockExams.slice(0, 2) }),
    "Matematik Branş (20 soru) · Son 2 denemede 7 → 18 net.");
});

test("YKS and legacy İHL report drafts retain the original wording and filter", () => {
  const mockExams = [20, 30].map((correct, i) => ({
    id: String(i), type: "TYT", date: "2026-01-0" + (i + 1),
    courses: [{ courseKey: "TYT-Turkce", correct, wrong: 4, empty: 36 - correct }],
  }));
  for (const track of ["YKS", undefined]) {
    const student = { ...base, track, grade: "12", schoolType: "IHL", mockExams: [...mockExams, exam("a", "full_90")] };
    assert.equal(reportDraft(student), "TYT · Son 2 sınavın netleri (eskiden yeniye) 19 → 29.");
    assert.equal(reportDraft(student, "AYT"), "");
    assert.equal(reportDraft({ ...student, mockExams: mockExams.slice(0, 1) }), "TYT · Son 1 sınavın netleri (eskiden yeniye) 19.");
  }
});
