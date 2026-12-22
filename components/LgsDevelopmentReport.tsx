import type { StudentProfile } from "@/data/examTemplates";
import { examTemplates } from "@/data/examTemplates";
import type { Student } from "@/store/useStudentStore";
import { getCourseGeneralSolvedCount, getProfileCurriculum } from "@/utils/curriculum";
import { formatNet } from "@/utils/deneme";
import { todayTR } from "@/utils/academic";
import { lgsReportSeries, reportGradeGroups } from "@/utils/lgs-report";

type Props = StudentProfile & Pick<Student, "topics" | "solvedQuestionsByCourse" | "solvedQuestionsByTopic" |
  "reportComment"> & Partial<Pick<Student, "target" | "mockExams" | "schoolGrades">> & {
    studentName: string;
    signature?: string;
    schoolCourses?: string[];
  };

function day(date: string) {
  return date.split("-").reverse().join(".");
}

function Trend({ series }: { series: ReturnType<typeof lgsReportSeries>[number] }) {
  const { attempts, ceiling } = series;
  const bottom = -ceiling / examTemplates.LGS.wrongToCorrectRatio;
  const y = (net: number) => 6 + 60 * (ceiling - net) / (ceiling - bottom);
  const points = attempts.map((a, i) => ({
    id: a.id, x: attempts.length === 1 ? 300 : 6 + 588 * i / (attempts.length - 1), y: y(a.net),
  }));
  return (
    <div className="mt-2">
      <svg viewBox="0 0 600 72" className="w-full" role="img" aria-label={series.label + " net gelişimi"}>
        <path d={`M0 6H600 M0 ${y(0)}H600`} stroke="#cbd5e1" strokeDasharray="5 4" />
        <polyline points={points.map(p => p.x + "," + p.y).join(" ")} stroke="#4f46e5" strokeWidth="2.5" fill="none" />
        {points.map(p => <circle key={p.id} cx={p.x} cy={p.y} r="3.5" fill="#4338ca" />)}
      </svg>
      <div className="flex justify-between text-xs text-slate-600">
        <span>{day(attempts[0].date)}</span>
        <span>En yüksek olası net {ceiling}</span>
        {attempts.length > 1 && <span>{day(attempts[attempts.length - 1].date)}</span>}
      </div>
    </div>
  );
}

