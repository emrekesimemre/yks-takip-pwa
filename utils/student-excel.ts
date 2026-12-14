import { strToU8, zipSync } from "fflate";
import type { Student, WeeklyRecord } from "@/store/useStudentStore";
import { todayTR } from "./academic";
import {
  getStudentTopics,
  getTopicMeta,
  getOverallProgress,
  getTotalSolvedQuestions,
} from "./curriculum";
import {
  calculateExamTotals,
  calculateCourseNet,
  getEffectiveExamCourses,
} from "./deneme";
import { describeWeek, topicIdFromKey, weeklyKey, weekTotals } from "./weekly";

type Cell = string | number | undefined;
type Rows = Cell[][];

function escapeXml(value: string) {
  return value
    .replace(/[^\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}\t\r\n]/gu, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

// Inline text cells keep teacher input literal, even when it starts with "=".
function workbook(sheets: Record<string, Rows>) {
  const files: Record<string, Uint8Array> = {};
  const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const rel =
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const pkg = "http://schemas.openxmlformats.org/package/2006";
  const content = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  let names = "",
    links = "",
    types = "";
  Object.entries(sheets).forEach(([name, rows], i) => {
    const path = `worksheets/sheet${i + 1}.xml`;
    names += `<sheet name="${escapeXml(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`;
    links += `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="${path}"/>`;
    types += `<Override PartName="/xl/${path}" ContentType="${content}.worksheet+xml"/>`;
    const columns = rows[0]
      .map((_, j) => {
        const width = rows.reduce(
          (w, row) =>
            Math.min(55, Math.max(w, String(row[j] ?? "").length + 4)),
          14,
        );
        return `<col min="${j + 1}" max="${j + 1}" width="${width}" customWidth="1"/>`;
      })
      .join("");
    const data = rows
      .map(
        (row) =>
          "<row>" +
          row
            .map((value) =>
              typeof value === "number" && Number.isFinite(value)
                ? `<c><v>${value}</v></c>`
                : `<c t="inlineStr"><is><t xml:space="preserve">${escapeXml(String(value ?? ""))}</t></is></c>`,
            )
            .join("") +
          "</row>",
      )
      .join("");
    const end = String.fromCharCode(64 + rows[0].length);
    files["xl/" + path] = strToU8(
      `<worksheet xmlns="${main}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${columns}</cols><sheetData>${data}</sheetData><autoFilter ref="A1:${end}${rows.length}"/></worksheet>`,
    );
  });
  files["[Content_Types].xml"] = strToU8(
    `<Types xmlns="${pkg}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="${content}.sheet.main+xml"/>${types}</Types>`,
  );
  files["_rels/.rels"] = strToU8(
    `<Relationships xmlns="${pkg}/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  );
  files["xl/workbook.xml"] = strToU8(
    `<workbook xmlns="${main}" xmlns:r="${rel}"><sheets>${names}</sheets></workbook>`,
  );
  files["xl/_rels/workbook.xml.rels"] = strToU8(
    `<Relationships xmlns="${pkg}/relationships">${links}</Relationships>`,
  );
  return zipSync(files);
}

export function studentWorkbook(s: Student) {
  const years: Rows = [
    [
      "Yıl",
      "Sınıf",
      "Alan",
      "Hedef tarih",
      "İlerleme (%)",
      "Toplam soru",
      "Ek okul dersleri",
    ],
  ];
  const topics: Rows = [
    ["Yıl", "Bölüm", "Ders", "Konu", "Aktif", "Tamamlandı", "Soru"],
  ];
  const general: Rows = [["Yıl", "Ders", "Genel soru"]];
  const weeks: Rows = [
    ["Yıl", "Kapanış", "Bölüm", "Ders", "Konu", "Hedef", "Çözülen"],
  ];
  const totals: Rows = [
    ["Yıl", "Kapanış", "Ek hedef", "Toplam hedef", "Çözülen", "Oran (%)"],
  ];
  const grades: Rows = [["Yıl", "Dönem", "Ders", "Yazılı", "Not"]];
  const exams: Rows = [
    ["Yıl", "Tarih", "Tür", "Deneme", "Ders", "Doğru", "Yanlış", "Boş", "Net"],
  ];
  const details: Rows = [
    [
      "Yıl",
      "Tarih",
      "Tür",
      "Deneme",
      "Ders",
      "Konu",
      "Eşleşme",
      "Soru",
      "Doğru",
      "Yanlış",
      "Boş",
      "Kaynak",
    ],
  ];
  for (const y of [s, ...(s.pastYears ?? [])]) {
    const year = y.schoolYear ? `${y.schoolYear}–${y.schoolYear + 1}` : "Güncel";
    const args = [y.grade, y.field, y.courseKeys] as const;
    years.push([
      year,
      y.grade,
      y.field,
      y.deadline,
      getOverallProgress(y.topics, ...args),
      getTotalSolvedQuestions(
        y.solvedQuestionsByCourse,
        y.solvedQuestionsByTopic,
        ...args,
      ),
      y.customSubjects?.join(", "),
    ]);
    const active = new Map(getStudentTopics(...args).map((t) => [t.id, t]));
    const done = new Set(
      y.topics.filter((t) => t.isCompleted).map((t) => t.id),
    );
    for (const id of new Set([
      ...active.keys(),
      ...done,
      ...Object.keys(y.solvedQuestionsByTopic ?? {}).map(topicIdFromKey),
    ])) {
      const t = active.get(id) ?? getTopicMeta(id);
      topics.push([
        year,
        t?.exam,
        t?.course,
        t?.title ?? id,
        active.has(id) ? "Evet" : "Hayır",
        done.has(id) ? "Evet" : "Hayır",
        y.solvedQuestionsByTopic?.[weeklyKey(id)] ?? 0,
      ]);
    }
    for (const [course, n] of Object.entries(y.solvedQuestionsByCourse ?? {}))
      general.push([year, course, n]);
    const addWeek = (w: Omit<WeeklyRecord, "closedAt">, date: string) => {
      const sum = weekTotals(w);
      totals.push([
        year,
        date,
        w.extraTarget,
        sum.target,
        sum.actual,
        sum.percent ?? "",
      ]);
      w.items.forEach((t) =>
        weeks.push([year, date, t.exam, t.course, t.title, t.target, t.actual]),
      );
    };
    if (y === s) addWeek(describeWeek(s), "Açık");
    y.weeklyHistory?.forEach((w) => addWeek(w, w.closedAt));
    y.schoolGrades.forEach((g) =>
      grades.push([year, g.term, g.subject, g.examIndex, g.score]),
    );
    for (const e of y.mockExams) {
      const prefix = [year, e.date, e.type, e.name];
      const total = calculateExamTotals(e);
      exams.push([
        ...prefix,
        "Toplam",
        total.correct,
        total.wrong,
        total.empty,
        total.net,
      ]);
      for (const c of getEffectiveExamCourses(e))
        exams.push([
          ...prefix,
          c.courseName || c.courseKey,
          c.correct,
          c.wrong,
          c.empty,
          calculateCourseNet(c),
        ]);
      for (const [source, list] of [
        ["Analiz", e.topics],
        ["Yanlışlar", e.wrongTopics],
      ] as const) {
        for (const t of list ?? [])
          details.push([
            ...prefix,
            t.courseName || t.courseKey,
            t.topicName,
            t.matchedTopicTitle,
            t.questionCount,
            t.correctCount,
            t.wrongCount,
            t.emptyCount,
            source,
          ]);
      }
    }
  }
  // Keep year labels only where legacy records need to be distinguished.
  if (!s.pastYears?.length) {
    for (const rows of [years, topics, general, totals, weeks, grades, exams, details]) {
      for (const row of rows) row.shift();
    }
  }
  return workbook({
    Öğrenci: [
      [
        "Ad",
        "Hedef",
        "Veli e-posta",
        "Veli telefon",
        "Özel not",
        "Veli değerlendirmesi",
      ],
      [
        s.name,
        s.target,
        s.parentEmail,
        s.parentPhone,
        s.notes,
        s.reportComment,
      ],
    ],
    Özet: years,
    Konular: topics,
    "Ders soruları": general,
    Haftalar: totals,
    Ödevler: weeks,
    Yazılılar: grades,
    Denemeler: exams,
    "Deneme konuları": details,
    Görüşmeler: [
      ["Tarih", "Kişi", "Özel not"],
      ...(s.meetings ?? []).map((m) => [m.date, m.kind, m.note]),
    ],
  });
}

export function downloadStudent(student: Student) {
  const url = URL.createObjectURL(
    new Blob([new Uint8Array(studentWorkbook(student))], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download =
    student.name.replace(/[^\p{L}\p{N}-]/gu, "_") + "-" + todayTR() + ".xlsx";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
