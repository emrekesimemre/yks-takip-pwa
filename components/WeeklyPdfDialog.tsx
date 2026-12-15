"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import type { Student } from "@/store/useStudentStore";
import {
  androidPdf,
  downloadPdfBlob,
  generateReportPdfBlob,
  isAndroidApp,
  pdfCancelled,
} from "@/utils/exportPdf";
import AnimatedModal from "./ui/AnimatedModal";
import WeeklyPlanPrintView from "./WeeklyPlanPrintView";

export default function WeeklyPdfDialog({
  student,
  onClose,
  onPrint,
}: {
  student: Student;
  onClose: () => void;
  onPrint: () => void;
}) {
  const preview = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  async function run(action: "save" | "share" | "print") {
    if (!preview.current || busy) return;
    if (action === "print" && !isAndroidApp()) return onPrint();
    setBusy(true);
    try {
      const { file, blob } = await generateReportPdfBlob(
        preview.current,
        student.name,
        "Haftalik_Program",
      );
      if (isAndroidApp()) await androidPdf(file, action);
      else if (action === "share" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Haftalık program" });
      } else {
        downloadPdfBlob(blob, file.name);
        if (action === "share") toast.info("PDF indirildi. Dosyayı mesajınıza ekleyebilirsiniz.");
      }
      if (action === "save") toast.success("PDF kaydedildi.");
    } catch (error) {
      if (!pdfCancelled(error)) toast.error("PDF işlemi tamamlanamadı. Tekrar deneyin.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AnimatedModal
      mobilePage
      isOpen
      onClose={busy ? undefined : onClose}
      className="w-full max-w-3xl max-h-[90dvh] overflow-auto bg-white rounded-xl"
    >
      <div className="sticky top-0 bg-white border-b p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Program önizlemesi</h2>
          <button disabled={busy} onClick={onClose} className="p-2 text-blue-700">
            Kapat
          </button>
        </div>
        <fieldset disabled={busy} className="grid grid-cols-3 gap-2 text-sm font-semibold">
          <button onClick={() => run("save")} className="min-h-12 rounded-xl bg-blue-700 text-white">
            PDF kaydet
          </button>
          <button onClick={() => run("share")} className="rounded-xl bg-teal-50 text-teal-800">
            Paylaş
          </button>
          <button onClick={() => run("print")} className="rounded-xl bg-slate-100">
            Yazdır
          </button>
        </fieldset>
        {busy && <p role="status">PDF hazırlanıyor…</p>}
      </div>
      <div ref={preview}>
        <WeeklyPlanPrintView {...student} studentName={student.name} preview />
      </div>
    </AnimatedModal>
  );
}
