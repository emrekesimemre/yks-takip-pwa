"use client";

import FieldSelect from "@/components/ui/FieldSelect";

import { showFormError } from "@/utils/form-toast";
import { useConfirm } from "@/components/ConfirmProvider";
import { useState } from "react";
import {
  FiBookOpen,
  FiDownload,
  FiMessageSquare,
  FiX,
} from "react-icons/fi";
import { toast } from "sonner";
import AnimatedModal from "./ui/AnimatedModal";
import type {
  Meeting,
  Student,
} from "@/store/useStudentStore";
import { getProfileCurriculum } from "@/utils/curriculum";
import LgsSubjectSettings from "./LgsSubjectSettings";
import { courseOptions } from "@/data/subjects";
import { todayTR } from "@/utils/academic";
import { formatPacingTargetLabel, getPacingTargetDate } from "@/utils/pacing";
import { changeStudent } from "@/utils/student-saves";

const tools = {
  meetings: ["Görüşmeler", FiMessageSquare],
  plan: ["Dersler ve hedef", FiBookOpen],
} as const;
type Tool = keyof typeof tools;
type Save = (
  changes: Record<string, unknown>,
  message: string,
) => Promise<boolean>;
type FormProps = { student: Student; save: Save };
const box = "rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2";
const action =
  "rounded-lg py-2 px-3 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-50";
const blank = (): Meeting => ({
  id: "",
  date: todayTR(),
  kind: "Öğrenci",
  note: "",
});

function Meetings({ student, save }: FormProps) {
  const ask = useConfirm();
  const [draft, setDraft] = useState(blank);
  const entries = student.meetings ?? [];
  const submit = async () => {
    const entry = {
      ...draft,
      note: draft.note.trim(),
      id: draft.id || crypto.randomUUID(),
    };
    const meetings = draft.id
      ? entries.map((m) => (m.id === draft.id ? entry : m))
      : [entry, ...entries];
    if (await save({ meetings }, "Görüşme kaydedildi.")) setDraft(blank());
  };
  return (
    <>
      <p className="text-slate-500">
        Bu notları yalnızca öğretmen görür. Veli raporuna eklenmez.
      </p>
      <form onInvalidCapture={showFormError}
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            Tarih
            <input
              type="date"
              className="input-premium"
              value={draft.date}
              max={todayTR()}
              required
              onChange={(e) => setDraft({ ...draft, date: e.target.value })}
            />
          </label>
          <label>
            Görüşülen kişi
            <FieldSelect
              label="Görüşülen kişi"
              className="input-premium"
              value={draft.kind}
              onChange={(value) =>
                setDraft({ ...draft, kind: value as Meeting["kind"] })
              }
              options={["Öğrenci", "Veli"].map(value => ({ value, label: value }))}
            />
          </label>
        </div>
        <label className="block">
          Görüşme notu
          <textarea
            required
            rows={3}
            maxLength={3000}
            className="input-premium"
            value={draft.note}
            onChange={(e) => setDraft({ ...draft, note: e.target.value })}
          />
        </label>
        <button className="btn-primary" disabled={!draft.note.trim()}>
          {draft.id ? "Güncelle" : "Görüşme ekle"}
        </button>
        {draft.id && (
          <button
            type="button"
            className={action}
            onClick={() => setDraft(blank())}
          >
            Vazgeç
          </button>
        )}
      </form>
      {[...entries]
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((m) => (
          <article className={box} key={m.id}>
            <strong>
              {m.date.split("-").reverse().join(".")} · {m.kind}
            </strong>
            <p className="whitespace-pre-wrap break-words">{m.note}</p>
            <div className="flex gap-2">
              <button className={action} onClick={() => setDraft(m)}>
                Düzenle
              </button>
              <button
                className={action}
                onClick={async () => {
                  if (
                    await ask("Bu görüşme notu silinsin mi?", "Sil", true) &&
                    (await save(
                      { meetings: entries.filter((x) => x.id !== m.id) },
                      "Görüşme silindi.",
                    )) &&
                    draft.id === m.id
                  )
                    setDraft(blank());
                }}
              >
                Sil
              </button>
            </div>
          </article>
        ))}
    </>
  );
}

