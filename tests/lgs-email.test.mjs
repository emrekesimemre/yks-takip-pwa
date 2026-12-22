import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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

const { getLgsExamSubjects } = await import("../data/examTemplates.ts");
const { assignmentId, weeklyKey } = await import("../utils/weekly.ts");
const { getPacingTargetDate } = await import("../utils/pacing.ts");
const emails = await import("../lib/emails.ts");
const { developmentReportHtml } = emails;
const base = {
  studentName: "Çağrı & Aydın", teacherEmail: "teacher@example.invalid", target: "Fen Lisesi",
  track: "LGS", grade: "8", schoolType: "IHO", topics: [], solvedQuestionsByCourse: {},
  solvedQuestionsByTopic: {}, mockExams: [], schoolGrades: [], weeklySelectedTopics: [],
};
const legacy = {
  ...base, track: "YKS", schoolType: "IHL", grade: "12", field: "sayisal", target: "Tıp",
  topics: [{ id: "tyt-tur-1", isCompleted: true }], solvedQuestionsByTopic: { "tyt-tur-1": 40 },
  reportComment: "Düzenli <tekrar> & okuma",
  schoolGrades: [{ subject: "Kur'an-ı Kerim", term: 1, examIndex: 3, score: 85 }],
  mockExams: [20, 30].map((correct, i) => ({
    type: "TYT", date: "2026-01-0" + (i + 1),
    courses: [{ courseKey: "TYT-Turkce", correct, wrong: 4, empty: 36 - correct }],
  })),
};
function stableHtml(input) {
  return developmentReportHtml(input).replace(/\d{1,2} \p{L}+ \d{4}/u, "[date]");
}
function exam(id, mode, exempt = false, branchKey, perfect = true) {
  const lgs = { mode, isReligiousExempt: exempt, branchKey };
  return { id, name: "Sınav " + id, date: "2026-12-01", type: "LGS", lgs,
    courses: getLgsExamSubjects(mode, lgs).map(s => ({
      courseKey: s.key, correct: perfect ? s.maxQuestions : 0, wrong: 0, empty: perfect ? 0 : s.maxQuestions,
    })) };
}

const box = "Yaklaşan Yazılılar / Okul Dersleri Özeti";
const noUnits = "Bu yabancı dil için hazır konu listesi tanımlı değil; deneme netleri ders bazlı takip edilir.";
const grade = { subject: "Arapça", term: 1, examIndex: 1 };

test("YKS and legacy İHL mail match the pre-LGS HTML except the date and new neutral signature", () => {
  const html = stableHtml(legacy);
  assert.match(html, /TYT: 2 deneme, ortalama 24 net, son 29 net/);
  assert.match(html, /3\. yazılı/);
  assert.equal(stableHtml({ ...legacy, track: undefined }), html);
  // Captured from the original mailer with the neutral coach signature and date replaced.
  assert.equal(createHash("sha256").update(html).digest("hex"),
    "7ee78dc425fc093ad8050924f2540a4b9b74c082720a4b2c75946e2ef05298d7");
});

test("both parent mail templates use escaped signatures and never derive them from email", () => {
  for (const student of [base, legacy]) {
    for (const [teacherName, teacherTitle, label] of [
      ["", "", "Koç"], [base.teacherEmail, null, "Koç"], ["   ", "Rehber Öğretmen", "Rehber Öğretmen"],
      ["Ali & Ece", "<Koç>", "Ali &amp; Ece · &lt;Koç&gt;"],
    ]) {
      const html = developmentReportHtml({ ...student, teacherName, teacherTitle });
      assert.ok(html.includes("Bu rapor " + label + " tarafından gönderildi."));
      assert.ok(!html.includes(base.teacherEmail));
    }
  }
});

test("each LGS series uses the recorded exemption, its own net average and raw score ceiling", () => {
  const mockExams = [
    ...legacy.mockExams, exam("1", "full_90", false, undefined, false), exam("2", "full_90"),
    exam("3", "full_90", true), exam("4", "sozel_50"), exam("5", "sozel_50", true),
    exam("6", "sayisal_40"), exam("7", "brans", false, "LGS-Matematik"),
    exam("8", "brans", false, "LGS-Dil"),
  ];
  const html = developmentReportHtml({ ...base, mockExams, isReligiousExempt: true });
  assert.equal(html, developmentReportHtml({ ...base, mockExams, isReligiousExempt: false }));
  const sections = html.split("<h3 ").slice(1);
  assert.equal(sections.length, 7);
  for (const [i, [name, max, score]] of [
    ["Tam Deneme", 90, 270], ["Tam Deneme — DKAB Muaf", 80, 260],
    ["Sözel", 50, 110], ["Sözel — DKAB Muaf", 40, 100], ["Sayısal", 40, 160],
    ["Matematik Branş", 20, 80], ["Yabancı Dil Branş", 10, 10],
  ].entries()) {
    assert.ok(sections[i].includes(name + " (" + max + " soru)"));
    assert.ok(sections[i].includes("Ortalama " + (i === 0 ? 45 : max) + " net"));
    assert.ok(sections[i].includes("Toplam " + max + " / " + max + " net"));
    assert.ok(sections[i].includes("Ağırlıklı Ham Skor: " + score + " / " + score));
  }
  assert.match(html, /Ağırlıklı Ham Skor: 0 \/ 270/);
  assert.equal(html.match(/Ağırlıklı Ham Skor: [\d.]+ \/ \d+<\/strong><br>\s*<span [^>]*>Resmî MEB puanı veya yüzdelik dilim değildir\./g)?.length, 8);
  assert.doesNotMatch(html, /TYT|AYT|Tahmini Puan|NaN|undefined/);
});

