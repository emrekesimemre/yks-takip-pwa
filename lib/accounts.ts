import connectMongo from "@/lib/mongo";
import {
  ensureLegacyPlansMigrated,
  invalidateStaffCache,
  isBootstrapAdminEmail,
  isProAllowlisted,
  normalizeEmail,
} from "@/lib/staff";
import Staff from "@/models/Staff";
import Student from "@/models/Student";
import { nextScanReset, type Plan } from "@/lib/plans";

export type Teacher = { email: string; teacherId: string; teacherName?: string; teacherTitle?: string; plan: Plan };

export function studentScope({ teacherId, email }: Teacher) {
  // Never fall back to an email match for a record that already has an owner.
  return { $or: [{ teacherId }, { teacherId: null, teacherEmail: email }] };
}

export async function lookupTeacher(email: string, staffId?: string): Promise<Teacher | null> {
  await connectMongo();
  await ensureLegacyPlansMigrated();
  const record = await Staff.findOne({
    email,
    roles: "teacher",
    disabledAt: null,
    ...(staffId ? { _id: staffId } : {}),
  })
    .select("plan name coachName coachTitle")
    .lean();
  if (!record) return null;
  return {
    email,
    teacherId: String(record._id),
    teacherName: record.coachName ?? record.name,
    teacherTitle: record.coachTitle,
    plan: isProAllowlisted(email) ? "pro" : (record.plan ?? "pro"),
  };
}

type Identity = { email: string; name?: string | null; googleSubject?: string };

// Called only by the verified Google and restricted local sign-in paths.
export async function prepareAccount({ email, name, googleSubject }: Identity) {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;
  await connectMongo();
  await ensureLegacyPlansMigrated();
  const admin = isBootstrapAdminEmail(normalized);
  const reset = nextScanReset();

  if (googleSubject) {
    const initial = {
      email: normalized,
      name: name?.trim().slice(0, 80) ?? "",
      roles: [admin ? "admin" : "teacher"],
      plan: admin || isProAllowlisted(normalized) ? "pro" : "free",
      selfRegistered: !admin,
      aiScanCount: 0,
      aiScanResetAt: reset,
      googleSubject,
    };
    try {
      await Staff.updateOne({ email: normalized }, { $setOnInsert: initial }, { upsert: true });
    } catch (error) {
      // Two simultaneous first logins can compete for the unique email index.
      if ((error as { code?: number }).code !== 11000) throw error;
    }
  }

  const staff = await Staff.findOneAndUpdate(
    {
      email: normalized,
      disabledAt: null,
      ...(googleSubject ? { $or: [{ googleSubject }, { googleSubject: null }] } : {}),
    },
    googleSubject ? { $set: { googleSubject } } : { $set: { email: normalized } },
    { returnDocument: "after" },
  )
    .select("roles plan selfRegistered")
    .lean();
  if (!staff) return null;
  if (staff.plan !== "pro" && (!staff.selfRegistered || isProAllowlisted(normalized))) {
    await Staff.updateOne({ _id: staff._id }, { $set: { plan: "pro" } }, { timestamps: false });
  }
  if (staff.roles.includes("teacher")) {
    await Student.updateMany(
      { teacherEmail: normalized, teacherId: null },
      { $set: { teacherId: staff._id } },
      { timestamps: false },
    );
  }
  invalidateStaffCache();
  return String(staff._id);
}
