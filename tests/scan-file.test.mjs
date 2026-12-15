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
});
