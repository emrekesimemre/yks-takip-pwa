"use client";

import FieldSelect from "@/components/ui/FieldSelect";

import { prepareScanFile } from "@/utils/scan-file";
import { useConfirm } from "@/components/ConfirmProvider";
import { useEffect, useRef, useState } from "react";
import { FiExternalLink, FiFileText } from "react-icons/fi";
import { toast } from "sonner";
import LgsExamForm from "@/components/LgsExamForm";
import type { LgsScan } from "@/lib/lgs-scan";
import type { Scan } from "@/lib/scan";
import type { MockExam, Student } from "@/store/useStudentStore";

import {
  getDenemeExamTypesForStudent,
  denemeCoursesByType,
} from "@/data/denemeCourses";
import {
  courseKey,
  incompleteTyt,
  count,
  duplicateExam,
  examError,
  labelKey,
  resolveTotals,
} from "@/utils/exam-checks";
import { calculateExamTotalNet } from "@/utils/deneme";
import { getStudentTopics } from "@/utils/curriculum";
import { findCurriculumMatch } from "@/utils/topicMatcher";
import AnimatedModal from "./ui/AnimatedModal";

type Props = {
  student: Student;
  onClose: () => void;
  onSave: (exam: MockExam, ids: string[]) => Promise<boolean>;
};
const action =
  "rounded-lg px-3 py-2 text-sm font-semibold text-indigo-800 bg-indigo-50 disabled:opacity-40";
const example: Scan = {
  studentName: "",
  examName: "Örnek TYT",
  date: "",
  examType: "TYT",
  courses: [{ courseName: "Türkçe", correct: 30, wrong: 6, empty: 4 }],
  topics: [
    {
      courseName: "Türkçe",
      topicName: "Sözcükte Anlam",
      questionCount: 4,
      correctCount: 2,
      wrongCount: 1,
      emptyCount: 1,
    },
  ],
};

const scanStages = [
  "Belge hazırlanıyor...",
  "Dersler ve D/Y/B sayıları okunuyor...",
  "Konu satırları kontrol ediliyor...",
];

type PreviewProps = {
  file: File;
  stage: number | null;
  onCancel: () => void;
  onRemove: () => void;
};

function Preview(props: PreviewProps) {
  const { file } = props;
  const [url, setUrl] = useState("");
  useEffect(() => {
    const src = URL.createObjectURL(file);
    const frame = requestAnimationFrame(() => setUrl(src));
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(src);
    };
  }, [file]);
  return url ? <ScanPreview {...props} url={url} /> : null;
}

export function ScanPreview({ file, url, stage, onCancel, onRemove }: PreviewProps & { url: string }) {
  const [zoom, setZoom] = useState(false);
  const pdf = file.type === "application/pdf";
  const details = <p className="break-all">{file.name} · {Math.ceil(file.size / 1000)} KB</p>;
  return (
    <div className="space-y-2">
      {!pdf && details}
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        {pdf ? (
          <div className="flex flex-col items-center gap-3 p-6 text-center font-medium">
            <FiFileText size={36} className="text-indigo-600" aria-hidden="true" />
            {details}
          </div>
        ) : (
          <div className="max-h-[55vh] overflow-auto lg:max-h-[70vh]">
            <button type="button" className="block" onClick={() => setZoom(!zoom)}
              aria-label="Yakınlaştır veya uzaklaştır">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt="Karne" src={url} className={zoom ? "max-w-none w-[1200px]" : "w-full"} />
            </button>
          </div>
        )}
        {stage !== null && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-2 text-indigo-600">
            <span className="absolute left-0 top-0 size-5 rounded-tl-md border-l-2 border-t-2" />
            <span className="absolute right-0 top-0 size-5 rounded-tr-md border-r-2 border-t-2" />
            <span className="absolute bottom-0 left-0 size-5 rounded-bl-md border-b-2 border-l-2" />
            <span className="absolute bottom-0 right-0 size-5 rounded-br-md border-b-2 border-r-2" />
            <div className="absolute inset-0 border-t-2 border-indigo-500/75 motion-safe:animate-[scan-line_2.4s_ease-in-out_infinite_alternate]" />
          </div>
        )}
      </div>
      {stage !== null && <p role="status" className="font-medium text-indigo-800">{scanStages[stage]}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <a className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold text-indigo-800 underline"
          href={url} target="_blank" rel="noopener noreferrer">
          <FiExternalLink aria-hidden="true" /> Belgeyi ayrı aç
        </a>
        {stage !== null ? (
          <button type="button" className={action} onClick={onCancel}>İptal</button>
        ) : (
          <button type="button" className={action} onClick={onRemove}>Dosyayı kaldır</button>
        )}
      </div>
    </div>
  );
}

