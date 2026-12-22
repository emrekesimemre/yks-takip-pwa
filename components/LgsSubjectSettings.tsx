"use client";

import { useState } from "react";
import { toast } from "sonner";
import { electiveSuggestions, resolveLgsSubjects, type PlanPreferences } from "@/data/lgsSubjects";
import type { StudentProfile } from "@/data/examTemplates";
import { useConfirm } from "@/components/ConfirmProvider";

export default function LgsSubjectSettings({ student, onSave }: {
  student: StudentProfile & PlanPreferences;
  onSave: (changes: PlanPreferences) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const ask = useConfirm();
  const subjects = resolveLgsSubjects(student);
  const custom = student.customSubjects ?? [];
  const disabled = student.disabledPlanSubjectKeys ?? [];
  const has = (name: string) => subjects.some(s =>
    s.name.toLocaleLowerCase("tr-TR") === name.toLocaleLowerCase("tr-TR"));

  async function save(changes: PlanPreferences) {
    setBusy(true);
    try { return await onSave(changes); }
    finally { setBusy(false); }
  }

  async function add(value: string) {
    const name = value.trim();
    if (!name || has(name)) return toast.error(name ? "Bu ders zaten var." : "Ders adı girin.");
    if (custom.length >= 100) return toast.error("En fazla 100 ek ders ekleyebilirsiniz.");
    if (await save({ customSubjects: [...custom, name] }) && name === draft.trim()) setDraft("");
  }

  return (
    <details className="rounded-xl border border-indigo-100 bg-white p-4 text-sm">
      <summary className="cursor-pointer rounded-lg font-semibold text-indigo-800 outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2">Okul ve seçmeli dersleri yönet</summary>
      <fieldset disabled={busy} className="mt-3 min-w-0 space-y-3">
        <p className="text-xs text-slate-600">Ders ekleme, kaldırma ve açma/kapatma işlemleri hemen kaydedilir. Önceki ödev ve yazılılar korunur.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {subjects.filter(s => !s.isExamSubject).map(s => (
            <div key={s.key} className="flex min-w-0 items-center gap-1 rounded-lg bg-slate-50 p-2">
              <label className="flex min-w-0 flex-1 items-center gap-2 [overflow-wrap:anywhere]">
                <input type="checkbox" checked={s.isTrackedInWeeklyPlan}
                  onChange={e => {
                    void save({ disabledPlanSubjectKeys: e.target.checked
                      ? disabled.filter(key => key !== s.key) : [...disabled, s.key] });
                  }} />
                {s.name}
              </label>
              {s.key.startsWith("custom::") && (
                <button type="button" className="p-1 text-xs text-red-700" aria-label={s.name + " dersini kaldır"}
                  onClick={async () => {
                    if (!await ask(s.name + " listeden kaldırılsın mı? Mevcut ödev ve yazılı kayıtları korunur.", "Kaldır")) return;
                    await save({
                      customSubjects: custom.filter(c => c !== s.name),
                      disabledPlanSubjectKeys: disabled.filter(key => key !== s.key),
                    });
                  }}>Kaldır</button>
              )}
            </div>
          ))}
        </div>
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); void add(draft); }}>
          <input className="input-premium min-w-0" aria-label="Seçmeli ders adı" maxLength={60}
            value={draft} onChange={e => setDraft(e.target.value)} placeholder="Seçmeli ders adı" />
          <button className="btn-primary" type="submit">Ekle</button>
        </form>
        <div className="flex flex-wrap gap-2">
          {electiveSuggestions.filter(name => !has(name)).map(name =>
            <button type="button" key={name} className="rounded-full bg-indigo-50 px-3 py-2 text-xs text-indigo-800"
              onClick={() => void add(name)}>+ {name}</button>)}
        </div>
      </fieldset>
    </details>
  );
}
