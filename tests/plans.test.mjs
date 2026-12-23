import { test } from "node:test";
import assert from "node:assert/strict";
import { nextScanReset, planUsage, FREE } from "../lib/plans.ts";
import { load } from "./route-loader.mjs";

const start = new Date("2026-12-15T14:30:00Z");
const reset = new Date("2027-01-14T14:30:00Z");

test("free plan allows three active students and six scans every 30 days", () => {
  assert.deepEqual(FREE, { students: 3, scans: 6 });
  assert.deepEqual(nextScanReset(start), reset);
  const before = planUsage("free", 3, 6, reset, new Date(reset.getTime() - 1));
  assert.equal(before.remainingScans, 0);
  const after = planUsage("free", 3, 6, reset, reset);
  assert.equal(after.remainingScans, 6);
  assert.equal(after.remainingStudents, 0);
  assert.equal(after.aiScanResetAt, "2027-02-13T14:30:00.000Z");
  assert.equal(nextScanReset(new Date("2027-03-10"), reset).toISOString(), "2027-03-15T14:30:00.000Z");
});

test("free allowances cannot be negative and Pro has no cap", () => {
  const free = planUsage("free", 4, 7, reset, start);
  assert.equal(free.remainingStudents, 0);
  assert.equal(free.remainingScans, 0);
  const pro = planUsage("pro", 4, 7, reset, start);
  assert.equal(pro.remainingStudents, null);
  assert.equal(pro.remainingScans, null);
  assert.equal(pro.aiScanCount, 7);
});

test("Pro list matches complete normalized emails only", (t) => {
  const { isProAllowlisted } = load("lib/staff", {
    "@/lib/mongo": {},
    "@/models/Staff": {},
    "@/utils/staff-label": {},
  });
  const old = process.env.PRO_ALLOWLIST_EMAILS;
  t.after(() => {
    if (old === undefined) delete process.env.PRO_ALLOWLIST_EMAILS;
    else process.env.PRO_ALLOWLIST_EMAILS = old;
  });
  process.env.PRO_ALLOWLIST_EMAILS = " first@example.invalid, SECOND@example.invalid ";
  assert.ok(isProAllowlisted("FIRST@example.invalid"));
  assert.ok(isProAllowlisted("second@example.invalid"));
  assert.equal(isProAllowlisted("xfirst@example.invalid"), false);
});

test("Free rejects a fourth active student and a seventh scan before invoking writes", async () => {
  const teacher = { teacherId: "owner", email: "test@example.invalid", plan: "free" };
  const query = value => ({ select: () => ({ lean: async () => value }) });
  const scope = { teacherId: teacher.teacherId };
  const { withStudentSlot, withScanSlot, QuotaError } = load("lib/quotas", {
    mongoose: { default: { connection: { transaction: fn => fn({}) } } },
    "@/lib/accounts": { studentScope: () => scope },
    "@/lib/plans": { FREE, nextScanReset, planUsage },
    "@/models/Student": { default: {
      countDocuments(filter) {
        assert.deepEqual(filter, { ...scope, archivedAt: null });
        return { session: async () => 3 };
      },
    } },
    "@/models/Staff": { default: {
      updateOne: async () => ({ matchedCount: 1 }),
      findOne: () => query(null),
      findOneAndUpdate(filter) {
        assert.equal(filter._id, teacher.teacherId);
        assert.equal(filter.$or[0].aiScanCount.$lt, 6);
        return query(null);
      },
    } },
  });
  await assert.rejects(withStudentSlot(teacher, assert.fail), QuotaError);
  await assert.rejects(withScanSlot(teacher, assert.fail), QuotaError);
});
