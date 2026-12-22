"use client";

import {
  examTemplates, resolveStudentProfile, validStudentProfile,
  type ForeignLanguage, type SchoolType, type StudentProfile, type Track,
} from "@/data/examTemplates";
import FieldSelect from "@/components/ui/FieldSelect";

import { showFormError } from "@/utils/form-toast";
import { useConfirm } from "@/components/ConfirmProvider";
import { changeStudent } from "@/utils/student-saves";

import AnimatedModal from "@/components/ui/AnimatedModal";
import {
  useStudentStore,
  type GradeLevel,
  type Student,
  type StudentField,
} from "@/store/useStudentStore";
import { useState } from "react";
import { FiX } from "react-icons/fi";
import { toast } from "sonner";

function toStoreStudent(data: Student): Student {
  return {
    ...data,
    _id: data._id != null ? String(data._id) : undefined,
    name: data.name,
    grade: data.grade ?? "12",
    field: data.field ?? "",
    target: data.target ?? "",
    parentEmail: data.parentEmail ?? "",
    reportToken: data.reportToken,
    notes: data.notes ?? "",
    topics: Array.isArray(data.topics) ? data.topics : [],
    weeklySelectedTopics: Array.isArray(data.weeklySelectedTopics)
      ? data.weeklySelectedTopics
      : [],
    solvedQuestionsByCourse: data.solvedQuestionsByCourse ?? {},
    solvedQuestionsByTopic: data.solvedQuestionsByTopic ?? {},
    weeklySolvedQuestionsByCourse: data.weeklySolvedQuestionsByCourse ?? {},
    weeklySolvedQuestionsByTopic: data.weeklySolvedQuestionsByTopic ?? {},
    mockExams: Array.isArray(data.mockExams) ? data.mockExams : [],
  };
}

type StudentFormProps = {
  isEditMode: boolean;
  editingStudent: Student | null;
  initialName: string;
  initialGrade?: GradeLevel;
  initialField?: StudentField;
  initialTarget: string;
  initialParentEmail: string;
  initialNotes: string;
  onClose: () => void;
};

