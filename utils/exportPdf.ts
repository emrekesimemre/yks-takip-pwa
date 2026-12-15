import jsPDF from "jspdf";
import { toPng } from "html-to-image";

export async function generateReportPdfBlob(
  element: HTMLElement,
  studentName: string,
  suffix = "Gelisim_Raporu",
): Promise<{ blob: Blob; file: File }> {
  // html-to-image uses native browser rendering via SVG foreignObject,
  // which natively supports Tailwind v4 modern color formats (oklch, lab, color-mix)
  // Lay out the export at A4 width without changing the visible mobile view.
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-10000px;top:0;width:794px;pointer-events:none";
  host.setAttribute("aria-hidden", "true");
  const paper = element.cloneNode(true) as HTMLElement;
  paper.classList.add("pdf-paper");
  host.appendChild(paper);
  document.body.appendChild(host);
  let imgData: string;
  try {
    await document.fonts.ready;
    imgData = await toPng(paper, {
      quality: 0.95,
      pixelRatio: Math.min(2, 15000 / Math.max(1, paper.scrollHeight)),
      backgroundColor: "#ffffff",
      cacheBust: true,
    });
  } finally {
    host.remove();
  }

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = (e) => reject(e);
    img.src = imgData;
  });

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pdfWidth = pdf.internal.pageSize.getWidth(); // 210mm
  const pdfHeight = pdf.internal.pageSize.getHeight(); // 297mm

  const imgWidth = pdfWidth;
  const imgHeight = (img.naturalHeight * imgWidth) / img.naturalWidth;

  let heightLeft = imgHeight;
  let position = 0;

  // Add first page
  pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight, undefined, "FAST");
  heightLeft -= pdfHeight;

  // Add overflow pages if report is long
  while (heightLeft > 0) {
    position = heightLeft - imgHeight;
    pdf.addPage();
    pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight, undefined, "FAST");
    heightLeft -= pdfHeight;
  }

  const safeName = studentName
    .replace(/[^a-zA-Z0-9çÇğĞıİöÖşŞüÜ\s_-]/g, "")
    .trim()
    .replace(/\s+/g, "_");
  const fileName = `${safeName || "Ogrenci"}_${suffix}.pdf`;

  const blob = pdf.output("blob");
  const file = new File([blob], fileName, { type: "application/pdf" });

  return { blob, file };
}

export function downloadPdfBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

type PdfAction = "print" | "save" | "share";
type PdfBridge = {
  getPlatform?: () => string;
  Plugins?: {
    MentorPdf?: {
      exportPdf(options: {
        action: PdfAction;
        data: string;
        name: string;
      }): Promise<{ cancelled?: boolean } | undefined>;
    };
  };
};

function capacitor() {
  return (window as Window & { Capacitor?: PdfBridge }).Capacitor;
}

export function isAndroidApp() {
  return capacitor()?.getPlatform?.() === "android";
}

export async function androidPdf(file: File, action: PdfAction) {
  const plugin = capacitor()?.Plugins?.MentorPdf;
  if (!plugin) throw new Error("Android paketini güncelleyin.");
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  const result = await plugin.exportPdf({ action, data, name: file.name });
  if (result?.cancelled) throw new DOMException("İptal edildi.", "AbortError");
}

export function pdfCancelled(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}
