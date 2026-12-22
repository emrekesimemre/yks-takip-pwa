// Run explicitly with Node 22.15+ against the development database only.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import env from "@next/env";
import mongoose from "mongoose";
import { load } from "./route-loader.mjs";
import { getMongodbUri } from "../lib/env.ts";

process.env.NODE_ENV ??= "development";
env.loadEnvConfig(process.cwd(), true);
assert.equal(process.env.NODE_ENV, "development");
assert.notEqual(process.env.VERCEL_ENV, "production");
getMongodbUri();

const root = new URL("../", import.meta.url);
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) return next(new URL(specifier.slice(2) + ".ts", root).href, context);
    if (
      specifier.startsWith("./") &&
      context.parentURL?.startsWith(new URL("utils/", root).href) &&
      !specifier.endsWith(".ts")
    )
      return next(specifier + ".ts", context);
    return next(specifier, context);
  },
});

const { default: connect } = await import("../lib/mongo.ts");
const { default: Staff } = await import("../models/Staff.ts");
const { default: Student } = await import("../models/Student.ts");
const accounts = await import("../lib/accounts.ts");
const quotas = await import("../lib/quotas.ts");
const staff = await import("../lib/staff.ts");
const { callbacks } = load("lib/auth", {
  "@/lib/accounts": accounts,
  "@/lib/staff": staff,
  "@/lib/dev-login": await import("../lib/dev-login.ts"),
  "@/lib/env": { assertServerEnv() {} },
  "@/lib/nextauth-url": { ensureNextAuthUrl() {} },
  "next-auth/providers/google": { default: (x) => x },
  "next-auth/providers/credentials": { default: (x) => x },
}).authOptions;

const emails = ["new", "legacy", "admin", "listed", "pilot"].map(
  (tag) => tag + "-" + randomUUID() + "@example.invalid",
);
const [email, legacy, admin, listed, pilot] = emails;
for (const address of ["emrekesim34@gmail.com", "u.gulsum.e@gmail.com"]) {
  assert.ok(staff.isProAllowlisted(address));
}
process.env.PRO_ALLOWLIST_EMAILS += ", " + listed.toUpperCase();
let currentEmail = email;
const login = (address, subject = address, verified = true) =>
  callbacks.signIn({
    user: { email: address },
    account: { provider: "google", providerAccountId: subject },
    profile: { email: address, email_verified: verified },
  });
const server = { NextResponse: Response };
const api = load("lib/api", { "next/server": server, mongoose });
const auth = load("lib/api-auth", {
  "@/lib/accounts": accounts,
  "@/lib/api": api,
  "@/lib/auth": {},
  "next-auth": { getServerSession: async () => ({ user: { email: currentEmail } }) },
});
const deps = {
  "next/server": server,
  "@/lib/api": api,
  "@/lib/api-auth": auth,
  "@/lib/quotas": quotas,
  "@/lib/mongo": { default: connect },
  "@/models/Student": { default: Student },
  "@/models/Staff": { default: Staff },
  "@/utils/staff-label": await import("../utils/staff-label.ts"),
  zod: await import("zod"),
  "@/lib/mail": { parseOptionalEmail: () => "" },
  "@/utils/curriculum": await import("../utils/curriculum.ts"),
  "@/lib/student-changes": await import("../lib/student-changes.ts"),
  "@/lib/student-payload": await import("../lib/student-payload.ts"),
};
const students = load("app/api/students/route", deps);
const detail = load("app/api/students/[id]/route", deps);
const profile = load("app/api/profile/route", deps);
const usage = async () => (await profile.GET(new Request("http://localhost/api/profile"))).json();
const create = () =>
  students.POST(
    new Request("http://localhost/api/students", {
      method: "POST",
      body: JSON.stringify({ name: "Faz 3", teacherEmail: legacy, plan: "pro" }),
    }),
  );
process.env.GEMINI_API_KEY = "synthetic-key-for-stub";
let scans = 0;
let failure = 0;
const parser = load("app/api/mock-exams/parse/route", {
  ...deps,
  "@/lib/staff": staff,
  "@/lib/rate-limit": load("lib/rate-limit", { "next/server": server }),
  "@/lib/scan": {
    readScan: async () => {
      if (failure === 504) throw new Error("timeout");
      if (failure === 422) return { error: "invalid", status: 422 };
      if (failure === 500) return { data: { invalid: 1n } };
      return { data: { id: ++scans } };
    },
  },
});
function scan() {
  const body = new FormData();
  body.set("file", new File(["test"], "karne.jpg"));
  body.set("free", "true");
  return parser.POST(new Request("http://localhost/api/mock-exams/parse", { method: "POST", body }));
}

