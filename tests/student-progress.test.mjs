// Run with Node 22.15+ using node --test tests/student-progress.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

const root = new URL("../", import.meta.url);
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) {
      return next(new URL(specifier.slice(2) + ".ts", root).href, context);
    }
    if (
      ["./curriculum", "./weekly", "./deneme", "./academic"].includes(
        specifier,
      ) &&
      context.parentURL?.startsWith(root.href)
    ) {
      return next(specifier + ".ts", context);
    }
    return next(specifier, context);
  },
});

const { getStudentTopics, getOverallProgress, getTotalSolvedQuestions } =
  await import("../utils/curriculum.ts");
const { normalizeTopics } = await import("../utils/student.ts");
const { calculateExamTotalNet } = await import("../utils/deneme.ts");
const { getDenemeExamTypesForStudent } =
  await import("../data/denemeCourses.ts");
const { getPacingTargetDate } = await import("../utils/pacing.ts");
const { describeWeek, weekTotals, weeklyKey, courseTarget, topicTotalUpdate, weeklyAnswerUpdate } =
  await import("../utils/weekly.ts");
const { useStudentStore } = await import("../store/useStudentStore.ts");
const { saveProgress, waitForSaves } =
  await import("../utils/student-saves.ts");
const { patchStudentSchema, studentPatchToUpdate } =
  await import("../lib/student-payload.ts");

test("only selected topics count, including custom exam topics and legacy course targets", () => {
  const custom = "custom::Matematik::2. derece";
  const week = describeWeek({
    grade: "12",
    field: "sayisal",
    weeklySelectedTopics: ["tyt-tur-1", "tyt-tur-1", custom],
    weeklySolvedQuestionsByTopic: {
      "tyt-tur-1": 20,
      "tyt-tur-2": 30,
      [weeklyKey(custom)]: 10,
    },
    weeklySolvedQuestionsByCourse: { "TYT-Türkçe": 5, "TYT-Fizik": 50 },
    weeklyActualByTopic: { "tyt-tur-1": 10, [weeklyKey(custom)]: 4 },
  });
  assert.equal(week.items.length, 2);
  assert.equal(week.items[1].title, "2. derece");
  assert.equal(courseTarget(week, "TYT", "Türkçe", { "TYT-Türkçe": 5 }), 25);
  assert.deepEqual(weekTotals(week), { target: 35, actual: 14, percent: 40 });
  assert.equal(weekTotals(describeWeek({})).percent, null);
});

test("grade-specific sections and fields use original topic IDs", () => {
  const science = getStudentTopics("12", "sayisal");
  const verbal = getStudentTopics("mezun", "sozel");
  const done = science.map((t) => ({ id: t.id, isCompleted: true }));
  assert.equal(getOverallProgress(done, "12", "sayisal"), 100);
  assert.ok(getOverallProgress(done, "12", "sozel") < 100);
  assert.ok(verbal.some((t) => t.course === "Edebiyat"));
  assert.ok(!science.some((t) => t.course === "Edebiyat"));
  assert.deepEqual(
    science.filter((t) => t.exam === "TYT"),
    verbal.filter((t) => t.exam === "TYT"),
  );
  assert.equal(
    getTotalSolvedQuestions(
      {},
      { "tyt-tur-1": 12, "ayt-tar-1": 45 },
      "12",
      "sayisal",
    ),
    12,
  );
  const repeat = getStudentTopics("10").find((t) => t.exam.includes("Tekrar"));
  assert.equal(
    describeWeek({ grade: "10", weeklySelectedTopics: [repeat.id] }).items[0]
      .exam,
    repeat.exam,
  );
  assert.equal(
    getPacingTargetDate(new Date(2027, 3, 1), "12").getFullYear(),
    2027,
  );
});

test("exam and weekly plan changes are in the same patch and archive is server-controlled", () => {
  const body = patchStudentSchema.parse({
    progressVersion: 2,
    weeklySelectedTopics: ["custom::Dil::Çeviri"],
    mockExams: [
      {
        id: "sample",
        type: "TYT",
        date: "2026-12-01",
        name: "Örnek",
        courses: [],
      },
    ],
    weeklyHistory: [],
    customSubjects: ["Müzik"],
  });
  const update = studentPatchToUpdate(body);
  assert.deepEqual(Object.keys(update).sort(), [
    "customSubjects",
    "mockExams",
    "weeklySelectedTopics",
  ]);
});