function StudentForm({
  isEditMode,
  editingStudent,
  initialName,
  initialGrade = "12",
  initialField = "",
  initialTarget,
  initialParentEmail,
  initialNotes,
  onClose,
}: StudentFormProps) {
  const { addStudent } = useStudentStore();
  const ask = useConfirm();
  const original = resolveStudentProfile(editingStudent ?? {});
  const [profile, setProfile] = useState<Required<StudentProfile>>(original);
  const isLgs = profile.track === "LGS";
  function selectTrack(track: Track) {
    if (track === profile.track) return;
    const template = examTemplates[track];
    setProfile(track === original.track ? original : resolveStudentProfile({ track }));
    setGrade(track === original.track ? initialGrade : template.defaultGrade);
    setField(track === original.track ? initialField : "");
  }
  const [name, setName] = useState(initialName);
  const [grade, setGrade] = useState<GradeLevel>(initialGrade);
  const [field, setField] = useState<StudentField>(initialField);
  const [target, setTarget] = useState(initialTarget);
  const [parentEmail, setParentEmail] = useState(initialParentEmail);
  const [notes, setNotes] = useState(initialNotes);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (!validStudentProfile({ ...profile, grade })) {
      toast.error("Sınıf ve okul türünü kontrol edin.");
      return;
    }

    setIsSubmitting(true);
    const effectiveField =
      isLgs || grade === "9" || grade === "10" ? "" : field || (isEditMode ? "" : "sayisal");
    try {
      if (isEditMode && editingStudent?._id) {
        if (profile.track !== original.track) {
          if (!await ask(`${original.track} kaydını ${profile.track} olarak değiştirmek istiyor musunuz? Önceki denemeler ve konu ilerlemesi korunur. Yeni profilde yalnızca ilgili kayıtlar görünür ve ders seçimi varsayılana döner.`, "Sınavı değiştir")) return;
        } else if (grade !== initialGrade && !(await ask("Sınıf değişince ders seçimi varsayılana döner. Önceki çalışmalar korunur. Devam edilsin mi?", "Devam et"))) return;
        await changeStudent(editingStudent, {
          ...profile, name: name.trim(), grade, field: effectiveField, target: target.trim(),
          parentEmail: parentEmail.trim(), notes: notes.trim(),
        });
        toast.success("Öğrenci güncellendi.");
      } else {
        const res = await fetch("/api/students", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...profile, name: name.trim(),
            grade,
            field: effectiveField,
            target: target.trim(),
            parentEmail: parentEmail.trim(),
            notes: notes.trim(),
          }),
        });

        const savedStudent = (await res.json()) as Student & { error?: string };
        if (!res.ok) throw new Error(savedStudent.error || "Kayıt başarısız");
        addStudent(toStoreStudent(savedStudent));
        toast.success("Öğrenci eklendi.");
      }

      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Bir hata oluştu, lütfen tekrar deneyin.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitLabel = isSubmitting
    ? isEditMode
      ? "Güncelleniyor..."
      : "Kaydediliyor..."
    : isEditMode
      ? "Güncelle"
      : "Kaydet";

  return (
    <>
      <form onInvalidCapture={showFormError} onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Öğrenci Adı Soyadı
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-premium"
            placeholder="Örn: Ahmet Yılmaz"
            required
            autoFocus
          />
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm font-semibold text-slate-700">
          <div>Sınav
            <FieldSelect label="Sınav" className="input-premium mt-1.5" value={profile.track}
              onChange={value => selectTrack(value as Track)}
              options={[{ value: "YKS", label: "YKS" }, { value: "LGS", label: "LGS · 8. Sınıf" }]} />
          </div>
          <div>Okul türü
            <FieldSelect label="Okul türü" className="input-premium mt-1.5" value={profile.schoolType}
              onChange={value => setProfile({ ...profile, schoolType: value as SchoolType })}
              options={examTemplates[profile.track].schoolTypes.map(value => ({
                value, label: { IHL: "İHL", LISE: "Lise", GENEL_ORTAOKUL: "Genel Ortaokul", IHO: "İHO" }[value],
              }))} />
          </div>
        </div>
        {isLgs ? (
          <div className="space-y-3 text-sm text-slate-700">
            <div className="font-semibold">Yabancı dil
              <FieldSelect label="Yabancı dil" className="input-premium mt-1.5" value={profile.foreignLanguage}
                onChange={value => setProfile({ ...profile, foreignLanguage: value as ForeignLanguage })}
                options={[{ value: "EN", label: "İngilizce" }, { value: "DE", label: "Almanca" }, { value: "FR", label: "Fransızca" }]} />
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={profile.isReligiousExempt}
                onChange={event => setProfile({ ...profile, isReligiousExempt: event.target.checked })} />
              Din Kültürü ve Ahlak Bilgisi dersinden muaf
            </label>
            {isEditMode && <p className="text-xs">Muafiyet değişikliği yeni denemelere uygulanır.</p>}
          </div>
        ) : (
        <div
          className={`grid grid-cols-1 ${
            grade === "11" || grade === "12" || grade === "mezun"
              ? "sm:grid-cols-2"
              : ""
          } gap-3`}
        >
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Sınıf Düzeyi
            </label>
            <FieldSelect
              label="Sınıf Düzeyi"
              value={grade}
              onChange={(value) => {
                const nextGrade = value as GradeLevel;
                setGrade(nextGrade);
                if (nextGrade === "9" || nextGrade === "10") {
                  setField("");
                } else if (!field || field === "genel") {
                  setField("sayisal");
                }
              }}
              className="input-premium"
              options={[
                { value: "9", label: "9. Sınıf" },
                { value: "10", label: "10. Sınıf" },
                { value: "11", label: "11. Sınıf" },
                { value: "12", label: "12. Sınıf (YKS)" },
                { value: "mezun", label: "Mezun (YKS)" },
              ]}
            />
          </div>

          {(grade === "11" || grade === "12" || grade === "mezun") && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Alan
              </label>
              <FieldSelect
                label="Alan"
                value={field || (isEditMode ? "" : "sayisal")}
                onChange={(value) => setField(value as StudentField)}
                className="input-premium"
                options={[
                  ...(isEditMode && !initialField ? [{ value: "", label: "Alan belirtilmemiş" }] : []),
                  { value: "sayisal", label: "Sayısal (MF)" },
                  { value: "genel", label: "Genel" },
                  { value: "esit-agirlik", label: "Eşit Ağırlık (TM)" },
                  { value: "sozel", label: "Sözel (TS)" },
                  { value: "dil", label: "Yabancı Dil (DİL)" },
                ]}
              />
            </div>
          )}
        </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Hedef
          </label>
          <input
            type="text"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="input-premium"
            placeholder={
              isLgs ? "Örn: Fen Lisesi" : grade === "9" || grade === "10"
                ? "Örn: Yıl Sonu 90+ Ortalama"
                : "Örn: İTÜ Bilgisayar Mühendisliği"
            }
          />
        </div>

        <div>
          <label
            htmlFor="parent-email"
            className="block text-sm font-semibold text-slate-700 mb-1.5"
          >
            Veli e-postası (Opsiyonel)
          </label>
          <input
            id="parent-email"
            type="email"
            value={parentEmail}
            onChange={(e) => setParentEmail(e.target.value)}
            className="input-premium"
            placeholder="ornek@gmail.com"
          />
        </div>

        <div>
          <label
            htmlFor="student-notes"
            className="block text-sm font-semibold text-slate-700 mb-1.5"
          >
            Notlar
          </label>
          <textarea
            id="student-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="input-premium min-h-[96px] resize-y"
            placeholder="Örn: Matematikte zorlanıyor, veli ile görüşüldü"
            maxLength={1000}
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 max-md:sticky max-md:bottom-0 max-md:bg-white max-md:pb-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="btn-secondary"
          >
            İptal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary disabled:opacity-60"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </>
  );
}

