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

function emailShell(body: string) {
  return `<!DOCTYPE html>
<html lang="tr">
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

export function developmentReportHtml(input: {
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
  teacherEmail: string;
}) {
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
        <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:bold;">${entry.score}</td>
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
    <p style="margin:0;font-size:13px;color:#64748b;">Bu rapor ${escapeHtml(input.teacherEmail)} tarafından gönderildi.</p>
  `);
}

export const staffUpdateSubject = "MentorApp yetkiniz güncellendi";

export function developmentReportSubject(studentName: string) {
  const name = sanitizeSubject(studentName) || "Öğrenci";
  return `${name} gelişim raporu`;
}