function setup(t, handler) {
  const original = globalThis.window;
  globalThis.window = new EventTarget();
  t.after(() => {
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
    useStudentStore.getState().setCurrentStudent(null);
  });
  t.mock.method(globalThis, "fetch", async (path, options) =>
    handler(path, JSON.parse(options.body)),
  );
  useStudentStore
    .getState()
    .setCurrentStudent({ _id: "a", name: "Örnek", schoolGrades: [] });
}

test("rapid saves run sequentially with the last confirmed revision", async (t) => {
  let active = 0;
  const versions = [];
  setup(t, async (_, body) => {
    active++;
    assert.equal(active, 1);
    versions.push(body.progressVersion);
    await new Promise((resolve) => setTimeout(resolve, 2));
    active--;
    return Response.json({
      ...body,
      progressVersion: body.progressVersion + 1,
    });
  });
  const saves = [1, 2, 3, 4, 5].map((n) =>
    saveProgress("a", { weeklySelectedTopics: [String(n)] }),
  );
  await waitForSaves("a");
  assert.ok((await Promise.all(saves)).every(Boolean));
  assert.deepEqual(versions, [0, 1, 2, 3, 4]);
  assert.deepEqual(
    useStudentStore.getState().currentStudent.weeklySelectedTopics,
    ["5"],
  );
});

test("a late result cannot modify a different student", async (t) => {
  setup(t, async (_, body) => Response.json({ ...body, progressVersion: 1 }));
  const pending = saveProgress("a", { weeklySelectedTopics: ["a-topic"] });
  const b = { _id: "b", weeklySelectedTopics: [] };
  useStudentStore.getState().setCurrentStudent(b);
  assert.equal(await pending, true);
  assert.deepEqual(useStudentStore.getState().currentStudent, b);
});

test("conflict restores the last saved fields and cancels dependent requests", async (t) => {
  let calls = 0;
  setup(t, async (_, body) =>
    ++calls === 1
      ? Response.json({ ...body, progressVersion: 1 })
      : Response.json({ error: "Çakışma" }, { status: 409 }),
  );
  const results = await Promise.all([
    saveProgress("a", { weeklySelectedTopics: ["first"] }),
    saveProgress("a", { weeklySelectedTopics: ["first", "second"] }),
    saveProgress("a", { schoolGrades: [{ score: 88 }] }),
  ]);
  assert.deepEqual(results, [true, false, false]);
  assert.equal(calls, 2);
  const current = useStudentStore.getState().currentStudent;
  assert.deepEqual(current.weeklySelectedTopics, ["first"]);
  assert.deepEqual(current.schoolGrades, []);
  assert.equal(current.progressVersion, 1);
});

test("language track includes YDT and switching fields preserves old progress", () => {
  const language = getStudentTopics("12", "dil");
  assert.ok(language.some((t) => t.exam === "YDT"));
  assert.ok(!language.some((t) => t.exam === "AYT"));
  assert.equal(getDenemeExamTypesForStudent("mezun", "dil")[1].type, "YDT");
  const saved = normalizeTopics([
    { id: "legacy-1", isCompleted: true },
    { id: "ayt-mat-1", isCompleted: true },
  ]);
  for (const id of ["legacy-1", "ayt-mat-1"])
    assert.ok(saved.find((t) => t.id === id)?.isCompleted);
});

test("edited course scores take priority and previous topic-only results remain readable", () => {
  const exam = {
    topics: [],
    wrongTopics: [{ correctCount: 8, wrongCount: 4 }],
    courses: [],
  };
  assert.equal(calculateExamTotalNet(exam), 7);
  assert.equal(
    calculateExamTotalNet({
      ...exam,
      courses: [{ correct: 20, wrong: 4, empty: 0 }],
    }),
    19,
  );
});

test("closing a week waits for its last target and applies the archived record", async (t) => {
  const history = [{ closedAt: "2026-12-14", items: [], extraTarget: 0 }];
  const calls = [];
  setup(t, async (_, body) => {
    calls.push(body);
    return Response.json({
      ...body,
      progressVersion: body.progressVersion + 1,
      weeklyHistory: history,
    });
  });
  await Promise.all([
    saveProgress("a", { weeklySolvedQuestionsByTopic: { x: 18 } }),
    saveProgress(
      "a",
      { weeklySelectedTopics: [], weeklySolvedQuestionsByTopic: {} },
      true,
    ),
  ]);
  assert.equal(calls[1].archiveWeek, true);
  assert.equal(calls[1].progressVersion, 1);
  assert.deepEqual(
    useStudentStore.getState().currentStudent.weeklyHistory,
    history,
  );
});

