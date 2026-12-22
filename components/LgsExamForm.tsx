"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useConfirm } from "@/components/ConfirmProvider";
import FieldSelect from "@/components/ui/FieldSelect";
import {
  examTemplates, findLgsExamSubject, getLgsExamSubjects, lgsModes,
  type LgsCourseKey, type LgsMode,
} from "@/data/examTemplates";
import type { LgsScan } from "@/lib/lgs-scan";
import type { MockExam, MockExamCourseResult, MockExamTopicResult, Student } from "@/store/useStudentStore";
import { todayTR } from "@/utils/academic";
import { calculateCourseNet, formatNet } from "@/utils/deneme";
import { count, duplicateExam, examError, labelKey } from "@/utils/exam-checks";
import { calculateLgsResult, type LgsExamOptions } from "@/utils/examScoring";
import { findCurriculumMatch } from "@/utils/topicMatcher";
import { getProfileTopics } from "@/utils/curriculum";

const template = examTemplates.LGS;
const columns = ["correct", "wrong", "empty"] as const;
const titles = { correct: "Doğru", wrong: "Yanlış", empty: "Boş" };

export function LgsScore({ result }: { result: ReturnType<typeof calculateLgsResult> }) {
  const { sessionNets, totalNet, totalQuestions, weightedScore } = result;
  return (
    <div className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-950">
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {sessionNets.sozel !== undefined && <span>Sözel <b>{formatNet(sessionNets.sozel)}</b></span>}
        {sessionNets.sayisal !== undefined && <span>Sayısal <b>{formatNet(sessionNets.sayisal)}</b></span>}
        <span>Toplam net <b>{formatNet(totalNet)} / {totalQuestions}</b></span>
      </div>
      <p className="mt-1 font-bold">Ağırlıklı Ham Skor: {formatNet(weightedScore.score)} / {weightedScore.maxScore}</p>
      <p className="text-xs text-indigo-800">Resmî MEB puanı veya yüzdelik dilim değildir</p>
    </div>
  );
}

type Props = {
  student: Student;
  exam?: MockExam | null;
  scan?: LgsScan;
  onClose: () => void;
  onSave: (exam: MockExam) => Promise<boolean>;
};

function scanTopics(scan: LgsScan, student: Student): MockExamTopicResult[] {
  return scan.topics.map(t => {
    const match = findCurriculumMatch(t.topicName, t.courseName, student.grade, student.field,
      "LGS", student.courseKeys, student);
    return { ...t, courseKey: findLgsExamSubject(t.courseName)?.key,
      matchedTopicId: match?.id, matchedTopicTitle: match?.title };
  });
}