export function StudentPlanSettings({ student, save }: FormProps) {
  const { grade, field } = student;
  const curriculum = getProfileCurriculum({ ...student, courseKeys: undefined });
  const defaults = Object.entries(
    curriculum,
  ).flatMap(([exam, courses]) =>
    Object.keys(courses).map((c) => exam + "::" + c),
  );
  const [selected, setSelected] = useState(
    student.courseKeys?.length ? student.courseKeys : defaults,
  );
  const [deadline, setDeadline] = useState(student.deadline ?? "");
  const dateChanged = deadline !== (student.deadline ?? "");
  const auto = getPacingTargetDate(undefined, grade);
  const autoLabel = `${auto.getDate()} ${formatPacingTargetLabel(auto)}`;
  return (
    <>
      <label className="block font-medium">
        Konu bitirme tarihi
        <input
          className="input-premium"
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        />
      </label>
      {deadline ? (
        <button type="button" className={action} onClick={() => setDeadline("")}>
          Otomatik tarihe dön
        </button>
      ) : (
        <p role="status" className="text-sm font-medium text-indigo-700">
          {dateChanged ? "Kaydedince otomatik hedef" : "Otomatik hedef aktif"}: {autoLabel}
        </p>
      )}
      {student.track === "LGS" ? <>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primary disabled:opacity-50" disabled={!dateChanged}
            onClick={() => save({ deadline }, "Hedef tarihi kaydedildi.")}>
            Tarihi Kaydet
          </button>
          <p className="text-xs text-slate-600">Bu düğme yalnızca hedef tarihini kaydeder.</p>
        </div>
        <p className="border-t border-slate-200 pt-4">Altı LGS sınav dersi konu takibinde kalır. Okul ve seçmeli derslerdeki değişiklikler anında kaydedilir.</p>
        <LgsSubjectSettings student={student} onSave={changes => save(changes, "Dersler güncellendi.")} />
      </> : <>
        <p>
          Seçilen dersler ilerlemeyi, hız uyarılarını ve raporları belirler.
          Kaldırılan dersin kayıtları ve mevcut ödevleri korunur.
        </p>
        {Object.entries(courseOptions(grade, field)).map(([exam, courses]) => (
          <section key={exam} className={box}>
            <strong>{exam}</strong>
            <div className="grid gap-2 sm:grid-cols-2">
              {Object.keys(courses).map((c) => {
                const key = exam + "::" + c;
                return (
                  <label className="flex items-center gap-2" key={key}>
                    <input
                      type="checkbox"
                      checked={selected.includes(key)}
                      onChange={(e) =>
                        setSelected(
                          e.target.checked
                            ? [...selected, key]
                            : selected.filter((k) => k !== key),
                        )
                      }
                    />
                    {c}
                  </label>
                );
              })}
            </div>
          </section>
        ))}
        <div className="flex flex-wrap gap-2">
          <button
            className="btn-primary"
            disabled={!selected.length}
            onClick={() =>
              save(
                {
                  deadline,
                  courseKeys: selected.length === defaults.length &&
                    defaults.every((k) => selected.includes(k)) ? [] : selected,
                },
                "Dersler ve hedef kaydedildi.",
              )
            }
          >
            Dersleri ve Tarihi Kaydet
          </button>
          <button className={action} onClick={() => setSelected(defaults)}>
            Varsayılan dersleri seç
          </button>
        </div>
      </>}
    </>
  );
}

export default function StudentTools({
  student,
  meetingsOnly = false,
  disabled,
}: {
  student: Student;
  meetingsOnly?: boolean;
  disabled: boolean;
}) {
  const ask = useConfirm();
  const [tool, setTool] = useState<Tool | null>(null);
  const [busy, setBusy] = useState(false);
  const save: Save = async (changes, message) => {
    if (busy || disabled) return false;
    setBusy(true);
    try {
      await changeStudent(student, changes);
      toast.success(message);
      if (tool === "plan" && "deadline" in changes) setTool(null);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Kayıt başarısız.");
      return false;
    } finally {
      setBusy(false);
    }
  };
  const close = async () => {
    if (!busy) setTool(null);
  };
  if (meetingsOnly) return (
    <fieldset disabled={busy || disabled} className="space-y-4 text-sm text-slate-700 min-w-0">
      <Meetings student={student} save={save} />
    </fieldset>
  );
  return (
    <div className="card-premium p-3 print:hidden">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        {(Object.keys(tools) as Tool[]).map((key) => {
          const [label, Icon] = tools[key];
          return (
            <button
              key={key}
              disabled={disabled || busy}
              className={action + " flex items-center justify-center gap-2 max-md:min-h-11" + (key === "meetings" ? " max-md:hidden" : "")}
              onClick={() => setTool(key)}
            >
              <Icon className="shrink-0 text-base" />
              {label}
              {key === "meetings" && ` (${student.meetings?.length ?? 0})`}
            </button>
          );
        })}
        <button
          className="max-md:min-h-11 rounded-lg bg-emerald-50 text-emerald-800 px-3 py-2 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-emerald-100"
          disabled={busy || disabled}
          onClick={async () => {
            if (
              !(await ask("Excel dosyası özel görüşme notlarını da içerir. Öğretmen kopyası indirilsin mi?", "İndir"))
            )
              return;
            setBusy(true);
            try {
              (await import("@/utils/student-excel")).downloadStudent(student);
            } catch {
              toast.error("Excel dosyası oluşturulamadı.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <FiDownload /> Excel indir
        </button>
      </div>
      <AnimatedModal mobilePage
        isOpen={!!tool}
        onClose={close}
        className="bg-white w-full max-w-xl rounded-2xl max-h-[90dvh] overflow-y-auto p-5"
      >
        {tool && (
          <>
            <div className="flex items-center justify-between mb-4 gap-3">
              <h2 className="text-lg font-semibold">
                {tools[tool][0]} · {student.name}
              </h2>
              <button
                aria-label="Kapat"
                className="p-2"
                disabled={busy}
                onClick={close}
              >
                <FiX />
              </button>
            </div>
            <fieldset
              disabled={busy || disabled}
              className="space-y-4 text-sm text-slate-700 min-w-0"
            >
              {tool === "meetings" && (
                <Meetings student={student} save={save} />
              )}
              {tool === "plan" && <StudentPlanSettings student={student} save={save} />}
            </fieldset>
          </>
        )}
      </AnimatedModal>
    </div>
  );
}