const { prepareChange, StudentChangeError } =
  await import("../lib/student-changes.ts");
const { weeklyFlags } = await import("../utils/academic.ts");
const { studentWorkbook } = await import("../utils/student-excel.ts");
const { unzipSync, strFromU8 } = await import("fflate");

function sample() {
  return {
    name: "Çağrı & Ece",
    grade: "12",
    field: "sayisal",
    reportToken: crypto.randomUUID(),
    notes: "=1+1",
    meetings: [
      {
        date: "2026-11-30",
        kind: "Veli",
        id: crypto.randomUUID(),
        note: "<özel>",
      },
    ],
    weeklySelectedTopics: ["tyt-tur-1"],
    weeklySolvedQuestionsByTopic: { "tyt-tur-1": 20 },
    weeklyActualByTopic: { "tyt-tur-1": 15 },
    weeklySolvedQuestionsByCourse: {},
    topics: [{ id: "tyt-tur-1", isCompleted: true }],
    solvedQuestionsByTopic: { "tyt-tur-1": 100 },
    solvedQuestionsByCourse: {},
    schoolGrades: [
      { id: "m1", term: 1, examIndex: 1, subject: "Müzik", score: 85.5 },
    ],
    mockExams: [20, 16].map((correct, i) => ({
      id: String(i),
      date: "2026-12-0" + (i + 1),
      name: "Deneme " + i,
      type: "TYT",
      courses: [{ courseKey: "TYT-Türkçe", correct, wrong: 4, empty: 0 }],
    })),
  };
}
function change(s, update) {
  const body = patchStudentSchema.parse(update);
  return { ...s, ...prepareChange(s, body, studentPatchToUpdate(body)) };
}

test("retired year actions cannot reset student records, grade edits preserve work", () => {
  const s = { ...sample(), courseKeys: ["TYT::Türkçe"], weeklyHistory: [{closedAt:"2026-11-01",items:[],extraTarget:0}] };
  for (const action of [
    { schoolYear: 2027 },
    { newYear: { from: 2026, grade: "mezun", field: "dil" } },
  ]) {
    assert.equal(patchStudentSchema.safeParse({ ...action, topics: [] }).success, false);
  }
  const edited = change(s, { grade: "mezun", field: "dil" });
  assert.deepEqual(edited, { ...s, grade: "mezun", field: "dil", courseKeys: [] });
});

test("archive blocks editing, restore preserves history and invalidates old reports", () => {
  const s = sample();
  const link = change(s, { renewReportLink: true, reportDays: 7 });
  assert.notEqual(link.reportToken, s.reportToken);
  assert.ok(Math.abs(+link.reportExpiresAt - Date.now() - 7 * 86400000) < 2000);
  assert.throws(() => change(s, { renewReportLink: true, reportDays: 2 }));
  const archived = change(link, { archive: true });
  assert.ok(archived.archivedAt);
  assert.throws(() => change(archived, { notes: "test" }), StudentChangeError);
  const active = change(archived, { archive: false });
  assert.equal(active.reportToken, "");
  assert.deepEqual(active.mockExams, s.mockExams);
});

test("updates omit legacy history and reject obsolete actions and future meetings", () => {
  const s = sample();
  assert.throws(
    () => change(s, { meetings: [{ ...s.meetings[0], date: "2999-01-01" }] }),
    StudentChangeError,
  );
  const cleared = change(s, { meetings: [] });
  assert.deepEqual(cleared.meetings, []);
  assert.equal("changes" in cleared, false);
  assert.equal(patchStudentSchema.safeParse({ undo: crypto.randomUUID(), notes: "old" }).success, false);
  const legacy = { changes: [{label: "old"}], undoStack: [{ data: "private" }], undoId: crypto.randomUUID() };
  const fields = prepareChange({ ...s, ...legacy }, { notes: "new" }, { notes: "new" });
  assert.equal("undoStack" in fields, false);
  assert.equal("undoId" in fields, false);
  assert.deepEqual(fields, { notes: "new" });
});

test("weekly deficit uses actual counts, including near-complete and zero targets", () => {
  const s = sample();
  for (const [actual, target, behind] of [[0,0,false], [0,20,true], [999,1000,true], [20,20,false], [21,20,false]]) {
    s.weeklySolvedQuestionsByTopic["tyt-tur-1"] = target;
    s.weeklyActualByTopic["tyt-tur-1"] = actual;
    assert.equal(weeklyFlags(s).behind, behind);
  }
});

