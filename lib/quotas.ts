import mongoose, { type ClientSession } from "mongoose";
import { studentScope, type Teacher } from "@/lib/accounts";
import { FREE, nextScanReset, planUsage } from "@/lib/plans";
import Staff from "@/models/Staff";
import Student from "@/models/Student";

export class QuotaError extends Error {}

const teacherFilter = (teacher: Teacher) => ({
  _id: teacher.teacherId,
  roles: "teacher",
  disabledAt: null,
});

export async function withStudentSlot<T>(
  teacher: Teacher,
  write: (session?: ClientSession) => Promise<T>,
): Promise<T> {
  if (teacher.plan === "pro") return write();
  return mongoose.connection.transaction(async (session) => {
    // Serialize concurrent creates and restores on the teacher before counting.
    const locked = await Staff.updateOne(
      { ...teacherFilter(teacher), plan: "free" },
      { $inc: { __v: 1 } },
      { session, timestamps: false },
    );
    if (!locked.matchedCount) throw new Error("Öğretmen hesabı değişti.");
    const used = await Student.countDocuments({ ...studentScope(teacher), archivedAt: null }).session(
      session,
    );
    if (used >= FREE.students) {
      throw new QuotaError(
        `Ücretsiz planda en fazla ${FREE.students} aktif öğrenci olabilir. Bir öğrenciyi arşivleyin veya Pro plana geçin.`,
      );
    }
    return write(session);
  });
}

async function resetExpiredScans(teacher: Teacher, now: Date) {
  const expired = await Staff.findOne({
    ...teacherFilter(teacher),
    $or: [{ aiScanResetAt: null }, { aiScanResetAt: { $lte: now } }],
  })
    .select("aiScanResetAt")
    .lean();
  if (!expired) return;
  const previous = expired.aiScanResetAt ?? null;
  // Only one concurrent request can advance this specific cycle.
  await Staff.updateOne(
    { ...teacherFilter(teacher), aiScanResetAt: previous },
    { $set: { aiScanResetAt: nextScanReset(now, previous), aiScanCount: 0 } },
  );
}

export async function teacherUsage(teacher: Teacher, now = new Date()) {
  await resetExpiredScans(teacher, now);
  const [account, active] = await Promise.all([
    Staff.findOne(teacherFilter(teacher)).select("plan aiScanCount aiScanResetAt").lean(),
    Student.countDocuments({ ...studentScope(teacher), archivedAt: null }),
  ]);
  if (!account) throw new Error("Öğretmen bulunamadı.");
  return planUsage(teacher.plan, active, account.aiScanCount ?? 0, account.aiScanResetAt, now);
}

export async function withScanSlot(
  teacher: Teacher,
  scan: () => Promise<Response>,
  now = new Date(),
): Promise<Response> {
  await resetExpiredScans(teacher, now);
  const reserved = await Staff.findOneAndUpdate(
    {
      ...teacherFilter(teacher),
      aiScanResetAt: { $gt: now },
      ...(teacher.plan === "free"
        ? {
            $or: [{ aiScanCount: { $lt: FREE.scans } }, { aiScanCount: null }],
          }
        : {}),
    },
    { $inc: { aiScanCount: 1 } },
    { returnDocument: "after" },
  )
    .select("aiScanResetAt")
    .lean();
  if (!reserved)
    throw new QuotaError(
      `30 günlük dönemdeki ${FREE.scans} ücretsiz karne tarama hakkınız doldu. Pro plana geçin veya yeni dönemde tekrar deneyin.`,
    );

  let success = false;
  try {
    const result = await scan();
    success = result.ok;
    return result;
  } finally {
    // A late failure must not refund a slot from the next cycle.
    if (!success)
      await Staff.updateOne(
        {
          _id: teacher.teacherId,
          aiScanResetAt: reserved.aiScanResetAt,
          aiScanCount: { $gt: 0 },
        },
        { $inc: { aiScanCount: -1 } },
      );
  }
}
