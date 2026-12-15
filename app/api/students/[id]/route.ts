import { QuotaError, withStudentSlot } from "@/lib/quotas";
import type { ClientSession } from "mongoose";
import { prepareChange, StudentChangeError } from "@/lib/student-changes";
import { NextResponse } from "next/server";
import connectMongo from "@/lib/mongo";
import Student from "@/models/Student";
import { parseOptionalEmail } from "@/lib/mail";
import {
  isMongoCastError,
  jsonError,
  parseObjectIdParam,
  readJsonBody,
} from "@/lib/api";
import { requireTeacherSession } from "@/lib/api-auth";
import {
  deleteStudentSchema,
  patchStudentSchema,
  studentPatchToUpdate,
  zodErrorMessage,
} from "@/lib/student-payload";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const invalidId = parseObjectIdParam(id);
    if (invalidId) return invalidId;

    const auth = await requireTeacherSession();
    if (!auth.ok) return auth.response;

    await connectMongo();

    const student = await Student.findOne({
      _id: id,
      ...auth.scope, archivedAt: null,
    });

    if (!student) {
      return jsonError("Öğrenci bulunamadı veya yetkiniz yok.", 404);
    }

    return NextResponse.json(student.toObject({ flattenMaps: true }), {
      status: 200,
    });
  } catch (error) {
    if (isMongoCastError(error)) {
      return jsonError("Geçersiz öğrenci kimliği.", 400);
    }
    console.error("Öğrenci bilgileri alınırken hata:", error);
    return jsonError("Öğrenci bilgileri alınırken hata oluştu.", 500);
  }
}

function versionFilter(progressVersion: number) {
  return progressVersion === 0
    ? { $or: [{ progressVersion: 0 }, { progressVersion: { $exists: false } }] }
    : { progressVersion };
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const invalidId = parseObjectIdParam(id);
    if (invalidId) return invalidId;

    const auth = await requireTeacherSession();
    if (!auth.ok) return auth.response;

    const parsedBody = await readJsonBody(req);
    if (!parsedBody.ok) return parsedBody.response;

    const parsed = patchStudentSchema.safeParse(parsedBody.data);
    if (!parsed.success) {
      return jsonError(zodErrorMessage(parsed.error), 400);
    }

    const updateFields = studentPatchToUpdate(parsed.data);
    if (parsed.data.parentEmail !== undefined) {
      const parentEmail = parseOptionalEmail(parsed.data.parentEmail);
      if (parentEmail === null) {
        return jsonError("Geçerli bir veli e-postası girin.", 400);
      }
      updateFields.parentEmail = parentEmail;
    }

    const body = parsed.data;
    if (!Object.keys(updateFields).length && body.archive === undefined && !body.archiveWeek) {
      return jsonError("Güncellenecek alan belirtilmedi.", 400);
    }
    if (body.progressVersion === undefined) return jsonError("Sayfayı yenileyin.", 409);
    const filter = {
      _id: id, $and: [auth.scope, versionFilter(body.progressVersion)],
    };
    const conflict = () => jsonError("Kayıt değişti. Güncel verileri yükleyin.", 409);
    await connectMongo();
    const current = await Student.findOne(filter);
    if (!current) return conflict();
    const changes = prepareChange(current.toObject({ flattenMaps: true }), body, updateFields);
    const write = (session?: ClientSession) => Student.findOneAndUpdate(
      filter,
      { $set: changes, $inc: { progressVersion: 1 } },
      { returnDocument: "after", timestamps: !body.renewReportLink, runValidators: true, session },
    ).exec();
    const student = body.archive === false ? await withStudentSlot(auth, write) : await write();
    if (!student) return conflict();
    return NextResponse.json(student.toObject({ flattenMaps: true }));
  } catch (error) {
    if (error instanceof QuotaError) return jsonError(error.message, 403);
    if (error instanceof StudentChangeError) return jsonError(error.message, 400);
    if (isMongoCastError(error)) return jsonError("Geçersiz kayıt.", 400);
    console.error("Öğrenci güncellenemedi", error instanceof Error ? error.name : "Hata");
    return jsonError("Öğrenci güncellenemedi. Kayıtları kontrol edin.", 500);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const invalidId = parseObjectIdParam(id);
    if (invalidId) return invalidId;

    const auth = await requireTeacherSession();
    if (!auth.ok) return auth.response;

    const body = await readJsonBody(req);
    if (!body.ok) return body.response;
    const parsed = deleteStudentSchema.safeParse(body.data);
    if (!parsed.success) {
      return jsonError("Silme onayı geçersiz. Sayfayı yenileyin.", 400);
    }

    const confirmation = parsed.data;
    const target = "archivedAt" in confirmation
      ? { archivedAt: new Date(confirmation.archivedAt) }
      : { archivedAt: null, name: confirmation.confirmedName };
    await connectMongo();
    // Check ownership, state and revision in the same write.
    const result = await Student.deleteOne({
      _id: id,
      ...target,
      $and: [auth.scope, versionFilter(confirmation.progressVersion)],
    });
    if (result.deletedCount !== 1) {
      return jsonError("Kayıt veya onay bilgisi eşleşmedi. Sayfayı yenileyin.", 409);
    }
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Öğrenci silinemedi", error instanceof Error ? error.name : "Hata");
    return jsonError("Öğrenci silinemedi. Lütfen tekrar deneyin.", 500);
  }
}