test("summary respects meeting interval, weekly plan and course selection", () => {
  const s = sample();
  assert.deepEqual(weeklyFlags(s, "2026-12-14"), {
    all: true,
    behind: true,
    missing: false,
    overdue: true,
  });
  s.weeklySelectedTopics = [];
  assert.deepEqual(weeklyFlags(s, "2026-12-13"), {
    all: true,
    behind: false,
    missing: true,
    overdue: false,
  });
  const selected = change(s, {
    courseKeys: ["TYT::Türkçe"],
    deadline: "2027-02-10",
  });
  const list = getStudentTopics(s.grade, s.field, selected.courseKeys);
  assert.ok(list.length && list.every((t) => t.course === "Türkçe"));
  assert.deepEqual(change(selected, { field: "dil" }).courseKeys, []);
});

test("Excel contains private teacher information and past years as text without sharing credentials", () => {
  const legacy = { ...sample(), schoolYear: 2026, mockExams: [{ ...sample().mockExams[0], name: "Archived exam" }] };
  const s = change({ ...sample(), schoolYear: 2027, pastYears: [legacy] }, {
    renewReportLink: true,
    reportDays: 30,
  });
  const files = unzipSync(studentWorkbook({ ...s, changes: [{ label: "old" }] }));
  const sheets = Object.keys(files).filter((key) =>
    key.startsWith("xl/worksheets/"),
  );
  assert.equal(sheets.length, 10);
  assert.doesNotMatch(strFromU8(files["xl/workbook.xml"]), /İşlemler/);
  const xml = sheets.map((key) => strFromU8(files[key])).join("");
  for (const text of [
    "&lt;özel&gt;",
    "Çağrı &amp; Ece",
    "=1+1",
    "85.5",
    "Archived exam",
    "2026–2027",
    "2027–2028",
    "Deneme 1",
  ])
    assert.ok(xml.includes(text), text);
  assert.ok(!xml.includes("<f>") && !xml.includes(s.reportToken));
});

test("Excel omits years for students without archived years", () => {
  const files = unzipSync(studentWorkbook(sample()));
  assert.match(strFromU8(files["xl/workbook.xml"]), /Özet/);
  const xml = Object.entries(files).filter(([key]) => key.startsWith("xl/worksheets/"))
    .map(([, value]) => strFromU8(value)).join("");
  assert.doesNotMatch(xml, />Yıl<|>Güncel</);
  assert.match(xml, /Deneme 1/);
  assert.match(xml, /85.5/);
});

test("week closure cannot overwrite marks", () => {
  assert.throws(
    () => change(sample(), { archiveWeek: true, schoolGrades: [] }),
    StudentChangeError,
  );
});

const {
  analyzeByCourse,
  getWeakestCourses,
  discoverExamGroups,
  rankStudentsForExamGroup,
} = await import("../utils/deneme.ts");
const { findCurriculumMatch } = await import("../utils/topicMatcher.ts");
const { insights } = await import("../utils/exam-insights.ts");
const { readScan, scanSchema } = await import("../lib/scan.ts");
const { examError, duplicateExam } = await import("../utils/exam-checks.ts");