function Review({
  scan,
  student,
  accept,
}: {
  scan: Scan;
  student: Student;
  accept: (exam: MockExam, plan: string[]) => void;
}) {
  const [checked, setChecked] = useState(false);
  const [data, setData] = useState(scan);
  const [links, setLinks] = useState<Record<number, string>>({});
  const [plan, setPlan] = useState<number[]>([]);
  const [weakOnly, setWeakOnly] = useState(false);
  const types = getDenemeExamTypesForStudent(student.grade, student.field);
  const type = types.some((t) => t.type === data.examType) ? data.examType : "";
  const options = getStudentTopics(
    student.grade,
    student.field,
    student.courseKeys,
  ).filter((t) => !["TYT", "AYT", "YDT"].includes(type) || type === t.exam);
  const reset = () => {
    setConfirmed(false);
    setChecked(false);
    setLinks({});
    setPlan([]);
  };
  const courses = data.courses
    .map((c) => ({ ...c, courseKey: courseKey(type, c.courseName) }))
    .filter((c) => count(c) !== 0);
  const topics = data.topics.map((t, i) => {
    const match =
      links[i] === undefined
        ? findCurriculumMatch(
            t.topicName,
            t.courseName,
            student.grade,
            student.field,
            type,
            student.courseKeys,
          )
        : options.find((o) => o.id === links[i]);
    return {
      ...t,
      courseKey: courseKey(type, t.courseName),
      matchedTopicId:
        match?.id ??
        "custom::" +
          t.courseName.replaceAll("::", "-") +
          "::" +
          t.topicName.replaceAll("::", "-"),
      matchedTopicTitle: match?.title ?? t.topicName,
    };
  });
  const exam = {
    id: "",
    name: data.examName.trim(),
    date: data.date,
    type,
    courses,
    topics,
  };
  const error = data.topics.some((t) => !t.courseName.trim())
    ? "Konu dersini seçin."
    : examError(exam);
  const duplicate = duplicateExam(exam, student.mockExams);
  const weak = topics.flatMap((t, i) =>
    t.wrongCount + t.emptyCount > 0 ? [i] : [],
  );
  const ids = [
    ...new Set(
      weak.filter((i) => plan.includes(i)).map((i) => topics[i].matchedTopicId),
    ),
  ].filter((key) => !student.weeklySelectedTopics.includes(key));
  const mismatch =
    !scan.studentName.trim() ||
    labelKey(student.name) !== labelKey(scan.studentName);
  const [confirmed, setConfirmed] = useState(false);
  const totals = resolveTotals(courses);
  const updateTopic = (i: number, values: Partial<Scan["topics"][number]>) => {
    setData({
      ...data,
      topics: data.topics.map((t, j) => (j === i ? { ...t, ...values } : t)),
    });
    if ("topicName" in values || "courseName" in values) {
      const copy = { ...links };
      delete copy[i];
      setLinks(copy);
    }
  };
  const number = (title: string, n: number, set: (n: number) => void) => (
    <label className="min-w-0">
      {title}
      <input
        className="input-premium"
        type="number"
        min={0}
        max={200}
        value={Number.isFinite(n) ? n : ""}
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </label>
  );
  return (
    <div
      className="space-y-4 text-sm"
      onInput={(e) => {
        if (
          !(
            e.target instanceof HTMLInputElement && e.target.type === "checkbox"
          )
        )
          setConfirmed(false);
      }}
    >
      <div className="rounded-xl bg-slate-50 p-3 space-y-2">
        <p>
          Karnedeki isim · {scan.studentName || "Okunamadı"} ·{" "}
          {scan.examType || "Tür belirsiz"}
        </p>
        <p className="font-semibold">
          Kaydedilecek öğrenci · {student.name} · {student.grade} ·{" "}
          {student._id?.slice(-5)}
        </p>
        {mismatch && (
          <label className="block text-amber-900">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
            />{" "}
            İsim eşleşmesi belirsiz. Karne ile seçili öğrenciyi karşılaştırdım.
          </label>
        )}
      </div>
      <label className="block">
        Deneme adı
        <input
          className="input-premium"
          maxLength={120}
          value={data.examName}
          onChange={(e) => setData({ ...data, examName: e.target.value })}
        />
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        <label>
          Tür
          <FieldSelect
            label="Tür"
            className="input-premium"
            value={type}
            onChange={(value) => {
              setData({ ...data, examType: value });
              reset();
            }}
            options={[
              { value: "", label: "Türü doğrula" },
              ...types.map(t => ({ value: t.type, label: t.label })),
            ]}
          />
        </label>
        <label>
          Tarih
          <input
            className="input-premium"
            type="date"
            value={data.date}
            onChange={(e) => setData({ ...data, date: e.target.value })}
          />
        </label>
      </div>
      <datalist id="exam-lessons">
        {denemeCoursesByType[type]?.map((c) => (
          <option key={c.key} value={c.name} />
        ))}
      </datalist>
      <h3 className="font-bold">
        Dersler ·{" "}
        {error ? "Kontrol gerekli" : calculateExamTotalNet(exam) + " net"}
      </h3>
      {incompleteTyt(type, courses) && <p role="status" className="text-amber-800">{incompleteTyt(type, courses)}</p>}
      {totals.rows.length < courses.length && (
        <p>Özet ve alt dersler birlikte okundu. Toplam bir kez sayılır.</p>
      )}
      {data.courses.map((c, i) => {
        const edit = (values: Partial<typeof c>) =>
          setData({
            ...data,
            courses: data.courses.map((v, j) =>
              j === i ? { ...v, ...values } : v,
            ),
          });
        return (
          <div
            key={i}
            className="rounded-xl border border-slate-200 p-3 space-y-2"
          >
            <div className="flex gap-2">
              <input
                aria-label="Ders"
                list="exam-lessons"
                className="input-premium"
                maxLength={80}
                value={c.courseName}
                onChange={(e) => edit({ courseName: e.target.value })}
              />
              <button
                className={action}
                onClick={() =>
                  setData({
                    ...data,
                    courses: data.courses.filter((_, j) => j !== i),
                  })
                }
              >
                Kaldır
              </button>
            </div>
            {courseKey(type, c.courseName).startsWith("UNMAPPED") && (
              <p className="text-amber-800">
                Ders eşleşmedi. Adı ve sınav türünü kontrol edin.
              </p>
            )}
            <div className="grid grid-cols-3 gap-2">
              {number("Doğru", c.correct, (correct) => edit({ correct }))}
              {number("Yanlış", c.wrong, (wrong) => edit({ wrong }))}
              {number("Boş", c.empty, (empty) => edit({ empty }))}
            </div>
          </div>
        );
      })}
      <button
        className={action}
        onClick={() =>
          setData({
            ...data,
            courses: [
              ...data.courses,
              { courseName: "", correct: 0, wrong: 0, empty: 0 },
            ],
          })
        }
      >
        + Ders
      </button>
      <h3 className="font-bold">
        Konular ({topics.length}) · {weak.length} eksik
      </h3>
      <p>
        Tüm satırlar denemeye kaydedilir. Ödev için işaretlediğiniz yanlış ve
        boş konular plana eklenir.
      </p>
      <div className="flex gap-2 flex-wrap">
        <button className={action} onClick={() => setWeakOnly(!weakOnly)}>
          {weakOnly ? "Tümünü göster" : "Yanlış ve boşları göster"}
        </button>
        <button className={action} onClick={() => setPlan(weak)}>
          Eksikleri plana seç
        </button>
        <button className={action} onClick={() => setPlan([])}>
          Seçimi temizle
        </button>
      </div>
      <p className="text-xs text-slate-600">
        Eşleşmeyi değiştirmek için listeden seçim yapın. Özgün adı korumak için
        “Özgün adı kullan” düğmesini seçin.
      </p>
      <datalist id="exam-matches">
        {options.map((o) => (
          <option
            key={o.id}
            value={o.exam + " · " + o.course + " · " + o.title}
          />
        ))}
      </datalist>
      {topics.map((t, i) =>
        weakOnly && !weak.includes(i) ? null : (
          <div
            key={i}
            className="border border-slate-200 p-3 rounded-xl space-y-2"
          >
            <input
              list="exam-lessons"
              aria-label="Konu dersi"
              maxLength={80}
              className="input-premium"
              value={t.courseName}
              onChange={(e) => updateTopic(i, { courseName: e.target.value })}
            />
            <input
              aria-label="Konu"
              maxLength={200}
              className="input-premium"
              value={t.topicName}
              onChange={(e) => updateTopic(i, { topicName: e.target.value })}
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {number("Soru", t.questionCount, (questionCount) =>
                updateTopic(i, { questionCount }),
              )}
              {number("Doğru", t.correctCount, (correctCount) =>
                updateTopic(i, { correctCount }),
              )}
              {number("Yanlış", t.wrongCount, (wrongCount) =>
                updateTopic(i, { wrongCount }),
              )}
              {number("Boş", t.emptyCount, (emptyCount) =>
                updateTopic(i, { emptyCount }),
              )}
            </div>
            <p
              className={
                t.matchedTopicId.startsWith("custom::")
                  ? "text-amber-800"
                  : "text-emerald-800"
              }
            >
              {t.matchedTopicId.startsWith("custom::")
                ? "Özgün ad korunacak"
                : "Eşleşti · " + t.matchedTopicTitle}
            </p>
            <button
              className="text-xs text-indigo-700"
              onClick={() => setLinks({ ...links, [i]: "" })}
            >
              Özgün adı kullan
            </button>
            <input
              key={t.matchedTopicId}
              aria-label="Müfredat eşleşmesi"
              placeholder="Müfredatta ara ve listeden seç"
              className="input-premium"
              list="exam-matches"
              onChange={(e) => {
                const option = options.find(
                  (o) =>
                    o.exam + " · " + o.course + " · " + o.title ===
                    e.target.value,
                );
                if (option) setLinks({ ...links, [i]: option.id });
              }}
            />
            <div className="flex justify-between items-center">
              {weak.includes(i) && (
                <label>
                  <input
                    type="checkbox"
                    checked={plan.includes(i)}
                    onChange={(e) =>
                      setPlan(
                        e.target.checked
                          ? [...plan, i]
                          : plan.filter((j) => j !== i),
                      )
                    }
                  />{" "}
                  Ödev ver
                </label>
              )}
              <button
                className={action}
                onClick={() => {
                  setData({
                    ...data,
                    topics: data.topics.filter((_, j) => i !== j),
                  });
                  setLinks(
                    Object.fromEntries(
                      Object.entries(links)
                        .filter(([k]) => +k !== i)
                        .map(([k, v]) => [+k > i ? +k - 1 : +k, v]),
                    ),
                  );
                  setPlan(
                    plan.filter((j) => j !== i).map((j) => (j > i ? j - 1 : j)),
                  );
                }}
              >
                Satırı sil
              </button>
            </div>
          </div>
        ),
      )}
      <button
        className={action}
        onClick={() => {
          setWeakOnly(false);
          setData({
            ...data,
            topics: [
              ...data.topics,
              {
                courseName: "",
                topicName: "",
                questionCount: 1,
                wrongCount: 1,
                correctCount: 0,
                emptyCount: 0,
              },
            ],
          });
        }}
      >
        + Konu
      </button>
      {error || duplicate ? (
        <p role="alert" className="text-red-700">
          {error || "Aynı gün ve türde bu deneme veya sonuçlar zaten var."}
        </p>
      ) : (
        <>
          <label className="block">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />{" "}
            Ders ve konu sayılarını belgeyle karşılaştırdım.
          </label>
          <button
            disabled={(!checked && mismatch) || !confirmed}
            className="btn-primary"
            onClick={() =>
              accept(
                { ...exam, courses: totals.rows, id: crypto.randomUUID() },
                ids,
              )
            }
          >
            Kaydet · {ids.length} ödev
          </button>
        </>
      )}
    </div>
  );
}