export default function LgsDevelopmentReport({
  studentName, signature = "Koç", target, reportComment, foreignLanguage, topics, solvedQuestionsByCourse, solvedQuestionsByTopic,
  mockExams = [], schoolGrades = [], schoolCourses = [],
}: Props) {
  const today = todayTR();
  const groups = lgsReportSeries(mockExams);
  const gradeGroups = reportGradeGroups(schoolGrades, today);
  const done = new Set(topics.filter(t => t.isCompleted).map(t => t.id));
  const courses = Object.entries(getProfileCurriculum({ track: "LGS", foreignLanguage }).LGS)
    .map(([name, units]) => ({
      name, total: units.length, completed: units.filter(unit => done.has(unit.id)).length,
      solved: units.reduce((sum, unit) => sum + (solvedQuestionsByTopic[unit.id] ?? 0),
        getCourseGeneralSolvedCount(solvedQuestionsByCourse, "LGS", name)),
    }));
  const completed = courses.reduce((sum, c) => sum + c.completed, 0);
  const total = courses.reduce((sum, c) => sum + c.total, 0);
  const solved = courses.reduce((sum, c) => sum + c.solved, 0);
  const box = "rounded-xl border border-slate-200 p-3";
  return (
    <article data-pdf-flow="lgs" className="space-y-3 bg-white p-6 text-sm text-slate-900 [overflow-wrap:anywhere] [&>*]:break-inside-avoid">
      <header className="border-b border-indigo-200 pb-3">
        <div className="flex flex-wrap justify-between gap-1 text-xs font-semibold text-indigo-700">
          <span>Veli Gelişim Raporu · 8. Sınıf LGS</span><span>{day(today)}</span>
        </div>
        <h1 className="my-2 text-2xl font-bold">{studentName}</h1>
        <p className="font-medium text-indigo-800">{signature}</p>
        {target && <p>Hedef · {target}</p>}
      </header>
      {reportComment?.trim() && <section className={box} data-pdf-rows="">
        <h2 className="font-bold">Öğretmen değerlendirmesi</h2>
        {reportComment.trim().split(/\r?\n/).map((line, i) => <p key={i}>{line || "\u00a0"}</p>)}
      </section>}
      <section className={box}>
        <div className="mb-2 flex flex-wrap justify-between gap-1">
          <h2 className="font-bold">Konu ilerlemesi · {completed}/{total}</h2>
          <span>{solved} soru · %{total ? Math.round(completed * 100 / total) : 0} tamamlandı</span>
        </div>
        {courses.map(c => <div key={c.name} className="border-t border-slate-100 py-1.5">
          <div className="flex flex-wrap justify-between gap-2">
            <span>{c.name}</span>
            {!!c.total && <span>{c.completed}/{c.total} konu · {c.solved} soru</span>}
          </div>
          {c.total ? <div className="mt-1 h-1 rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-indigo-600" style={{ width: c.completed * 100 / c.total + "%" }} />
          </div> : <p className="text-xs text-slate-600">Bu yabancı dil için hazır konu listesi tanımlı değil; deneme netleri ders bazlı takip edilir.</p>}
        </div>)}
      </section>
      {!groups.length && <p className={box}>Henüz LGS denemesi kaydedilmedi.</p>}
      {groups.map(group => {
        const latest = group.attempts[group.attempts.length - 1];
        return <section key={group.key} className={box}>
          <h2 className="font-bold text-indigo-900">{group.label}</h2>
          <p className="mt-1">{group.attempts.length} deneme · Ortalama {formatNet(group.average)} net · Son {formatNet(latest.net)} net</p>
          <Trend series={group} />
          <p className="mt-2 font-medium">{latest.name} · {day(latest.date)}</p>
          <p className="text-slate-700">
            {latest.sessions.sozel !== undefined && <>Sözel {formatNet(latest.sessions.sozel)} · </>}
            {latest.sessions.sayisal !== undefined && <>Sayısal {formatNet(latest.sessions.sayisal)} · </>}
            Toplam {formatNet(latest.net)} / {group.ceiling} net
          </p>
          <p className="font-bold text-indigo-800">Ağırlıklı Ham Skor: {formatNet(latest.score.score)} / {latest.score.maxScore}</p>
          <p className="text-xs text-slate-600">Resmî MEB puanı veya yüzdelik dilim değildir.</p>
        </section>;
      })}
      {groups.flatMap(group => group.attempts.slice(0, -1).reverse().map(entry =>
        <div key={entry.id} className="border-b border-slate-200 py-1 text-xs">
          <p>{group.label} · {day(entry.date)} · {entry.name} · {formatNet(entry.net)} net</p>
          <strong>Ağırlıklı Ham Skor: {formatNet(entry.score.score)} / {entry.score.maxScore}</strong>
          <p>Resmî MEB puanı veya yüzdelik dilim değildir.</p>
        </div>))}
      {(gradeGroups.length > 0 || schoolCourses.length > 0) && <section className={box} data-pdf-rows="">
        <h2 className="mb-2 font-bold">Yaklaşan Yazılılar / Okul Dersleri Özeti</h2>
        {gradeGroups.flatMap(({ title, rows }) => rows.map((g, index) => (
          <div key={g.id} className="break-inside-avoid border-t border-slate-100 py-1 text-xs">
            {index === 0 && <h3 className="mb-1 text-sm font-semibold">{title}</h3>}
            <p><b>{g.subject}</b> · {g.term}. dönem · {g.examIndex}. yazılı
              {g.date && <> · {day(g.date)}</>}{g.score != null && <> · {g.score}/100</>}
            </p>
          </div>
        )))}
        {schoolCourses.map(name => <p className="break-inside-avoid py-1 text-xs" key={name}>Haftalık plan · {name}</p>)}
      </section>}
    </article>
  );
}