export default function LgsExamForm({ student, exam, scan, onClose, onSave }: Props) {
  const ask = useConfirm();
  const initial = exam?.lgs ?? scan?.lgs;
  const isReligiousExempt = initial?.isReligiousExempt ?? !!student.isReligiousExempt;
  const branches = getLgsExamSubjects("full_90", { isReligiousExempt });
  const [mode, setMode] = useState<LgsMode>(initial?.mode ?? "full_90");
  const [branchKey, setBranchKey] = useState<LgsCourseKey>(initial?.branchKey ?? branches[0].key);
  const [name, setName] = useState(exam?.name ?? scan?.examName ?? "");
  const [date, setDate] = useState(exam?.date ?? (scan ? scan.date : todayTR()));
  const [saving, setSaving] = useState(false);
  const [verified, setVerified] = useState(false);
  const [draft, setDraft] = useState<MockExamCourseResult[]>(exam?.courses ?? scan?.courses ?? []);
  const [topics, setTopics] = useState<MockExamTopicResult[]>(() =>
    exam?.topics ?? (scan ? scanTopics(scan, student) : []));
  const options: LgsExamOptions = mode === "brans"
    ? { mode, branchKey, isReligiousExempt } : { mode, isReligiousExempt };
  const subjects = getLgsExamSubjects(mode, options);
  const courses = subjects.map(s => draft.find(row => row.courseKey === s.key) ??
    { courseName: s.name, courseKey: s.key, correct: 0, wrong: 0, empty: 0 });
  const visibleTopics = topics.filter(t => subjects.some(s => s.key === t.courseKey));
  const topicOptions = getProfileTopics(student).filter(t => subjects.some(s => s.name === t.course));
  const mismatch = scan && (!scan.studentName || labelKey(scan.studentName) !== labelKey(student.name));
  const invalid = courses.some((row, i) => count(row) > subjects[i].maxQuestions ||
    columns.some(k => !Number.isInteger(row[k]) || row[k] < 0));
  const result = invalid ? null : calculateLgsResult(courses, options);
  const hidden = draft.some(d => count(d) && !subjects.some(s => s.key === d.courseKey))
    || visibleTopics.length !== topics.length;
  const incomplete = courses.some((row, i) => count(row) < subjects[i].maxQuestions);

  function edit(row: MockExamCourseResult, key: typeof columns[number], value: number, max: number) {
    const updated = { ...row, [key]: value };
    if (key !== "empty") updated.empty = Math.max(0, max - updated.correct - updated.wrong);
    setDraft(prev => [...prev.filter(c => c.courseKey !== row.courseKey), updated]);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (saving || !result || (mismatch && !verified)) return;
    const next: MockExam = {
      id: exam?.id ?? crypto.randomUUID(), type: "LGS", lgs: options, name: name.trim(), date,
      courses, topics: visibleTopics,
    };
    const error = examError(next);
    if (error) return toast.error(error);
    if (duplicateExam(next, student.mockExams)) return toast.error("Bu deneme aynı tarihte zaten kayıtlı.");
    if (hidden && !await ask("Seçili modun dışında kalan ders ve konu sonuçları kaydedilmeyecek. Devam edilsin mi?", "Devam et", true)) return;
    if (incomplete && !await ask("Eksik soru veya ders var. Eksikler nete sıfır katkıyla kaydedilsin mi?", "Eksik kaydet")) return;
    setSaving(true);
    try {
      if (await onSave(next)) {
        toast.success(exam ? "Deneme güncellendi." : "Deneme kaydedildi.");
        onClose();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 text-sm text-slate-800">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">{scan ? "LGS sonuçlarını doğrula" : exam ? "LGS denemesini düzenle" : "Yeni LGS denemesi"}</h2>
          <p className="text-xs text-slate-600">{template.optionCount} şık · {template.wrongToCorrectRatio} yanlış 1 doğruyu götürür{isReligiousExempt && " · DKAB muaf"}</p>
        </div>
        {!scan && <button className="btn-secondary" type="button" onClick={onClose}>Kapat</button>}
      </div>
      {scan && <div className="space-y-1">
        {!!scan.warnings.length && <ul role="alert" className="list-disc rounded-xl bg-amber-50 p-3 pl-7 text-amber-950">
          {scan.warnings.map(w => <li key={w}>{w}</li>)}
        </ul>}
        <p>Karne · {scan.studentName || "İsim okunamadı"} · Öğrenci · {student.name}</p>
        {mismatch && <label className="flex gap-2 text-amber-900">
          <input type="checkbox" required checked={verified} onChange={e => setVerified(e.target.checked)} />
          İsim belirsiz. Karneyi seçili öğrenciyle karşılaştırdım.
        </label>}
      </div>}
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="min-w-0">Deneme adı
          <input className="input-premium" required maxLength={120} value={name} onChange={e => setName(e.target.value)} />
        </label>
        <label className="min-w-0">Tarih
          <input className="input-premium" type="date" required value={date} onChange={e => setDate(e.target.value)} />
        </label>
        <FieldSelect label="Deneme modu" value={mode} onChange={value => setMode(value as LgsMode)}
          className="input-premium" options={lgsModes.map(value => ({ value, label: template.modes[value].label }))} />
        {mode === "brans" && <FieldSelect label="Branş" value={branchKey}
          onChange={value => setBranchKey(value as LgsCourseKey)} className="input-premium"
          options={branches.map(s => ({ value: s.key, label: s.name }))} />}
      </div>
      <table className="w-full table-fixed text-center text-xs">
        <thead className="text-slate-600"><tr>
          <th className="w-[34%] text-left">Ders</th>
          {columns.map(k => <th key={k}>{titles[k]}</th>)}<th>Net</th>
        </tr></thead>
        <tbody>{courses.map((row, i) => {
          const s = subjects[i];
          const over = count(row) > s.maxQuestions;
          return <tr key={s.key} className="border-b border-slate-100">
            <th scope="row" className="py-2 pr-1 text-left" title={s.name}>
              {s.key === "LGS-Inkilap" ? "İnkılap" : s.key === "LGS-DKAB" ? "DKAB" : s.name}
              <span className="block font-normal text-slate-500">{s.maxQuestions} soru</span>
            </th>
            {columns.map(k => <td key={k} className="px-0.5 py-1">
              <input aria-label={s.name + " " + titles[k]} type="number" inputMode="numeric"
                className="w-full min-w-0 rounded-lg border border-slate-200 py-2 text-center text-base invalid:border-red-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                min={0} max={s.maxQuestions} value={row[k] || ""} placeholder="0"
                onFocus={e => e.target.select()} onChange={e => edit(row, k, Number(e.target.value), s.maxQuestions)} />
            </td>)}
            <td className="font-bold text-indigo-700">{over ? "!" : formatNet(calculateCourseNet(row, "LGS"))}</td>
          </tr>;
        })}</tbody>
      </table>
      <p className="text-xs text-slate-500">Doğru veya yanlış değişince boş sayısı otomatik tamamlanır.</p>
      {result ? <LgsScore result={result} /> : <p role="alert" className="text-red-700">Ders soru sınırını ve sayıları kontrol edin.</p>}
      {(visibleTopics.length > 0 || topicOptions.length > 0) && <details>
        <summary className="cursor-pointer font-medium">Konu analizi · {visibleTopics.length} kayıt (isteğe bağlı)</summary>
        {visibleTopics.map((t, index) => (
          <div className="my-2 rounded-lg border border-slate-200 p-2" key={index}>
            <div className="flex justify-between gap-2">
              <span>{t.courseName} · {t.topicName}</span>
              <button type="button" className="text-red-700" onClick={() => setTopics(topics.filter(item => item !== t))}>Kaldır</button>
            </div>
            <div className="mt-1 grid grid-cols-3 gap-2">{columns.map(k => {
              const field = `${k}Count` as const;
              return <label key={k}>{titles[k]}
                <input className="input-premium" type="number" min={0} max={subjects.find(s => s.key === t.courseKey)?.maxQuestions} value={t[field] ?? 0}
                  onChange={e => {
                    const updated = { ...t, [field]: Number(e.target.value) };
                    updated.questionCount = columns.reduce((sum, col) => sum + (updated[`${col}Count`] ?? 0), 0);
                    setTopics(topics.map(item => item === t ? updated : item));
                  }} />
              </label>;
            })}</div>
          </div>
        ))}
        {!!topicOptions.length && <FieldSelect label="Konu ekle" value="" className="input-premium mt-2"
          options={[{ value: "", label: "Konu ekle" }, ...topicOptions.map(t => ({ value: t.id, label: t.course + " · " + t.title }))]}
          onChange={value => {
            const topic = topicOptions.find(t => t.id === value);
            if (topic) setTopics([...topics, {
              courseName: topic.course, courseKey: findLgsExamSubject(topic.course)?.key,
              topicName: topic.title, matchedTopicId: topic.id, matchedTopicTitle: topic.title,
              correctCount: 0, wrongCount: 1, emptyCount: 0, questionCount: 1,
            }]);
          }} />}
      </details>}
      <button type="submit" className="btn-primary w-full" disabled={saving || !result || !!(mismatch && !verified)}>
        {saving ? "Kaydediliyor…" : exam ? "Güncelle" : "Kaydet"}
      </button>
    </form>
  );
}
