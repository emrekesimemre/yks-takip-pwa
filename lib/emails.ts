import type { StudentProfile } from "@/data/examTemplates";
import { coachSignature } from "@/utils/staff-label";
import { todayTR } from "@/utils/academic";
import { lgsReportProgress, lgsReportSeries, reportGradeGroups, schoolPlanAssignments } from "@/utils/lgs-report";
import { getDenemeExamTypesForStudent } from "@/data/denemeCourses";
import { getCurriculumForStudent } from "@/data/subjects";
import { getPublicSiteUrl } from "@/lib/nextauth-url";
import type { StaffRole } from "@/lib/staff";
import type {
  CourseSolvedQuestions,
  MockExam,
  SchoolExamEntry,
  TopicProgress,
} from "@/store/useStudentStore";
import {
  getCourseSolvedCount,
  getExtraSolvedQuestions,
  getExamProgress,
  getOverallProgress,
  getTotalSolvedQuestions,
} from "@/utils/curriculum";
import {
  analyzeByCourse,
  calculateExamTotalNet,
  formatNet as formatLgsNet,
  getWeakestCourses,
} from "@/utils/deneme";

const ROLE_LABELS: Record<StaffRole, string> = {
  teacher: "Öğretmen",
  admin: "Yönetici",
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function sanitizeSubject(value: string) {
  return value
    .replace(/[\r\n\0]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

function formatRoles(roles: StaffRole[]) {
  return roles.map((role) => ROLE_LABELS[role]).join(", ");
}

function emailShell(body: string, utf8 = false) {
  return `<!DOCTYPE html>
<html lang="tr">${utf8 ? '<head><meta charset="utf-8"></head>' : ""}
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,sans-serif;color:#0f172a;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;">
      <tr>
        <td style="padding:24px;">${body}</td>
      </tr>
    </table>
  </body>
</html>`;
}

export function staffUpdateHtml(input: {
  roles: StaffRole[];
  actorEmail: string;
  staffName?: string;
}) {
  const siteUrl = getPublicSiteUrl();
  const roles = escapeHtml(formatRoles(input.roles));
  const actor = escapeHtml(input.actorEmail);
  const staffName = input.staffName?.trim();
  const greeting = staffName
    ? `<p style="margin:0 0 12px;line-height:1.5;">Merhaba ${escapeHtml(staffName)},</p>`
    : "";
  const heading = staffUpdateSubject;
  const intro = `Yetkiniz ${roles} olarak güncellendi.`;

  return emailShell(`
    <p style="margin:0 0 8px;font-size:12px;font-weight:bold;letter-spacing:0.08em;text-transform:uppercase;color:#4f46e5;">MentorApp</p>
    <h1 style="margin:0 0 16px;font-size:22px;">${heading}</h1>
    ${greeting}
    <p style="margin:0 0 12px;line-height:1.5;">${intro}</p>
    <p style="margin:0 0 12px;line-height:1.5;">Giriş, bu mailin geldiği Gmail adresiyle Google üzerinden yapılır.</p>
    <p style="margin:0 0 20px;">
      <a href="${siteUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:10px;font-weight:bold;">Panele git</a>
    </p>
    <p style="margin:0 0 20px;font-size:13px;color:#64748b;">
      Buton açılmazsa bu adresi kullanın:<br />
      <a href="${siteUrl}" style="color:#4f46e5;">${siteUrl}</a>
    </p>
    <p style="margin:0;font-size:13px;color:#64748b;">Bu güncellemeyi ${actor} gönderdi.</p>
  `);
}

function avgNet(exams: MockExam[]) {
  if (exams.length === 0) return null;
  const sum = exams.reduce(
    (total, exam) => total + calculateExamTotalNet(exam),
    0,
  );
  return Math.round((sum / exams.length) * 10) / 10;
}

function lastNet(exams: MockExam[]) {
  if (exams.length === 0) return null;
  const sorted = [...exams].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
  return Math.round(calculateExamTotalNet(sorted[0]) * 10) / 10;
}

function formatNet(value: number | null) {
  return value == null ? "—" : String(value);
}

type ReportInput = StudentProfile & {
  teacherName?: string;
  teacherTitle?: string;
  weeklySelectedTopics?: string[];
  studentName: string;
  grade?: string;
  field?: string;
  target?: string;
  courseKeys?: string[];
  reportComment?: string;
  topics: TopicProgress[];
  solvedQuestionsByCourse: CourseSolvedQuestions;
  solvedQuestionsByTopic: CourseSolvedQuestions;
  mockExams: MockExam[];
  schoolGrades: SchoolExamEntry[];
};

export function developmentReportHtml(input: ReportInput) {
  if (input.track === "LGS") return lgsReportHtml(input);

  const reportDate = new Date().toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const overall = getOverallProgress(input.topics, input.grade, input.field, input.courseKeys);
  const studentCurriculum = getCurriculumForStudent(input.grade, input.field, input.courseKeys);
  const examSections = Object.keys(studentCurriculum);

  const sectionStats = examSections.map((sec) => {
    const prog = getExamProgress(sec, input.topics, input.grade, input.field, input.courseKeys);
    return {
      section: sec,
      ...prog,
    };
  });

  const totalSolved = getTotalSolvedQuestions(
    input.solvedQuestionsByCourse,
    input.solvedQuestionsByTopic,
    input.grade, input.field, input.courseKeys,
  );

  const availableTypes = getDenemeExamTypesForStudent(input.grade, input.field);
  const lastType=[...input.mockExams].sort((a,b)=>b.date.localeCompare(a.date))[0]?.type;
  const weakest = getWeakestCourses(analyzeByCourse(input.mockExams.filter(e=>e.type===lastType)));
  const schoolGradeRows = input.schoolGrades
    .slice()
    .sort(
      (a, b) =>
        a.subject.localeCompare(b.subject, "tr") ||
        a.term - b.term ||
        a.examIndex - b.examIndex,
    )
    .map(
      (entry) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;">${escapeHtml(entry.subject)}</td>
        <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;text-align:center;">${entry.term}. dönem</td>
        <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;text-align:center;">${entry.examIndex}. yazılı</td>
        <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:bold;">${entry.score ?? "—"}</td>
      </tr>`,
    )
    .join("");

  const extraSolved = getExtraSolvedQuestions(input.solvedQuestionsByTopic);
  const courseRows = examSections
    .flatMap((exam) =>
      Object.keys(studentCurriculum[exam] || {}).map((course) => {
        const count = getCourseSolvedCount(
          input.solvedQuestionsByCourse,
          exam,
          course,
          input.solvedQuestionsByTopic,
          input.grade,
          input.field, input.courseKeys,
        );
        if (count === 0) return "";
        return `<tr>
          <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;">${escapeHtml(`${exam} ${course}`)}</td>
          <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:bold;">${count.toLocaleString("tr-TR")}</td>
        </tr>`;
      }),
    )
    .concat(extraSolved > 0 ? `<tr>
      <td style="padding:8px 0;">Ek konular</td>
      <td style="padding:8px 0;text-align:right;font-weight:bold;">${extraSolved.toLocaleString("tr-TR")}</td>
    </tr>` : "")
    .join("");

  const examSummaryRows = availableTypes
    .map((t) => {
      const matching = input.mockExams.filter((e) => e.type === t.type);
      if (matching.length === 0) return "";
      return `<p style="margin:0 0 6px;">${escapeHtml(t.label)}: ${matching.length} deneme, ortalama ${formatNet(avgNet(matching))} net, son ${formatNet(lastNet(matching))} net</p>`;
    })
    .filter(Boolean)
    .join("");

  const denemeSummaryHtml =
    examSummaryRows ||
    (input.mockExams.length > 0
      ? `<p style="margin:0 0 6px;">Denemeler: ${input.mockExams.length} deneme, ortalama ${formatNet(avgNet(input.mockExams))} net, son ${formatNet(lastNet(input.mockExams))} net</p>`
      : `<p style="margin:0 0 6px;color:#64748b;">Henüz deneme kaydı girilmemiş.</p>`);

  const weakestText =
    weakest.length === 0
      ? "Karşılaştırma yok."
      : weakest
          .map((course) => `${course.courseName} (%${course.avgSuccessRate} doğru, ${course.examCount} sınav)`)
          .join(", ");

  const sectionCardsHtml = sectionStats
    .map(
      (sec) => `
        <td style="width:${Math.floor(100 / (sectionStats.length + 1))}%;padding:12px;background:#f8fafc;border-radius:10px;">
          <p style="margin:0;font-size:12px;color:#64748b;">${escapeHtml(sec.section)}</p>
          <p style="margin:4px 0 0;font-size:22px;font-weight:bold;">%${sec.percentage}</p>
          <p style="margin:4px 0 0;font-size:12px;color:#64748b;">${sec.completed}/${sec.total}</p>
        </td>
      `,
    )
    .join('<td style="width:8px;"></td>');

  return emailShell(`
    <p style="margin:0 0 8px;font-size:12px;font-weight:bold;letter-spacing:0.08em;text-transform:uppercase;color:#4f46e5;">Veli Gelişim Raporu</p>
    <h1 style="margin:0 0 8px;font-size:22px;">${escapeHtml(input.studentName)}</h1>
    <p style="margin:0 0 20px;color:#475569;font-size:14px;">
      Hedef: ${escapeHtml(input.target || "Belirtilmedi")} · ${escapeHtml(reportDate)}
    </p>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
      <tr>
        <td style="width:${Math.floor(100 / (sectionStats.length + 1))}%;padding:12px;background:#f8fafc;border-radius:10px;">
          <p style="margin:0;font-size:12px;color:#64748b;">Genel ilerleme</p>
          <p style="margin:4px 0 0;font-size:22px;font-weight:bold;">%${overall}</p>
        </td>
        <td style="width:8px;"></td>
        ${sectionCardsHtml}
      </tr>
    </table>
    <h2 style="margin:0 0 8px;font-size:16px;">Çözülen sorular</h2>
    <p style="margin:0 0 12px;">Toplam: <strong>${totalSolved.toLocaleString("tr-TR")}</strong></p>
    ${
      courseRows
        ? `<table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">${courseRows}</table>`
        : `<p style="margin:0 0 20px;color:#64748b;">Henüz soru kaydı girilmemiş.</p>`
    }
    <h2 style="margin:0 0 8px;font-size:16px;">Deneme özeti</h2>
    ${denemeSummaryHtml}
    ${input.reportComment ? `<p style="white-space:pre-wrap"><strong>Öğretmen değerlendirmesi</strong><br>${escapeHtml(input.reportComment)}</p>` : ""}
    <p style="margin:0 0 20px;">Son sınav türünde en düşük doğru oranı · ${escapeHtml(weakestText)}</p>
    <h2 style="margin:0 0 8px;font-size:16px;">Okul notları</h2>
    ${
      schoolGradeRows
        ? `<table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">${schoolGradeRows}</table>`
        : `<p style="margin:0 0 20px;color:#64748b;">Henüz okul notu girilmemiş.</p>`
    }
    <p style="margin:0;font-size:13px;color:#64748b;">Bu rapor ${escapeHtml(coachSignature(input.teacherName, input.teacherTitle))} tarafından gönderildi.</p>
  `);
}

function lgsReportHtml(input: ReportInput) {
  const today = todayTR();
  const progress = lgsReportProgress(input);
  const series = lgsReportSeries(input.mockExams);
  const gradeGroups = reportGradeGroups(input.schoolGrades, today);
  const assignments = schoolPlanAssignments(input.weeklySelectedTopics);
  const text = (value: string) => escapeHtml(value).replaceAll("'", "&#39;");
  const day = (date: string) => text(date.split("-").reverse().join("."));
  const heading = "margin:20px 0 8px;font-size:16px;color:#312e81;";
  const row = "padding:8px 0;border-bottom:1px solid #e2e8f0;";
  const muted = "font-size:13px;color:#475569;";
  const courseRows = progress.courses.map(course => `
    <tr><td style="${row}">
      <strong>${text(course.name)}</strong><br>
      ${course.total
        ? `${course.completed}/${course.total} konu · ${course.solved} soru`
        : "Bu yabancı dil için hazır konu listesi tanımlı değil; deneme netleri ders bazlı takip edilir."}
    </td></tr>`).join("");

  const exams = series.map(group => {
    const latest = group.attempts[group.attempts.length - 1];
    const attempts = [...group.attempts].reverse().map(attempt => {
      const { sozel, sayisal } = attempt.sessions;
      return `
        <div style="${row}">
          <strong>${text(attempt.name)}</strong> · ${day(attempt.date)}<br>
          ${sozel !== undefined ? `Sözel ${formatLgsNet(sozel)} · ` : ""}
          ${sayisal !== undefined ? `Sayısal ${formatLgsNet(sayisal)} · ` : ""}
          Toplam ${formatLgsNet(attempt.net)} / ${group.ceiling} net<br>
          <strong>Ağırlıklı Ham Skor: ${formatLgsNet(attempt.score.score)} / ${attempt.score.maxScore}</strong><br>
          <span style="${muted}">Resmî MEB puanı veya yüzdelik dilim değildir.</span>
        </div>`;
    }).join("");
    return `
      <div style="padding:12px;margin:0 0 12px;border:1px solid #e2e8f0;border-radius:10px;">
        <h3 style="margin:0 0 4px;font-size:15px;">${text(group.label)}</h3>
        ${group.attempts.length} deneme · Ortalama ${formatLgsNet(group.average)} net · Son ${formatLgsNet(latest.net)} net
        ${attempts}
      </div>`;
  }).join("");

  const school = gradeGroups.length || assignments.length ? `
    <h2 style="${heading}">Yaklaşan Yazılılar / Okul Dersleri Özeti</h2>
    ${gradeGroups.map(({ title, rows }) => `
      <h3 style="margin:12px 0 4px;font-size:14px;">${text(title)}</h3>
      ${rows.map(g => `
        <div style="${row}">
          <strong>${text(g.subject)}</strong> · ${text(`${g.term}. dönem · ${g.examIndex}. yazılı`)}
          ${g.date ? " · " + day(g.date) : ""}${g.score != null ? " · " + text(g.score + "/100") : ""}
        </div>`).join("")}`).join("")}
    ${assignments.map(a => `
      <div style="${row}">Haftalık plan · <strong>${text(a.course)}</strong> · ${text(a.title)}</div>`).join("")}
  ` : "";

  return emailShell(`
    <div style="line-height:1.5;font-size:14px;overflow-wrap:anywhere;word-break:break-word;">
      <p style="margin:0;color:#4f46e5;font-weight:bold;">Veli Gelişim Raporu · 8. Sınıf LGS</p>
      <h1 style="margin:6px 0;font-size:22px;">${text(input.studentName)}</h1>
      <p style="margin:0;${muted}">${day(today)}${input.target ? " · Hedef " + text(input.target) : ""}</p>
      ${input.reportComment?.trim() ? `<h2 style="${heading}">Öğretmen değerlendirmesi</h2>${text(input.reportComment.trim()).replace(/\r?\n/g, "<br>")}` : ""}
      <h2 style="${heading}">Konu ilerlemesi · ${progress.completed}/${progress.total}</h2>
      <strong>${progress.solved} soru · %${progress.percentage} tamamlandı</strong>
      <table width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed;">${courseRows}</table>
      <h2 style="${heading}">Deneme özeti</h2>
      ${exams || `<p style="${muted}">Henüz LGS denemesi kaydedilmedi.</p>`}
      ${school}
      <p style="margin:20px 0 0;${muted}">Bu rapor ${text(coachSignature(input.teacherName, input.teacherTitle))} tarafından gönderildi.</p>
    </div>
  `, true);
}

export const staffUpdateSubject = "MentorApp yetkiniz güncellendi";

export function developmentReportSubject(studentName: string) {
  const name = sanitizeSubject(studentName) || "Öğrenci";
  return `${name} gelişim raporu`;
}