await connect();
try {
  assert.equal(mongoose.connection.name, "yks-development");
  assert.ok(await Staff.exists({}), "Önce test öğretmenlerini oluşturun.");
  await Staff.collection.insertMany([
    { email: legacy, roles: ["teacher"], name: "Legacy" },
    { email: admin, roles: ["admin"] },
    { email: pilot, roles: ["teacher"], plan: "free", aiScanCount: 7 },
  ]);
  assert.equal(await login(email, email, false), false);
  assert.equal(await Staff.exists({ email }), null);
  assert.ok(await login(email));
  assert.ok(await login(email));
  assert.equal(await login(email, "wrong"), false);
  const teacher = await accounts.lookupTeacher(email);
  assert.equal(teacher.plan, "free");
  assert.equal(await Staff.countDocuments({ email }), 1);
  assert.equal((await usage()).remainingStudents, 3);
  for (const address of [legacy, admin, pilot]) {
    assert.equal((await Staff.collection.findOne({ email: address })).plan, "pro");
  }
  assert.equal((await Staff.findOne({ email: pilot })).aiScanCount, 7);
  assert.equal((await Staff.findOne({ email: legacy })).name, "Legacy");
  assert.ok((await Staff.collection.findOne({ email })).selfRegistered);
  const old = await Student.create({ name: "Old", teacherEmail: legacy, archivedAt: new Date() });
  const owned = await Student.create({
    name: "Owned",
    teacherEmail: legacy,
    teacherId: teacher.teacherId,
    archivedAt: new Date(),
  });
  assert.ok(await login(legacy));
  assert.ok(await login(admin));
  assert.equal(await accounts.lookupTeacher(admin), null);
  assert.ok((await staff.resolveStaffAccess(admin)).isAdmin);
  const existing = await accounts.lookupTeacher(legacy);
  assert.equal(existing.plan, "pro");
  assert.equal(String((await Student.findById(old._id)).teacherId), existing.teacherId);
  assert.equal(String((await Student.findById(owned._id)).teacherId), teacher.teacherId);
  assert.equal(await accounts.lookupTeacher(email, existing.teacherId), null);
  assert.equal(await Student.countDocuments(accounts.studentScope(existing)), 1);
  console.log("Google callback, eski roller, sahiplik ve arşiv eşleştirmesi geçti.");

  const results = await Promise.all(Array.from({ length: 4 }, create));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 201, 201, 403]);
  assert.match((await results.find((r) => r.status === 403).json()).error, /Pro/);
  const restore = () =>
    detail.PATCH(
      new Request("http://localhost/", {
        method: "PATCH",
        body: JSON.stringify({ archive: false, progressVersion: 0 }),
      }),
      { params: Promise.resolve({ id: String(owned._id) }) },
    );
  assert.equal((await restore()).status, 403);
  assert.equal((await usage()).remainingStudents, 0);
  const active = await Student.findOne({ teacherEmail: email, archivedAt: null });
  assert.equal(String(active.teacherId), teacher.teacherId);
  const params = Promise.resolve({ id: String(active._id) });
  let progressVersion = active.progressVersion ?? 0;
  for (const reportComment of ["Veli değerlendirmesi", ""]) {
    const response = await detail.PATCH(
      new Request("http://localhost/", {
        method: "PATCH",
        body: JSON.stringify({ reportComment, progressVersion }),
      }),
      { params },
    );
    assert.equal(response.status, 200);
    progressVersion = (await response.json()).progressVersion;
    const saved = await Student.findById(active._id).lean();
    assert.equal(saved.reportComment, reportComment);
  }
  console.log("Veli değerlendirmesini kaydetme ve temizleme geçti.");
  await Student.updateOne({ _id: active._id }, { $set: { archivedAt: new Date() } });
  assert.equal((await usage()).remainingStudents, 1);
  assert.equal((await restore()).status, 200);
  console.log("Eşzamanlı öğrenci kayıtları, arşiv ve geri yükleme geçti.");

  for (const [mode, status] of [
    [422, 422],
    [504, 504],
    [500, 504],
  ]) {
    failure = mode;
    assert.equal((await scan()).status, status);
    assert.equal((await usage()).remainingScans, 6);
    assert.equal((await Staff.findOne({ email })).aiScanCount, 0);
  }
  failure = 0;
  const responses = await Promise.all(Array.from({ length: 7 }, scan));
  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 200, 200, 200, 200, 200, 403]);
  assert.equal(scans, 6);
  assert.equal((await usage()).remainingScans, 0);
  assert.ok(await login(email));
  assert.equal((await usage()).plan, "free");
  assert.equal((await usage()).remainingScans, 0);
  const expired = new Date(Date.now() - 86400000);
  await Staff.updateOne({ email }, { $set: { aiScanResetAt: expired } });
  const refreshed = await usage();
  assert.equal(refreshed.remainingScans, 6);
  assert.equal(Date.parse(refreshed.aiScanResetAt) - expired.getTime(), 30 * 86400000);

  assert.ok(await login(listed));
  assert.equal((await Staff.collection.findOne({ email: listed })).plan, "pro");
  for (const address of [legacy, pilot, listed]) {
    currentEmail = address;
    const owner = await accounts.lookupTeacher(address);
    await Staff.updateOne(
      { email: address },
      {
        $set: {
          aiScanCount: 7,
          aiScanResetAt: new Date(Date.now() + 86400000),
          ...(address === listed ? { plan: "free" } : {}),
        },
      },
    );
    await Student.insertMany(
      Array.from({ length: 3 }, () => ({
        teacherId: owner.teacherId,
        teacherEmail: address,
        name: "Pro",
      })),
    );
    const profile = await usage();
    assert.equal(profile.plan, "pro");
    assert.equal(profile.remainingStudents, null);
    assert.equal(profile.remainingScans, null);
    assert.equal((await scan()).status, 200);
    assert.equal((await create()).status, 201);
    assert.ok(await login(address));
    assert.equal((await Staff.collection.findOne({ email: address })).plan, "pro");
  }
  currentEmail = email;
  await Staff.updateOne({ email }, { $set: { disabledAt: new Date(), roles: [] } });
  assert.equal(await login(email), false);
  console.log("AI hak iadesi, kota, 30 günlük yenileme, Pro ve kapatılan hesap geçti.");
} finally {
  try {
    await Student.deleteMany({ teacherEmail: { $in: emails } });
    await Staff.deleteMany({ email: { $in: emails } });
    console.log("Geçici kayıtlar temizlendi.");
  } finally {
    await mongoose.disconnect();
  }
}
