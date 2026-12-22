"use client";

import { toast } from "sonner";
import { useState } from "react";
import { useConfirm } from "@/components/ConfirmProvider";
import { resolveLgsSubjects, type PlanPreferences } from "@/data/lgsSubjects";
import type { StudentProfile } from "@/data/examTemplates";
import type { SchoolExamEntry } from "@/store/useStudentStore";

type Props = {
  student: StudentProfile & PlanPreferences;
  entries: SchoolExamEntry[];
  onSave: (entries: SchoolExamEntry[]) => void;
  disabled?: boolean;
};

export default function LgsSchoolGrades({ student, entries, onSave, disabled }: Props) {
  const [term, setTerm] = useState<1 | 2>(1);
  const ask = useConfirm();
  const active = new Set(resolveLgsSubjects(student).filter(s => s.isTrackedInWeeklyPlan).map(s => s.name));
  const recorded = entries.filter(e => e.term === term);
  const subjects = new Set([...active, ...recorded.map(e => e.subject)]);
  return (
    <div className="space-y-4 text-sm">
      <div className="flex gap-2">
        {([1, 2] as const).map(n =>
          <button key={n} type="button" aria-pressed={term === n} onClick={() => setTerm(n)}
            className="rounded-xl bg-slate-100 px-4 py-2 font-semibold aria-pressed:bg-indigo-600 aria-pressed:text-white">
            {n}. Dönem
          </button>)}
      </div>
      <p className="text-slate-600">Not açıklanmadan yalnızca tarihi kaydedebilirsiniz. Ortalamaya sadece girilen notlar katılır.</p>
      <fieldset disabled={disabled} className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
        {[...subjects].map(subject => {
          const list = recorded.filter(e => e.subject === subject);
          const scores = list.flatMap(e => e.score === undefined ? [] : [e.score]);
          const avg = scores.length ? Math.round(scores.reduce((s, n) => s + n, 0) / scores.length) : null;
          return (
            <section key={subject} className="min-w-0 rounded-xl border border-slate-200 p-3">
              <div className="flex justify-between gap-2">
                <h3 className="font-semibold [overflow-wrap:anywhere]">{subject}</h3>
                {avg !== null && <span className="shrink-0 text-indigo-700">Ort. {avg}</span>}
              </div>
              {!active.has(subject) && <p className="mt-1 text-xs text-amber-800">Pasif ders · Kayıtlı yazılılar korunuyor.</p>}
              {([1, 2] as const).map(examIndex => {
                const entry = list.find(e => e.examIndex === examIndex);
                if (!active.has(subject) && !entry) return null;
                const label = subject + " " + term + ". dönem " + examIndex + ". yazılı";
                return (
                  <form key={JSON.stringify([term, examIndex, entry])}
                    className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] items-end gap-2 border-t border-slate-100 pt-2 text-xs"
                    onSubmit={event => {
                      event.preventDefault();
                      const form = new FormData(event.currentTarget);
                      const raw = String(form.get("score") ?? "");
                      const date = String(form.get("date") ?? "");
                      if (!raw && !date) {
                        toast.error("Not veya tarih girin. Kaydı kaldırmak için Sil düğmesini kullanın.");
                        event.currentTarget.querySelector("input")?.focus();
                        return;
                      }
                      const updated: SchoolExamEntry = {
                        id: entry?.id ?? crypto.randomUUID(), subject, term, examIndex,
                        ...(raw !== "" && { score: Number(raw) }), ...(date && { date }),
                      };
                      onSave(entry ? entries.map(e => e.id === entry.id ? updated : e) : [...entries, updated]);
                    }}>
                    <label>{examIndex}. Yazılı
                      <input type="number" className="input-premium" aria-label={label + " notu"} name="score"
                        min={0} max={100} step="any" defaultValue={entry?.score ?? ""} placeholder="0–100" />
                    </label>
                    <label className="min-w-0">Tarih
                      <input type="date" className="input-premium min-w-0" aria-label={label + " tarihi"}
                        name="date" defaultValue={entry?.date ?? ""} />
                    </label>
                    <div className="col-span-2 flex justify-end gap-3">
                      {entry && <button type="button" className="p-2 text-red-700" onClick={async () => {
                        if (await ask(label + " kaydı silinsin mi?", "Sil", true)) onSave(entries.filter(e => e.id !== entry.id));
                      }}>Sil</button>}
                      <button className="rounded-lg bg-indigo-50 px-3 py-2 font-semibold text-indigo-800" type="submit">
                        {entry ? "Güncelle" : "Kaydet"}
                      </button>
                    </div>
                  </form>
                );
              })}
              {list.filter(e => e.examIndex === 3).map(e =>
                <p key={e.id} className="mt-2 text-slate-500">Önceki kayıt · 3. yazılı · {e.score ?? "—"} {e.date}</p>)}
            </section>
          );
        })}
      </fieldset>
    </div>
  );
}