export function ScanError({ error, warnings = [] }: { error: string; warnings?: string[] }) {
  const alert = useRef<HTMLDivElement>(null);
  useEffect(() => {
    alert.current?.scrollIntoView({ block: "nearest" });
  }, [error]);
  return (
    <div ref={alert} role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-red-900">
      <p className="font-semibold">{error}</p>
      {[...new Set(warnings)].filter(w => w && w !== error).map(w => <p key={w}>{w}</p>)}
    </div>
  );
}

export default function UploadMockExamModal({
  student,
  onClose,
  onSave,
}: Props) {
  const ask = useConfirm();
  const [preparing, setPreparing] = useState(false);
  async function selectFile(input: HTMLInputElement) {
    const selected = input.files?.[0];
    input.value = "";
    if (!selected) return;
    setScanError(null);
    setPreparing(true);
    setFile(null);
    try {
      setFile(await prepareScanFile(selected));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Dosya hazırlanamadı.");
    } finally {
      setPreparing(false);
    }
  }
  const [file, setFile] = useState<File | null>(null);
  const [scan, setScan] = useState<Scan | LgsScan | null>(null);
  const [scanError, setScanError] = useState<{ error: string; warnings?: string[] } | null>(null);
  const [consent, setConsent] = useState(false);
  const [stage, setStage] = useState<number | null>(null);
  const busy = stage !== null;
  useEffect(() => {
    if (stage === null || stage >= scanStages.length - 1) return;
    const timer = window.setTimeout(() => setStage(stage + 1), 3000);
    return () => window.clearTimeout(timer);
  }, [stage]);
  const [saving, setSaving] = useState(false);
  const [showDocument, setShowDocument] = useState(false);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => {
    try {
      localStorage.removeItem("GEMINI_API_KEY");
    } catch {
      /* storage unavailable */
    }
    return () => abort.current?.abort();
  }, []);
  const close = async () => {
    if (
      saving ||
      (scan &&
        !(await ask("Kaydedilmemiş inceleme kapatılsın mı?", "Kapat", true)))
    )
      return;
    abort.current?.abort();
    onClose();
  };
  async function read() {
    if (!file || busy || !consent || !student._id) return;
    const controller = new AbortController();
    abort.current = controller;
    setStage(0);
    setScanError(null);
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("studentId", student._id);
      body.set("free", "true");
      const res = await fetch("/api/mock-exams/parse", {
        method: "POST",
        body,
        signal: controller.signal,
      });
      const data = await res.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (!res.ok) {
        const fallback = res.status === 504 ? "Tarama zaman aşımına uğradı. Lütfen tekrar deneyin."
          : "Tarama tamamlanamadı. Lütfen tekrar deneyin.";
        setScanError({ error: data?.error || fallback, warnings: data?.warnings });
        return;
      }
      if (!data) setScanError({ error: "Tarama yanıtı okunamadı. Lütfen tekrar deneyin." });
      else if (Boolean(data.lgs) !== (student.track === "LGS"))
        setScanError({ error: "Öğrenci profili değişti. Sayfayı yenileyin." });
      else setScan(data);
    } catch {
      if (!controller.signal.aborted)
        setScanError({ error: "Tarama sunucusuna ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin." });
    } finally {
      setStage(null);
    }
  }
  async function accept(exam: MockExam, plan: string[]) {
    const warning = incompleteTyt(exam.type, exam.courses);
    if (warning && !await ask(warning + " Yine de kaydedilsin mi?", "Eksik kaydet")) return;
    setSaving(true);
    try {
      if (await onSave(exam, plan)) {
        toast.success("Deneme kaydedildi.");
        onClose();
      }
    } finally {
      setSaving(false);
    }
  }
  return (
    <AnimatedModal mobilePage
      isOpen
      onClose={close}
      className="bg-white w-full max-w-6xl rounded-2xl p-4 sm:p-6 max-h-[92dvh] overflow-auto text-slate-800"
    >
      <div className="flex justify-between items-center gap-3 mb-4">
        <h2 className="text-lg font-bold">Karne tara · {student.name}</h2>
        <button className={action} onClick={close}>
          Kapat
        </button>
      </div>
      <fieldset disabled={saving} className="space-y-4 min-w-0 text-sm">
        {!scan && (
          <>
            <fieldset disabled={busy || preparing} className="space-y-3">
              {!file && <p className="text-slate-600">Tek bir karne seçin. Öğrencinin kişisel bilgilerini önceden kapatın.</p>}
              {!file && <div className="grid gap-3">
                {([
                  ["Kamerayla çek", "image/*", true],
                  ["Fotoğraf seç", "image/jpeg,image/png,image/webp", false],
                  ["PDF seç", "application/pdf", false],
                ] as const).map(([label, accept, camera]) => (
                  <label key={label} className={`relative flex min-h-12 items-center justify-center rounded-xl font-semibold focus-within:ring-2 ${camera ? "bg-indigo-600 text-white md:hidden" : "bg-indigo-50 text-indigo-800"}`}>
                    {label}
                    <input type="file" accept={accept} capture={camera ? "environment" : undefined}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      onChange={e => void selectFile(e.currentTarget)} />
                  </label>
                ))}
              </div>}
              {file && <>
                <p className="rounded-xl bg-amber-50 p-3">
                  Tarama, seçili dosyayı Google Gemini’ye gönderir ve bir istek kullanır.
                  Ücretsiz katmanda veriler ürün geliştirmede kullanılabilir. Kişisel bilgileri kapatın.
                </p>
              <label className="block">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />{" "}
                Belgeyi Google Gemini ile paylaşmayı onaylıyorum.
              </label>
              </>}
              <p role="status" className="text-xs text-slate-600">
                {preparing ? "Fotoğraf hazırlanıyor…" : "JPG, PNG ve WEBP fotoğraflar yüklemeden önce sıkıştırılır. PDF en fazla 4 MB olabilir."}
              </p>
              {process.env.NODE_ENV === "development" && !file && student.track !== "LGS" && (
                <button className={action} onClick={() => setScan(example)}>
                  Örnek karneyle dene
                </button>
              )}
            </fieldset>
          </>
        )}
        {scan && file && (
          <div className="sticky top-0 z-10 flex gap-2 bg-white py-2 lg:hidden">
            <button
              className={action}
              aria-pressed={showDocument}
              onClick={() => setShowDocument(true)}
            >
              Karne
            </button>
            <button
              className={action}
              aria-pressed={!showDocument}
              onClick={() => setShowDocument(false)}
            >
              Sonuçlar
            </button>
          </div>
        )}
        <div className={file ? "grid gap-5 lg:grid-cols-2 items-start" : ""}>
          {file && (
            <div
              className={
                (scan && !showDocument ? "hidden lg:block " : "") +
                "lg:sticky lg:top-0 min-w-0 space-y-2"
              }
            >
              <Preview key={file.name + file.lastModified} file={file} stage={stage}
                onCancel={() => abort.current?.abort()}
                onRemove={async () => {
                  if (scan && !await ask("Bu inceleme kaldırılsın mı?", "Kaldır", true)) return;
                  setShowDocument(false);
                  setScan(null);
                  setScanError(null);
                  setConsent(false);
                  setFile(null);
                }} />
              {scanError && <ScanError {...scanError} />}
              {!busy && !scan && (
                <button
                  className="btn-primary"
                  disabled={!consent || !student._id}
                  onClick={read}
                >
                  Bu karneyi tara
                </button>
              )}
            </div>
          )}
          {scan && (
            <div
              className={showDocument ? "hidden lg:block min-w-0" : "min-w-0"}
            >
              {"lgs" in scan ? (
                <LgsExamForm scan={scan} student={student} onClose={onClose}
                  onSave={async exam => {
                    setSaving(true);
                    try { return await onSave(exam, []); }
                    finally { setSaving(false); }
                  }} />
              ) : <Review scan={scan} student={student} accept={accept} />}
            </div>
          )}
        </div>
      </fieldset>
    </AnimatedModal>
  );
}