function lesson(courseKey, correct, wrong = 0, empty = 0) {
  return { courseKey, correct, wrong, empty };
}
function exam(courses) {
  return {
    id: "xyz",
    type: "TYT",
    name: "Türkçe 1",
    date: "2026-01-01",
    courses,
  };
}
test("relative success beats absolute net and zero-answer placeholders are ignored", () => {
  const rows = analyzeByCourse([
    exam([
      lesson("TYT-Tarih", 5),
      lesson("TYT-Turkce", 20, 0, 20),
      lesson("TYT-Fizik", 0),
    ]),
  ]);
  assert.equal(rows.length, 2);
  assert.equal(getWeakestCourses(rows)[0].courseKey, "TYT-Turkce");
});
test("matching respects exam, course, curriculum and ambiguous titles", () => {
  const match = (t, c, type, keys) =>
    findCurriculumMatch(t, c, "12", "sayisal", type, keys);
  assert.equal(match("Basınç", "Fizik", "TYT")?.id, "tyt-fiz-6");
  assert.equal(match("Basınç", "Fizik", "TYT", ["TYT::Türkçe"]), null);
  assert.equal(match("Basınç", "Fizik", "AYT"), null);
  assert.equal(match("Denklemler", "Kimya", "TYT"), null);
  assert.notEqual(
    match("Çemberde Açı", "Geometri", "TYT")?.title,
    "Doğruda Açı",
  );
});
test("summary rows count once and conflicts do not save", () => {
  const e = exam([
    lesson("TYT-Fen", 20),
    lesson("TYT-Fizik", 7),
    lesson("TYT-Kimya", 7),
    lesson("TYT-Biyoloji", 6),
  ]);
  assert.equal(calculateExamTotalNet(e), 20);
  assert.equal(
    change(sample(), { mockExams: [e] }).mockExams[0].courses.length,
    3,
  );
  e.courses[1].correct = 1;
  assert.throws(() => change(sample(), { mockExams: [e] }), StudentChangeError);
});
test("invalid OCR counts, dates and duplicate uploads cannot overwrite previous data", () => {
  const bad = exam([lesson("TYT-Turkce", 39, 10)]);
  assert.ok(examError(bad));
  const e = exam([lesson("TYT-Turkce", 30, 4, 6)]);
  assert.ok(examError({ ...e, date: "2026-02-30" }));
  assert.ok(
    examError({
      ...e,
      topics: [
        { topicName: "A", questionCount: 10, wrongCount: 6, correctCount: 7 },
      ],
    }),
  );
  assert.ok(duplicateExam({ ...e, id: "2", name: "Yeni ad" }, [e]));
  assert.throws(
    () => change(sample(), { mockExams: [e, { ...e, id: "2" }] }),
    StudentChangeError,
  );
  const student = { ...sample(), mockExams: [bad] };
  const extra = { ...e, id: "other", date: "2026-01-02" };
  assert.deepEqual(
    change(student, { mockExams: [bad, extra] }).mockExams[0],
    bad,
  );
});
test("separate rankings for different exams held on the same day", () => {
  const e = exam([lesson("TYT-Turkce", 30)]);
  const students = [
    { _id: "1", mockExams: [e] },
    { _id: "2", mockExams: [{ ...e, name: "Türkçe 2" }] },
  ];
  const groups = discoverExamGroups(students);
  assert.equal(groups.length, 2);
  assert.equal(rankStudentsForExamGroup(students, groups[0].key).length, 1);
});
test("recommendations count repeated rows once per exam, split blanks and compare dates around homework", () => {
  const s = sample();
  const topic = {
    topicName: "Test",
    matchedTopicId: "tyt-tur-1",
    correctCount: 1,
    wrongCount: 1,
  };
  s.mockExams[0].topics = [topic, topic];
  s.mockExams[1].topics = [
    { ...topic, correctCount: 3, wrongCount: 0, emptyCount: 1 },
  ];
  s.mockExams[1].date = "2026-12-03";
  s.weeklyHistory = [
    {
      closedAt: "2026-12-02T10:00:00Z",
      items: [{ id: topic.matchedTopicId, target: 20, actual: 15 }],
    },
  ];
  const r = insights(s, "TYT").rows[0];
  assert.deepEqual(
    [r.seen, r.misses, r.wrong, r.blank, r.before, r.after],
    [2, 2, 2, 1, 50, 75],
  );
  assert.equal(insights(s, "AYT").rows.length, 0);
  const saved = change(s, { reportComment: "Açık yorum" });
  assert.equal(change(saved, { grade: "mezun" }).reportComment, "Açık yorum");
});
test("Gemini rejects invalid files before sending and stops on quota or invalid key", async (t) => {
  const controller = new AbortController();
  const pdf = new File(["%PDF-1.4"], "sample.pdf", { type: "application/pdf" });
  const invalid = new File(["not a PDF"], "invalid.pdf", {
    type: "application/pdf",
  });
  const key = "SYNTHETIC_TEST_ONLY";
  let status = 429;
  const fetch = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.ok(url.includes("gemini-3.1-flash-lite"));
    assert.ok(!url.includes(key));
    assert.equal(options.headers["x-goog-api-key"], key);
    return new Response(null, { status });
  });
  assert.equal((await readScan(invalid, key, controller.signal)).status, 400);
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal((await readScan(pdf, key, controller.signal)).status, 429);
  assert.equal(fetch.mock.callCount(), 1);
  status = 401;
  assert.equal((await readScan(pdf, key, controller.signal)).status, 502);
  assert.equal(fetch.mock.callCount(), 2);
});
test("empty, incomplete and malformed Gemini results never create a successful scan", async (t) => {
  assert.equal(scanSchema.safeParse({}).success, false);
  const pdf = new File(["%PDF-1.4"], "example.pdf", {
    type: "application/pdf",
  });
  let finishReason = "MAX_TOKENS";
  const content = {
    courses: [{ courseName: "Türkçe", correct: 20, wrong: 5, empty: 15 }],
  };
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      candidates: [
        {
          finishReason,
          content: { parts: [{ text: JSON.stringify(content) }] },
        },
      ],
    }),
  );
  assert.equal(
    (await readScan(pdf, "fake", new AbortController().signal)).status,
    422,
  );
  finishReason = "STOP";
  assert.equal(
    (await readScan(pdf, "fake", new AbortController().signal)).data.courses[0]
      .correct,
    20,
  );
});