const reportDeps = { "react/jsx-runtime": await import("react/jsx-runtime") };
for (const file of ["data/examTemplates", "utils/academic", "utils/curriculum", "utils/deneme", "utils/lgs-report"])
  reportDeps["@/" + file] = await import("../" + file + ".ts");
const Report = load("components/LgsDevelopmentReport", reportDeps, ".tsx").default;
const renderReport = props => renderToStaticMarkup(React.createElement(Report, props));

test("DE and FR only count current exam units and questions, matching the PDF", () => {
  const id = assignmentId("Arapça", "Okuma");
  for (const foreignLanguage of ["DE", "FR"]) {
    const student = { ...base, foreignLanguage, weeklySelectedTopics: [id],
      topics: ["LGS-Turkce-sozcuk", "LGS-Dil-en-friendship", id].map(id => ({ id, isCompleted: true })),
      solvedQuestionsByCourse: { "LGS-Turkce": 7 },
      solvedQuestionsByTopic: { "LGS-Turkce-sozcuk": 5, "LGS-Dil-en-friendship": 50, [weeklyKey(id)]: 75 },
    };
    const html = developmentReportHtml(student);
    const report = renderReport(student);
    const progress = html.split("Konu ilerlemesi")[1].split("Deneme özeti")[0];
    assert.equal(progress.match(/<tr>/g)?.length, 6);
    assert.ok(progress.includes(noUnits));
    assert.doesNotMatch(progress, /Friendship|Teen Life|İngilizce|Arapça|Okuma/);
    assert.match(progress, /12 soru · %\d+ tamamlandı/);
    for (const pattern of [/Konu ilerlemesi · \d+\/\d+/, /12 soru · %\d+ tamamlandı/]) {
      assert.ok(html.match(pattern));
      assert.equal(html.match(pattern)[0], report.match(pattern)[0]);
    }
  }
});

test("empty report hides school summary until a grade, upcoming date or school plan exists", () => {
  const empty = developmentReportHtml({ ...base, customSubjects: ["Hafızlık"],
    weeklySelectedTopics: [assignmentId("Yabancı Dil", "Okuma")],
    schoolGrades: [{ ...grade, date: "2001-02-03" }] });
  assert.ok(!empty.includes(box));
  assert.match(empty, /Henüz LGS denemesi kaydedilmedi/);
  assert.doesNotMatch(empty, /undefined|NaN|<table[^>]*>\s*<\/table>/);
  for (const [data, snippet] of [
    [{ schoolGrades: [{ ...grade, score: 0 }] }, "0/100"],
    [{ schoolGrades: [{ ...grade, date: "2999-10-15" }] }, "15.10.2999"],
    [{ weeklySelectedTopics: [assignmentId("Müzik", "Ritim")] }, "Ritim"],
  ]) {
    const html = developmentReportHtml({ ...base, ...data });
    assert.ok(html.includes(box) && html.includes(snippet));
  }
});

test("HTML escapes student, teacher, target, comments, exam, school subject and assignment text", () => {
  const unsafe = '<script>"&\'</script>';
  const course = "Ders " + unsafe;
  const html = developmentReportHtml({ ...base, studentName: "Öğrenci " + unsafe,
    teacherName: "Koç " + unsafe, reportComment: "Yorum " + unsafe, target: "Hedef " + unsafe,
    mockExams: [{ ...exam("a", "full_90"), name: "Deneme " + unsafe }],
    customSubjects: [course], schoolGrades: [{ ...grade, subject: "Yazılı " + unsafe, score: 90 }],
    weeklySelectedTopics: [assignmentId(course, "Ödev " + unsafe)] });
  assert.doesNotMatch(html, /<\/?script>/i);
  for (const label of ["Öğrenci", "Koç", "Yorum", "Hedef", "Deneme", "Yazılı", "Ders", "Ödev"])
    assert.ok(html.includes(label + " &lt;script&gt;&quot;&amp;&#39;&lt;/script&gt;"));
});

