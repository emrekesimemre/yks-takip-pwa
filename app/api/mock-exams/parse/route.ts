import { requireTeacherSession } from "@/lib/api-auth";
import { jsonError } from "@/lib/api";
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
  const key = form?.get("apiKey");
  if (!(file instanceof File) || !file.size || file.size > 4_000_000)
    return jsonError("En fazla 4 MB boyutunda bir dosya seçin.", 400);
  if (
    form?.get("free") !== "true" ||
    typeof key !== "string" ||
    !/^[a-zA-Z0-9_-]{16,256}$/.test(key)
  )
    return jsonError(
      "Ücretsiz proje anahtarını ve onayınızı kontrol edin.",
      400,
    );
  try {
    return await withScanSlot(auth, async () => {
      const result = await readScan(file, key, req.signal);
      if (!result.data) return jsonError(result.error, result.status);
      return Response.json(result.data, {
        headers: { "Cache-Control": "private, no-store" },
      });
    });
  } catch (e) {
    if (e instanceof QuotaError) return jsonError(e.message, 403);
    if (e instanceof SyntaxError)
      return jsonError(
        "Gemini eksik veri döndürdü. Manuel giriş kullanın.",
        422,
      );
    return jsonError("Tarama kesildi veya zaman aşımına uğradı.", 504);
  }
}