test("lowering a removed topic's total cannot double count work when reselected", () => {
  const id = "tyt-tur-1";
  const removed = change({
    ...sample(),
    weeklyActualByTopic: { [id]: 25, other: 3 },
    solvedQuestionsByTopic: { [id]: 25, other: 10 },
  }, { weeklySelectedTopics: [] });
  const edited = change(removed, topicTotalUpdate(removed, id, 20));
  assert.deepEqual(edited.weeklyActualByTopic, { [id]: 20, other: 3 });
  const back = change(edited, { weeklySelectedTopics: [id] });
  assert.equal(describeWeek(back).items[0].actual, 20);
  const corrected = change(back, weeklyAnswerUpdate(back, id, 26));
  assert.deepEqual(corrected.solvedQuestionsByTopic, { [id]: 26, other: 10 });
  assert.equal(change(corrected, { archiveWeek: true }).solvedQuestionsByTopic[id], 26);
});

test("total edits preserve valid weekly work, including a correction to zero", () => {
  const id = "tyt-tur-1";
  const removed = change(sample(), { weeklySelectedTopics: [] });
  const edited = change(removed, topicTotalUpdate(removed, id, 90));
  assert.equal(edited.weeklyActualByTopic[id], 15);
  const back = change(edited, { weeklySelectedTopics: [id] });
  assert.equal(change(back, weeklyAnswerUpdate(back, id, 16)).solvedQuestionsByTopic[id], 91);
  const cleared = change(edited, topicTotalUpdate(edited, id, 0));
  assert.equal(cleared.weeklyActualByTopic[id], 0);
  assert.equal(cleared.solvedQuestionsByTopic[id], 0);
});

test("weekly entry updates the total once across corrections and week close", () => {
  const id = "tyt-tur-1";
  const student = {
    ...sample(),
    weeklyActualByTopic: { [id]: 25 },
    solvedQuestionsByTopic: { [id]: 25 },
  };
  const update = (s, n) => change(s, weeklyAnswerUpdate(s, id, n));
  const corrected = update(student, 26);
  assert.equal(corrected.solvedQuestionsByTopic[id], 26);
  assert.equal(corrected.weeklyActualByTopic[id], 26);
  const closed = change(corrected, { archiveWeek: true });
  assert.equal(closed.weeklyHistory.at(-1).items[0].actual, 26);
  assert.equal(closed.solvedQuestionsByTopic[id], 26);
  const next = update(change(closed, { weeklySelectedTopics: [id] }), 10);
  assert.equal(next.solvedQuestionsByTopic[id], 36);
  assert.equal(update(next, 7).solvedQuestionsByTopic[id], 33);
  assert.equal(update(next, 0).solvedQuestionsByTopic[id], 26);
});

test("reset clears the active plan but keeps homework in exam insights and Excel", () => {
  const s = sample();
  s.mockExams[0].topics = [
    { topicName: "Test", matchedTopicId: "tyt-tur-1", wrongCount: 1 },
  ];
  const reset = change(s, {
    archiveWeek: true,
    weeklySelectedTopics: [],
    weeklySolvedQuestionsByTopic: {},
    weeklySolvedQuestionsByCourse: {},
    weeklyActualByTopic: {},
  });
  assert.deepEqual(describeWeek(reset).items, []);
  assert.deepEqual(reset.weeklyActualByTopic, {});
  assert.deepEqual(reset.weeklySolvedQuestionsByTopic, {});
  assert.deepEqual(reset.solvedQuestionsByTopic, s.solvedQuestionsByTopic);
  const [record] = reset.weeklyHistory;
  assert.deepEqual(weekTotals(record), { target: 20, actual: 15, percent: 75 });
  assert.deepEqual(insights(reset, "TYT").rows[0].week, record.items[0]);
  const files = unzipSync(studentWorkbook(reset));
  const weeks = strFromU8(files["xl/worksheets/sheet5.xml"]);
  assert.ok(weeks.includes(record.closedAt));
  assert.match(weeks, /<v>20<\/v>.*<v>15<\/v>.*<v>75<\/v>/);
  assert.throws(() => change(reset, { archiveWeek: true }), StudentChangeError);
});

