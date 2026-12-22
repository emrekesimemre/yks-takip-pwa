import jsPDF from "jspdf";
import { toPng } from "html-to-image";

// Only LGS reports opt into row-aware pagination. Measure the actual A4 clone
// after fonts load and capture each page separately to keep tall reports sharp.
async function renderFlow(pdf: jsPDF, paper: HTMLElement, flow: HTMLElement) {
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  const maxHeight = Math.floor(paper.offsetWidth * height / width);
  const blocks = Array.from(flow.children);
  flow.replaceChildren();
  let pages = 0;
  async function flush() {
    if (!flow.childElementCount) return;
    const png = await toPng(paper, { pixelRatio: 2, backgroundColor: "#fff", cacheBust: true });
    if (pages++) pdf.addPage();
    const scale = Math.min(width / paper.offsetWidth, height / paper.scrollHeight);
    pdf.addImage(png, "PNG", 0, 0, paper.offsetWidth * scale, paper.scrollHeight * scale, undefined, "FAST");
    flow.replaceChildren();
  }

  for (const block of blocks) {
    // A long school summary or homework list can span many pages. Repeat
    // its heading and keep at least one row with it on each page.
    const rows = block.hasAttribute("data-pdf-rows") ? Array.from(block.children).slice(1) : [];
    const heading = block.firstElementChild;
    if (rows.length && heading) block.replaceChildren(heading, rows[0]);
    flow.appendChild(block);
    if (paper.scrollHeight > maxHeight && flow.childElementCount > 1) {
      block.remove();
      await flush();
      flow.appendChild(block);
    }
    for (const row of rows.slice(1)) {
      block.appendChild(row);
      if (paper.scrollHeight <= maxHeight) continue;
      row.remove();
      await flush();
      block.replaceChildren(heading!, row);
      flow.appendChild(block);
    }
  }
  await flush();
}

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
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  try {
    await document.fonts.ready;
    const flow = paper.matches("[data-pdf-flow]") ? paper : paper.querySelector<HTMLElement>("[data-pdf-flow]");
    if (flow) await renderFlow(pdf, paper, flow);
    else await renderLegacyReport(pdf, paper);
  } finally {
    host.remove();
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

async function renderLegacyReport(pdf: jsPDF, paper: HTMLElement) {
  const imgData = await toPng(paper, {
    quality: 0.95,
    pixelRatio: Math.min(2, 15000 / Math.max(1, paper.scrollHeight)),
    backgroundColor: "#ffffff",
    cacheBust: true,
  });
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = (e) => reject(e);
    img.src = imgData;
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
