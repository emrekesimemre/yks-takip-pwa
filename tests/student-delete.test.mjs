import { test } from "node:test";
import assert from "node:assert/strict";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { load } from "./route-loader.mjs";

const server = { NextResponse: Response };
const api = load("lib/api", {
  "next/server": server,
  mongoose: { isValidObjectId },
});
const payload = load("lib/student-payload", {
  zod: { z }, "@/data/examTemplates": load("data/examTemplates", {}),
});
const id = "000000000000000000000001";
const email = "teacher@example.invalid";
const approval = {
  permanent: true,
  archivedAt: "2026-12-14T10:00:00.000Z",
  progressVersion: 7,
};

const { studentScope } = load("lib/accounts", {
  "@/lib/mongo": {}, "@/lib/staff": {}, "@/lib/plans": {},
  "@/models/Student": {}, "@/models/Staff": {},
});
function matches(row, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === "$and") return value.every(part => matches(row, part));
    if (key === "$or") return value.some(part => matches(row, part));
    if (value === null) return row[key] == null;
    if (value instanceof Date) return row[key]?.getTime() === value.getTime();
    return row[key] === value;
  });
}

function setup(user = email) {
  const calls = [];
  const auth = load("lib/api-auth", {
    "next-auth": {
      getServerSession: async () => (user ? { user: { email: user } } : null),
    },
    "@/lib/api": api,
    "@/lib/auth": {},
    "@/lib/accounts": {
      studentScope,
      lookupTeacher: async address => address === email ? { email, teacherId: "owner" } : null,
    },
  });
  const record = {
    _id: id,
    teacherEmail: email,
    archivedAt: new Date(approval.archivedAt),
    progressVersion: 7,
  };
  const students = [record, { ...record, _id: "000000000000000000000002" }];
  const { DELETE } = load("app/api/students/[id]/route", {
    "next/server": server,
    "@/lib/student-changes": {},
    "@/lib/quotas": { QuotaError: class extends Error {} },
    "@/lib/api": api,
    "@/lib/api-auth": auth,
    "@/lib/student-payload": payload,
    "@/lib/mail": {},
    "@/lib/mongo": { default: async () => {} },
    "@/models/Student": {
      default: {
        deleteOne: async (filter) => {
          calls.push(filter);
          const index = students.findIndex(row => matches(row, filter));
          if (index < 0) return { deletedCount: 0 };
          students.splice(index, 1);
          return { deletedCount: 1 };
        },
      },
    },
  });
  const remove = (body = approval, studentId = id) =>
    DELETE(
      new Request("https://example.invalid/api/students/" + studentId, {
        method: "DELETE",
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ id: studentId }) },
    );
  return { remove, calls, students, record };
}

test("deletion requires a teacher, valid id and explicit archive confirmation", async () => {
  for (const [user, status] of [
    [null, 401],
    ["other@example.invalid", 403],
  ]) {
    const { remove, calls } = setup(user);
    assert.equal((await remove()).status, status);
    assert.equal(calls.length, 0);
  }
  const { remove, calls } = setup();
  assert.equal((await remove(approval, "invalid")).status, 400);
  for (const body of [
    null,
    {},
    { ...approval, permanent: false },
    { ...approval, archivedAt: null },
    { ...approval, progressVersion: undefined },
    { ...approval, teacherEmail: email },
  ]) {
    assert.equal((await remove(body)).status, 400);
  }
  assert.equal(calls.length, 0);
});

test("active, foreign, changed or rearchived students survive stale deletion attempts", async () => {
  for (const change of [
    { archivedAt: null },
    { teacherEmail: "another@example.invalid" },
    { progressVersion: 8 },
    { teacherId: "another" },
    { archivedAt: new Date("2026-12-15T10:00:00Z") },
  ]) {
    const { remove, students, record } = setup();
    Object.assign(record, change);
    assert.equal((await remove()).status, 409);
    assert.equal(students.length, 2);
  }
});

test("one atomic delete removes only the confirmed archived record", async () => {
  const { remove, calls, students, record } = setup();
  assert.equal((await remove()).status, 204);
  assert.equal(calls.length, 1);
  const { teacherEmail, progressVersion, ...target } = record;
  assert.deepEqual(calls[0], {
    ...target, $and: [{ $or: [{ teacherId: "owner" }, { teacherId: null, teacherEmail }] }, { progressVersion }],
  });
  assert.equal(students.length, 1);
  assert.notEqual(students[0]._id, id);
  assert.equal((await remove()).status, 409);
  assert.equal(students.length, 1);
});

const direct = { permanent: true, confirmedName: "TEST İpek", progressVersion: 7 };

test("direct deletion requires an explicit unambiguous name confirmation", async () => {
  const { remove, calls } = setup();
  for (const body of [
    { ...direct, confirmedName: "  " },
    { ...direct, confirmedName: undefined },
    { ...direct, permanent: false },
    { ...direct, progressVersion: undefined },
    { ...approval, confirmedName: direct.confirmedName },
  ]) {
    assert.equal((await remove(body)).status, 400);
  }
  assert.equal(calls.length, 0);
});

test("direct deletion checks the name, owner, active state and revision", async () => {
  for (const changes of [
    { name: "TEST İpek 2" },
    { teacherEmail: "other@example.invalid" },
    { archivedAt: new Date(approval.archivedAt) },
    { progressVersion: 8 },
    { teacherId: "another" },
  ]) {
    const { record, students, remove } = setup();
    Object.assign(record, { name: direct.confirmedName, archivedAt: null }, changes);
    assert.equal((await remove(direct)).status, 409);
    assert.equal(students.length, 2);
  }
});

test("direct deletion removes only the selected active student even with identical names", async () => {
  const { students, calls, remove, record } = setup();
  for (const student of students) {
    Object.assign(student, { name: direct.confirmedName, archivedAt: null });
  }
  assert.equal((await remove(direct)).status, 204);
  assert.equal(calls.length, 1);
  const { teacherEmail, progressVersion, ...target } = record;
  assert.deepEqual(calls[0], {
    ...target, $and: [{ $or: [{ teacherId: "owner" }, { teacherId: null, teacherEmail }] }, { progressVersion }],
  });
  assert.equal(students.length, 1);
  assert.notEqual(students[0]._id, id);
  assert.equal((await remove(direct)).status, 409);
});

test("an assigned owner always takes precedence over the legacy email match", () => {
  const scope = studentScope({ teacherId: "owner", email });
  assert.ok(matches({ teacherId: "owner", teacherEmail: "old@example.invalid" }, scope));
  assert.ok(matches({ teacherEmail: email }, scope));
  assert.ok(!matches({ teacherId: "other", teacherEmail: email }, scope));
  assert.ok(!matches({ teacherEmail: "other@example.invalid" }, scope));
});