test("custom homework counts once in insights, reports and Excel with original labels", async () => {
  const { developmentReportHtml } = await import("../lib/emails.ts");
  const { topicIdFromKey } = await import("../utils/weekly.ts");
  const title = "2. derece";
  const id = "custom::Matematik::" + title;
  const literal = id + " %2E %25";
  assert.equal(topicIdFromKey(weeklyKey(literal)), literal);
  const s = {
    ...sample(),
    weeklySelectedTopics: [id],
    weeklySolvedQuestionsByTopic: { [weeklyKey(id)]: 20 },
    weeklyActualByTopic: {},
    solvedQuestionsByTopic: {},
    mockExams: [{
      ...sample().mockExams[0],
      topics: [{ topicName: title, courseName: "Matematik", wrongCount: 1 }],
    }],
  };
  const saved = change(s, weeklyAnswerUpdate(s, id, 25));
  assert.deepEqual(weekTotals(describeWeek(saved)), { target: 20, actual: 25, percent: 125 });
  assert.equal(insights(saved, "TYT").rows[0].untracked, false);
  assert.equal(getTotalSolvedQuestions({}, saved.solvedQuestionsByTopic), 25);
  const mixed = new Map([[weeklyKey(id), 25], ["tyt-tur-1", 12], ["ayt-tar-1", 45]]);
  assert.equal(getTotalSolvedQuestions({}, mixed, "12", "sayisal"), 37);
  const html = developmentReportHtml({ ...saved, studentName: "Test", teacherEmail: "test@example.invalid" });
  assert.match(html, /Ek konular/);
  assert.match(html, /Toplam: <strong>25<\/strong>/);
  assert.doesNotMatch(html, /Henüz soru kaydı/);
  const closed = change(saved, { archiveWeek: true });
  assert.equal(getTotalSolvedQuestions({}, closed.solvedQuestionsByTopic), 25);
  const files = unzipSync(studentWorkbook(closed));
  const topics = strFromU8(files["xl/worksheets/sheet3.xml"]);
  assert.match(topics, /2\. derece.*<v>25<\/v>/);
  assert.doesNotMatch(topics, /2%2E derece/);
  assert.match(strFromU8(files["xl/worksheets/sheet2.xml"]), /<v>25<\/v>/);
});

test("meeting labels use the latest recorded day in Istanbul", async () => {
  const { lastMeeting, todayTR } = await import("../utils/academic.ts");
  const today = todayTR(new Date("2026-12-13T21:01:00Z"));
  const s = { meetings: [] };
  assert.equal(lastMeeting(s, today), null);
  s.meetings.push({ date: "2026-12-09" }, { date: "2026-12-01" });
  assert.equal(lastMeeting(s, today).label, "5 gün önce");
  s.meetings.push({ date: "2026-12-13" });
  assert.equal(lastMeeting(s, today).label, "Dün");
  s.meetings.push({ date: today });
  assert.equal(lastMeeting(s, today).label, "Bugün");
});

test("net differences follow same-type dates, skip placeholders and retain same-day order", async () => {
  const { examNetChanges } = await import("../utils/deneme.ts");
  const exam = (id, date, correct, wrong = 0, type = "TYT") => ({
    id, date, type, courses: [{ courseKey: "test", correct, wrong, empty: 0 }],
  });
  const exams = [
    exam("second", "2026-12-03", 16, 1),
    exam("first", "2026-12-01", 20),
    exam("other", "2026-12-02", 9, 0, "AYT"),
    exam("placeholder", "2026-12-02", 0),
    exam("third", "2026-12-03", 16, 1),
    exam("fourth", "2026-12-04", 18),
  ];
  assert.deepEqual([...examNetChanges(exams)], [["second", -4.25], ["third", 0], ["fourth", 2.25]]);
  assert.equal(exams[0].id, "second");
});

