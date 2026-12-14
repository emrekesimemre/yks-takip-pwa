"use client";

import { useConfirm } from "@/components/ConfirmProvider";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { Student } from "@/store/useStudentStore";
import { changeStudent } from "@/utils/student-saves";
import { insights } from "@/utils/exam-insights";
import { weeklyKey } from "@/utils/weekly";
import { getDenemeExamTypeLabel } from "@/data/denemeCourses";

export default function ExamInsights({
  student,
  type,
}: {
  student: Student;
  type: string;
}) {
  const { rows, comment, total } = useMemo(
    () => insights(student, type),
    [student, type],
  );
  const ask = useConfirm();
  const [draft, setText] = useState<string | null>(null);
  const text =
    draft ??
    (student.reportComment || getDenemeExamTypeLabel(type) + " · " + comment);
  const [targets, setTargets] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const chosen = rows.filter(
    (r) => !r.planned && r.misses && targets[r.id] > 0,
  );
  async function apply(fields: Record<string, unknown>) {
    setBusy(true);
    try {
      await changeStudent(student, fields);
      if ("reportComment" in fields) setText(null);
      else setTargets({});
      toast.success("Kaydedildi.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Kaydedilemedi.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 text-sm text-slate-800">
      <summary className="cursor-pointer font-semibold text-indigo-900">
        Konu analizi ve program önerisi · {getDenemeExamTypeLabel(type)} · Son{" "}
        {total} deneme
      </summary>
      <fieldset className="space-y-4 mt-4 min-w-0" disabled={busy}>
        <p>
          Her konu için yalnızca sonuç bildirilen denemeler sayılır. Değişim,
          son iki ölçümün doğru yüzdesi farkıdır. Soru sayıları düzenlenebilir
          önerilerdir.
        </p>
        {!rows.length && (
          <p>Konu satırları girildiğinde tekrar eden hatalar burada görünür.</p>
        )}
        <div className="max-h-96 overflow-auto space-y-2">
          {rows.map((r) => (
            <article key={r.id} className="rounded-xl bg-white p-3 space-y-1">
              <strong>
                {r.course} · {r.title}
              </strong>
              <p>
                {r.misses}/{r.seen} denemede eksik · {r.wrong} yanlış ·{" "}
                {r.blank} boş
                {r.delta != null &&
                  " · " + (r.delta > 0 ? "+" : "") + r.delta + " puan"}
                {r.untracked && " · Çalışma kaydı yok"}
              </p>
              {r.week && (
                <p className="text-indigo-700">
                  {r.date} kapanışlı ödev · {r.week.actual}/{r.week.target} soru
                  · Önce {r.before == null ? "ölçüm yok" : "%" + r.before} →
                  Sonra {r.after == null ? "ölçüm yok" : "%" + r.after}
                </p>
              )}
              {r.planned ? (
                <p>Planda mevcut</p>
              ) : (
                r.misses > 0 && (
                  <label className="flex gap-2 items-center">
                    <input
                      type="checkbox"
                      checked={!!targets[r.id]}
                      onChange={(e) =>
                        setTargets({
                          ...targets,
                          [r.id]: e.target.checked ? r.target : 0,
                        })
                      }
                    />
                    Öneri {r.target} soru
                    {targets[r.id] > 0 && (
                      <input
                        aria-label="Hedef soru"
                        type="number"
                        min={1}
                        max={100000}
                        className="w-24 rounded border p-1"
                        value={targets[r.id]}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) =>
                          setTargets({
                            ...targets,
                            [r.id]: Math.max(
                              1,
                              Math.min(100000, Math.floor(+e.target.value)),
                            ),
                          })
                        }
                      />
                    )}
                  </label>
                )
              )}
            </article>
          ))}
        </div>
        <p>
          Ödev karşılaştırması son kapanış gününün öncesindeki ve sonrasındaki
          en yakın sınavları kullanır. Aynı gün dahil edilmez. Sınav zorluğu da
          sonucu etkileyebilir.
        </p>
        <button
          disabled={!chosen.length}
          className="btn-primary"
          onClick={async () => {
            if (await ask(chosen.length + " konu haftalık plana eklensin mi?", "Plana ekle"))
              void apply({
                weeklySelectedTopics: [
                  ...student.weeklySelectedTopics,
                  ...chosen.map((r) => r.id),
                ],
                weeklySolvedQuestionsByTopic: {
                  ...student.weeklySolvedQuestionsByTopic,
                  ...Object.fromEntries(
                    chosen.map((r) => [weeklyKey(r.id), targets[r.id]]),
                  ),
                },
              });
          }}
        >
          Seçilenleri plana ekle ({chosen.length})
        </button>
        <label className="block font-semibold">
          Veli raporu için öğretmen değerlendirmesi
          <textarea
            className="input-premium font-normal"
            rows={5}
            maxLength={1500}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <p>
          Kaydettiğiniz metin tüm aktif veli raporlarında görünür. Boş
          kaydederseniz kaldırılır. Taslak verilerden yerel olarak oluşturulur.
        </p>
        <div className="flex gap-3 flex-wrap">
          <button
            className="text-indigo-700"
            onClick={() =>
              setText(getDenemeExamTypeLabel(type) + " · " + comment)
            }
          >
            Taslağı yenile
          </button>
          <button
            className="btn-primary"
            onClick={async () => {
              if (await ask("Veli raporundaki değerlendirme güncellensin mi?", "Kaydet"))
                void apply({ reportComment: text.trim() });
            }}
          >
            Veli raporuna kaydet
          </button>
        </div>
      </fieldset>
    </details>
  );
}