test("report route renders the stored profile and homework, with a mocked mail transport", async () => {
  const recipient = "parent@example.invalid";
  const data = { ...base, name: base.studentName, parentEmail: recipient, foreignLanguage: "FR",
    weeklySelectedTopics: [assignmentId("Arapça", "Okuma")], mockExams: [exam("1", "full_90", true)] };
  let sent;
  const { POST } = load("app/api/students/[id]/report-email/route", {
    "next/server": { NextResponse: Response }, "@/lib/emails": emails,
    "@/lib/mail": { sendMail: async mail => { sent = mail; return { sent: true }; } },
    "@/lib/api": { parseObjectIdParam: () => null, clientIp: () => "local", isMongoCastError: () => false },
    "@/lib/mongo": { default: async () => {} }, "@/utils/student": await import("../utils/student.ts"),
    "@/models/Student": { default: { findOne: async () => ({ parentEmail: recipient, toObject: () => data }) } },
    "@/lib/api-auth": { requireTeacherSession: async () => ({ ok: true, email: base.teacherEmail, teacherName: "Emre & Ali" }) },
    "@/lib/rate-limit": { consumeRateLimit: () => ({ ok: true }) },
  });
  const response = await POST(new Request("https://example.invalid", { method: "POST",
    body: JSON.stringify({ recipient, progressVersion: 0, track: "YKS" }) }), { params: Promise.resolve({ id: "1" }) });
  assert.equal(response.status, 200);
  assert.equal(sent.to, recipient);
  assert.equal(sent.replyTo, base.teacherEmail);
  for (const label of [noUnits, "Emre &amp; Ali", "Okuma", "Ağırlıklı Ham Skor: 260 / 260"])
    assert.ok(sent.html.includes(label));
});

test("course modal shows the pacing date, conditional reset, save scope and keyboard focus", async () => {
  const deps = { react: React, "react/jsx-runtime": await import("react/jsx-runtime"),
    "react-icons/fi": await import("react-icons/fi"), sonner: {},
    "@/components/ConfirmProvider": { useConfirm: () => async () => true },
    "@/components/ui/FieldSelect": {}, "@/utils/form-toast": {}, "@/utils/student-saves": {}, "./ui/AnimatedModal": {},
  };
  for (const file of ["data/subjects", "data/lgsSubjects", "utils/pacing", "utils/academic", "utils/curriculum"])
    deps["@/" + file] = await import("../" + file + ".ts");
  deps["./LgsSubjectSettings"] = load("components/LgsSubjectSettings", deps, ".tsx");
  const { StudentPlanSettings } = load("components/StudentTools", deps, ".tsx");
  const render = student => renderToStaticMarkup(React.createElement(StudentPlanSettings, { student }));
  for (const student of [base, legacy]) {
    const auto = render(student);
    const target = getPacingTargetDate(undefined, student.grade).toLocaleDateString("tr-TR", { dateStyle: "long" });
    assert.ok(auto.includes("Otomatik hedef aktif: " + target));
    assert.ok(!auto.includes("Otomatik tarihe dön"));
    const custom = render({ ...student, deadline: "2028-04-01" });
    assert.ok(custom.includes("Otomatik tarihe dön") && !custom.includes("Otomatik hedef aktif"));
  }
  assert.match(render(base), /<summary [^>]*focus-visible:ring-2/);
  assert.match(render(base), /Tarihi Kaydet/);
  assert.match(render(base), /anında kaydedilir/);
  assert.match(render(legacy), /Dersleri ve Tarihi Kaydet/);
  assert.doesNotMatch(render(legacy), /anında kaydedilir/);
});

test("LGS web, PDF and email separate scheduled exams from grades and hide empty subheadings", () => {
  const future = [
    { ...grade, id: "1", subject: "Müzik", date: "2999-05-01" },
    { ...grade, id: "2", subject: "Robotik", date: "2999-04-01" },
  ];
  const graded = [
    { ...grade, id: "3", score: 0, date: "2999-03-01" },
    { ...grade, id: "4", subject: "Resim", score: 100 },
  ];
  const upcoming = "Yaklaşan yazılılar";
  const recorded = "Girilen yazılı notları";
  for (const render of [developmentReportHtml, renderReport]) {
    const summary = schoolGrades => render({ ...base, schoolGrades }).split(box)[1];
    const full = summary([...future, ...graded, { ...grade, id: "5", subject: "Eski", date: "2000-01-01" }]);
    assert.match(full, /Yaklaşan yazılılar.*Robotik.*01\.04\.2999.*Müzik.*01\.05\.2999.*Girilen yazılı notları.*Resim.*100\/100.*Arapça.*0\/100/s);
    assert.doesNotMatch(full, /Eski/);
    assert.ok(summary(future).includes(upcoming) && !summary(future).includes(recorded));
    assert.ok(summary(graded).includes(recorded) && !summary(graded).includes(upcoming));
    const plan = render({ ...base, weeklySelectedTopics: [assignmentId("Müzik", "Ritim")], schoolCourses: ["Müzik"] });
    assert.match(plan, /Haftalık plan · .*Müzik/);
    assert.ok(!plan.includes(upcoming) && !plan.includes(recorded));
  }
});