test("weekly note is optional, editable and cleared without affecting private notes or homework", () => {
  const original = sample();
  const saved = change(original, { weeklyNote: "  Süre tut.\nTekrar yap.  " });
  assert.equal(saved.weeklyNote, "Süre tut.\nTekrar yap.");
  assert.equal(change(saved, { weeklyNote: " " }).weeklyNote, "");
  assert.equal(change(saved, { weeklyNote: "a".repeat(500) }).weeklyNote.length, 500);
  assert.throws(() => change(saved, { weeklyNote: "a".repeat(501) }));
  const closed = change(saved, { archiveWeek: true });
  assert.equal(closed.weeklyNote, "");
  assert.equal(closed.notes, original.notes);
  assert.deepEqual(closed.meetings, original.meetings);
  assert.deepEqual(closed.weeklyHistory[0].items, describeWeek(original).items);
  assert.doesNotMatch(JSON.stringify(closed.weeklyHistory), /Süre tut/);
  const noteOnly = change(closed, { weeklyNote: "Okuma yap." });
  const reset = change(noteOnly, { archiveWeek: true });
  assert.equal(reset.weeklyNote, "");
  assert.deepEqual(reset.weeklyHistory, closed.weeklyHistory);
});

test("print view omits absent notes and prints only the student-facing weekly note as text", async () => {
  const { load } = await import("./route-loader.mjs");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { createElement } = await import("react");
  const { default: Print } = load("components/WeeklyPlanPrintView", {
    "react/jsx-runtime": await import("react/jsx-runtime"),
    "@/utils/weekly": await import("../utils/weekly.ts"),
  }, ".tsx");
  const render = (weeklyNote) => renderToStaticMarkup(createElement(Print, {
    ...sample(), studentName: "Ada", notes: "Gizli not", weeklyNote, printVisible: true,
  }));
  assert.doesNotMatch(render(), /Öğretmen Notu/);
  assert.doesNotMatch(render("  "), /Öğretmen Notu/);
  const html = render("Süre tut.\n<örnek>");
  assert.match(html, /Öğretmen Notu/);
  assert.match(html, /Süre tut.\n&lt;örnek&gt;/);
  assert.doesNotMatch(html, /Gizli not|özel/);
});

test("server dates new exams and keeps the original insertion time on edits", () => {
  const added = exam([lesson("TYT-Turkce", 30, 4, 6)]);
  const forged = "2000-01-01T00:00:00.000Z";
  const s = change(sample(), { mockExams: [{ ...added, addedAt: forged }] });
  const timestamp = s.mockExams[0].addedAt;
  assert.ok(Number.isFinite(Date.parse(timestamp)));
  assert.notEqual(timestamp, forged);
  const edited = change(s, { mockExams: [{ ...added, name: "Yeni ad", addedAt: forged }] });
  assert.equal(edited.mockExams[0].addedAt, timestamp);
  const legacy = change({ ...sample(), mockExams: [added] }, { mockExams: [added] });
  assert.equal(legacy.mockExams[0].addedAt, undefined);
});

test("TYT quick entry stores both totals, warns on missing answers and counts each subject once", async () => {
  const { createEmptyCourseResults, mergeCourseResults } = await import("../utils/deneme.ts");
  const { incompleteTyt, tytSummary } = await import("../utils/exam-checks.ts");
  const scores = [
    lesson("TYT-Turkce", 30, 8, 2),
    lesson("TYT-Matematik", 25, 10, 5),
    lesson("TYT-Sosyal", 15, 4, 1),
    lesson("TYT-Fen", 12, 6, 2),
  ];
  const blank = createEmptyCourseResults("TYT");
  assert.equal(blank.length, 11);
  for (const score of scores) assert.ok(blank.some(c => c.courseKey === score.courseKey));
  const rows = mergeCourseResults("TYT", scores);
  assert.equal(rows.length, 11);
  assert.equal(incompleteTyt("TYT", rows), "");
  assert.equal(incompleteTyt("AYT", scores.slice(1)), "");
  assert.equal(calculateExamTotalNet(exam(rows)), 75);
  const saved = change(sample(), { mockExams: [exam(scores)] }).mockExams[0];
  assert.equal(calculateExamTotalNet(saved), 75);
  assert.match(incompleteTyt("TYT", [lesson("TYT-Turkce", 30, 7, 3), scores[1],
    scores[2], lesson("TYT-Fen", 12, 6, 0)]), /118\/120/);
  const parts = [lesson("TYT-Fizik", 4, 2, 1), lesson("TYT-Kimya", 4, 2, 1), lesson("TYT-Biyoloji", 4, 2, 0)];
  const total = tytSummary(parts, "TYT-Fen");
  assert.deepEqual([total.correct, total.wrong, total.empty], [12, 6, 2]);
  assert.equal(calculateExamTotalNet(exam([...scores, ...parts])), 75);
  assert.equal(incompleteTyt("TYT", [...scores, ...parts]), "");
});