export default function AddStudentModal() {
  const { isAddModalOpen, editingStudent, setAddModalOpen, setEditingStudent } =
    useStudentStore();

  const isEditMode = editingStudent !== null;
  const isOpen = isAddModalOpen || isEditMode;

  const handleClose = () => {
    setAddModalOpen(false);
    setEditingStudent(null);
  };

  const formKey = isEditMode ? `edit-${editingStudent._id}` : "add";

  return (
    <AnimatedModal mobilePage
      isOpen={isOpen}
      onClose={handleClose}
      className="bg-white rounded-2xl w-full max-w-md shadow-2xl max-h-[92dvh] overflow-y-auto"
    >
      <div className="h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {isEditMode ? "Öğrenciyi Düzenle" : "Yeni Öğrenci Ekle"}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {isEditMode
                ? "Öğrenci bilgilerini güncelleyin"
                : "Öğrenci bilgilerini girin"}
            </p>
          </div>
          <button
            onClick={handleClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <FiX className="text-xl" />
          </button>
        </div>

        {isOpen && (
          <StudentForm
            key={formKey}
            isEditMode={isEditMode}
            editingStudent={editingStudent}
            initialName={isEditMode ? editingStudent.name : ""}
            initialGrade={isEditMode ? (editingStudent.grade ?? "12") : "12"}
            initialField={isEditMode ? (editingStudent.field ?? "") : ""}
            initialTarget={isEditMode ? (editingStudent.target ?? "") : ""}
            initialParentEmail={
              isEditMode ? (editingStudent.parentEmail ?? "") : ""
            }
            initialNotes={isEditMode ? (editingStudent.notes ?? "") : ""}
            onClose={handleClose}
          />
        )}
      </div>
    </AnimatedModal>
  );
}
