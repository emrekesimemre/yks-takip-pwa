const limit = 4_000_000;

export async function prepareScanFile(file: File): Promise<File> {
  if (!file.size) throw new Error("Boş dosya seçildi.");
  if (file.type === "application/pdf") {
    if (file.size > limit) throw new Error("PDF en fazla 4 MB olabilir.");
    return file;
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("JPG, PNG, WEBP veya PDF seçin.");
  }
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Fotoğraf okunamadı. Başka bir JPG, PNG veya WEBP seçin.");
  });
  const canvas = document.createElement("canvas");
  try {
    const scale = Math.min(1, 1600 / bitmap.width, 3200 / bitmap.height);
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Fotoğraf hazırlanamadı.");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const jpeg = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.8));
    if (!jpeg || jpeg.size > limit) throw new Error("Fotoğraf 4 MB altına indirilemedi. Karneyi kırpıp tekrar deneyin.");
    return new File([jpeg], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 0;
  }
}
