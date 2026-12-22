import { requireTeacherSession } from "@/lib/api-auth";
import Student from "@/models/Student";
import connectMongo from "@/lib/mongo";
import type { StudentProfile } from "@/data/examTemplates";
import { jsonError, parseObjectIdParam } from "@/lib/api";
import { consumeRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { QuotaError, withScanSlot } from "@/lib/quotas";
import { isProAllowlisted } from "@/lib/staff";
import { readScan } from "@/lib/scan";

export async function POST(req: Request) {
  const auth = await requireTeacherSession();
  if (!auth.ok) return auth.response;
  if (
    !req.headers.get("content-type")?.startsWith("multipart/form-data") ||
    Number(req.headers.get("content-length")) > 4_100_000
  )
    return jsonError("Maksimum dosya boyutu 4 MB.", 413);
  if (!isProAllowlisted(auth.email)) {
    const limit = consumeRateLimit("scan:" + auth.teacherId, 10, 60_000);
    if (!limit.ok) return rateLimitResponse(limit.retryAfterSec);
  }
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!(file instanceof File) || !file.size || file.size > 4_000_000)
    return jsonError("En fazla 4 MB boyutunda bir dosya seçin.", 400);
  if (form?.get("free") !== "true") return jsonError("Belge paylaşımını onaylayın.", 400);
  if (!key) return jsonError("Sunucuda karne tarama yapılandırılmamış. Manuel giriş kullanın.", 503);
  const studentId = form?.get("studentId");
  try {
    let profile: StudentProfile = {};
    // Older YKS clients may omit the ID. Never trust client-supplied profile fields.
    if (studentId != null) {
      if (typeof studentId !== "string") return jsonError("Öğrenci kimliği geçersiz.", 400);
      const invalid = parseObjectIdParam(studentId);
      if (invalid) return invalid;
      await connectMongo();
      const student = await Student.findOne({ _id: studentId, ...auth.scope, archivedAt: null })
        .select("track schoolType foreignLanguage isReligiousExempt").lean();
      if (!student) return jsonError("Öğrenci bulunamadı.", 404);
      profile = student;
    }
    return await withScanSlot(auth, async () => {
      const result = await readScan(file, key, req.signal, profile);
      if (req.signal.aborted) return jsonError("Tarama iptal edildi.", 499);
      if ("warnings" in result && result.warnings)
        return Response.json({ error: result.error, warnings: result.warnings }, { status: result.status });
      if (result.error !== undefined) return jsonError(result.error, result.status);
      return Response.json(result.data, {
        headers: { "Cache-Control": "private, no-store" },
      });
    });
  } catch (e) {
    if (e instanceof QuotaError) return jsonError(e.message, 403);
    if (req.signal.aborted) return jsonError("Tarama iptal edildi.", 499);
    if (e instanceof SyntaxError) {
      console.warn("Gemini", { status: 422, type: "invalid_content" });
      return jsonError(
        "Gemini eksik veri döndürdü. Manuel giriş kullanın.",
        422,
      );
    }
    console.warn("parse", { status: 504, type: "scan_interrupted" });
    return jsonError("Tarama tamamlanamadı. Lütfen tekrar deneyin.", 504);
  }
}
