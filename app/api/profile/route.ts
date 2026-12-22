import { z } from "zod";
import { requireTeacherSession } from "@/lib/api-auth";
import { jsonError, readJsonBody } from "@/lib/api";
import { teacherUsage } from "@/lib/quotas";
import Staff from "@/models/Staff";
import { coachSignature } from "@/utils/staff-label";

const headers = { "Cache-Control": "private, no-store" };
const label = z.string().trim().max(80).regex(/^[^@\r\n\0]*$/);
const signatureSchema = z.object({ coachName: label, coachTitle: label }).strict();

export async function GET(req: Request) {
  const auth = await requireTeacherSession();
  if (!auth.ok) return auth.response;
  const signature = coachSignature(auth.teacherName, auth.teacherTitle);
  if (new URL(req.url).searchParams.get("signature") === "1")
    return Response.json({ signature }, { headers });
  return Response.json({
    ...await teacherUsage(auth),
    coachName: auth.teacherName ?? "",
    coachTitle: auth.teacherTitle ?? "",
  }, { headers });
}

export async function PATCH(req: Request) {
  const auth = await requireTeacherSession();
  if (!auth.ok) return auth.response;
  const body = await readJsonBody(req);
  if (!body.ok) return body.response;
  const parsed = signatureSchema.safeParse(body.data);
  if (!parsed.success) return jsonError("Ad ve unvan en fazla 80 karakter olmalı. E-posta adresi girmeyin.", 400);

  const result = await Staff.updateOne(
    { _id: auth.teacherId, roles: "teacher", disabledAt: null },
    { $set: parsed.data },
    { runValidators: true },
  );
  if (!result.matchedCount) return jsonError("Öğretmen hesabı bulunamadı.", 404);
  return Response.json(parsed.data, { headers });
}
