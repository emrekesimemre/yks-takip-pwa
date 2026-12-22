import test from "node:test";
import assert from "node:assert/strict";
import { prepareScanFile } from "../utils/scan-file.ts";

test("PDFs pass through unchanged and the API size limit still applies", async () => {
  const pdf = new File(["sample"], "scan.pdf", { type: "application/pdf" });
  assert.equal(await prepareScanFile(pdf), pdf);
  await assert.rejects(prepareScanFile(new File([new Uint8Array(4_000_001)], "scan.pdf",
    { type: pdf.type })), /4 MB/);
  await assert.rejects(prepareScanFile(new File(["html"], "scan.png", { type: "text/html" })), /JPG/);
});

test("large images are scaled before the size check and temporary resources are released", async t => {
  const bitmap = { width: 4000, height: 3000, close: t.mock.fn() };
  const canvas = {
    getContext: () => ({ fillRect() {}, drawImage() {} }),
    toBlob(done, type, quality) {
      assert.equal(this.width, 1600);
      assert.equal(this.height, 1200);
      assert.equal(type, "image/jpeg");
      assert.equal(quality, 0.8);
      done(new Blob(["jpeg"], { type }));
    },
  };
  globalThis.createImageBitmap = async () => bitmap;
  globalThis.document = { createElement: () => canvas };
  t.after(() => {
    delete globalThis.createImageBitmap;
    delete globalThis.document;
  });
  const input = new File([new Uint8Array(6_000_000)], "karne.png", { type: "image/png" });
  const output = await prepareScanFile(input);
  assert.equal(output.name, "karne.jpg");
  assert.equal(output.type, "image/jpeg");
  assert.equal(canvas.width, 0);
  assert.equal(bitmap.close.mock.callCount(), 1);
  const webp = await prepareScanFile(new File(["sample"], "karne.webp", { type: "image/webp" }));
  assert.equal(webp.type, "image/jpeg");
  assert.equal(webp.name, "karne.jpg");
});

test("PDF card and image preview render all three scan stages and the cancel action", async () => {
  const { load } = await import("./route-loader.mjs");
  const react = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { ScanPreview, ScanError } = load("components/UploadMockExamModal", {
    react, "react/jsx-runtime": await import("react/jsx-runtime"), "react-icons/fi": await import("react-icons/fi"),
    "@/components/ui/FieldSelect": {}, "@/components/ConfirmProvider": {}, "@/components/LgsExamForm": {},
    "@/utils/scan-file": { prepareScanFile }, "@/data/denemeCourses": {}, "@/utils/exam-checks": {},
    "@/utils/deneme": {}, "@/utils/curriculum": {}, "@/utils/topicMatcher": {}, "./ui/AnimatedModal": {}, sonner: {},
  }, ".tsx");
  const error = "Gemini şu an yoğun. Birkaç saniye sonra tekrar deneyin.";
  const alert = renderToStaticMarkup(react.createElement(ScanError, { error, warnings: [error, "Tekrar deneyin."] }));
  assert.match(alert, /role="alert"/);
  assert.equal(alert.split(error).length, 2);
  assert.ok(renderToStaticMarkup(react.createElement(ScanError, { error })).includes(error));
  const pdf = new File(["%PDF-test"], "karne.pdf", { type: "application/pdf" });
  const render = (file, stage) => renderToStaticMarkup(react.createElement(ScanPreview, { file, stage, url: "blob:scan" }));
  const card = render(pdf, null);
  assert.match(card, /karne.pdf · 1 KB/);
  assert.match(card, /href="blob:scan" target="_blank"/);
  assert.match(card, /Belgeyi ayrı aç/);
  assert.match(card, /Dosyayı kaldır/);
  assert.doesNotMatch(card, /iframe|<img|scan-line|İptal/);
  const stages = ["Belge hazırlanıyor...", "Dersler ve D\/Y\/B sayıları okunuyor...", "Konu satırları kontrol ediliyor..."];
  for (const [index, message] of stages.entries()) {
    const html = render(pdf, index);
    assert.ok(html.includes(message));
    assert.match(html, /role="status"/);
    assert.match(html, /motion-safe:animate-\[scan-line/);
    assert.match(html, />İptal</);
    assert.doesNotMatch(html, /Dosyayı kaldır|progressbar/);
  }
  for (const type of ["image/png", "image/jpeg", "image/webp"]) {
    const html = render(new File(["sample"], "karne", { type }), 0);
    assert.match(html, /<img /);
    assert.match(html, /Yakınlaştır veya uzaklaştır/);
    assert.match(html, /scan-line/);
  }
});
