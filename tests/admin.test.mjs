// Load the real route handlers with closed, in-memory dependencies only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { load } from "./route-loader.mjs";

const server = { NextResponse: Response };
const api = load("lib/api", { "next/server": server, mongoose: {} });
const courses = {
  "@/data/denemeCourses": load("data/denemeCourses", {}),
  "@/data/examTemplates": load("data/examTemplates", {}),
};
const net = load("utils/deneme", {
  "@/utils/examScoring": load("utils/examScoring", {
    "@/data/examTemplates": load("data/examTemplates", {}),
  }),
  "@/utils/exam-checks": load("utils/exam-checks", courses),
  ...courses,
});

function routes(email, students = []) {
  const auth = load("lib/api-auth", {
    "@/lib/accounts": {},
    "next-auth": {
      getServerSession: async () => (email ? { user: { email } } : null),
    },
    "@/lib/auth": { isAdminEmail: (id) => ["root", "admin"].includes(id) },
    "@/lib/api": api,
  });
  const common = {
    "next/server": server,
    "@/lib/api": api,
    "@/lib/api-auth": auth,
    "@/lib/staff": {
      StaffError: class extends Error {},
      isBootstrapAdminEmail: (id) => id === "root",
      listStaff: async () => [],
      listTeachers: async () => [],
      publicTeacherEmail: (email) => (email === "hidden" ? "" : email),
    },
    "@/lib/mongo": { default: async () => {} },
    "@/models/Student": {
      default: {
        find(filter) {
          assert.deepEqual(filter, { archivedAt: null });
          return {
            select() {
              return this;
            },
            sort() {
              return this;
            },
            limit(n) {
              return { lean: async () => students.slice(0, n) };
            },
          };
        },
      },
    },
    "@/utils/deneme": net,
  };
  return {
    staff: load("app/api/admin/staff/route", {
      ...common,
      "@/lib/mail": {},
      "@/lib/emails": {},
      "@/lib/rate-limit": { consumeRateLimit: () => ({ ok: true }) },
    }),
    overview: load("app/api/admin/overview/route", {
      ...common,
      "@/utils/weekly": {
        describeWeek: () => ({ items: [] }),
        weekTotals: () => ({ target: 10, actual: 4 }),
      },
      "@/utils/student": { normalizeTopics: () => [] },
      "@/utils/curriculum": {
        getOverallProgress: () => 0,
        getTotalSolvedQuestions: () => 4,
      },
    }),
    rankings: load("app/api/admin/exam-rankings/route", common),
  };
}

test("anonymous and teacher sessions cannot access admin endpoints", async () => {
  for (const email of [null, "teacher"]) {
    const { staff, overview, rankings } = routes(email);
    for (const handler of [
      ...Object.values(staff),
      overview.GET,
      rankings.GET,
    ]) {
      assert.equal((await handler()).status, email ? 403 : 401);
    }
  }
});

test("staff management requires bootstrap admin and staff creation is closed even to root", async () => {
  for (const handler of Object.values(routes("admin").staff)) {
    assert.equal((await handler()).status, 403);
  }
  const { staff } = routes("root");
  assert.equal((await staff.GET()).status, 200);
  assert.equal((await staff.POST()).status, 403);
  for (const data of [null, [], "email"]) {
    for (const handler of [staff.PATCH, staff.DELETE]) {
      assert.equal(
        (await handler({ headers: new Headers(), json: async () => data }))
          .status,
        400,
      );
    }
  }
  assert.equal(
    (
      await staff.PATCH({
        headers: new Headers(),
        json: async () => ({ name: "Ali", roles: ["teacher"] }),
      })
    ).status,
    400,
  );
});

test("self, configured admin and last admin cannot be deleted or left without roles", () => {
  const staff = load("lib/staff", {
    "@/lib/mongo": {},
    "@/models/Staff": {},
    "@/utils/staff-label": {},
  });
  const args = {
    actorEmail: "root",
    email: "other",
    bootstrapAdmins: [],
    records: [{ email: "other", roles: ["admin"] }],
  };
  assert.ok(staff.assertCanDelete(args));
  assert.ok(
    staff.assertCanDelete({
      ...args,
      actorEmail: "other",
      bootstrapAdmins: ["root"],
    }),
  );
  assert.ok(
    staff.assertCanDelete({ ...args, bootstrapAdmins: ["other", "root"] }),
  );
  assert.ok(staff.assertCanUpdateRoles({ ...args, nextRoles: [] }));
  assert.ok(staff.assertCanUpdateRoles({ ...args, nextRoles: ["teacher"] }));
  assert.equal(
    staff.assertCanDelete({ ...args, bootstrapAdmins: ["root"] }),
    null,
  );
});

test("admin rankings keep the best attempt, tied ranks and separate same-day exams", async () => {
  const exam = (correct, name = "Bahar") => ({
    name,
    type: "TYT",
    date: "2026-04-01",
    courses: [{ courseKey: "TYT-Turkce", correct, wrong: 0, empty: 0 }],
  });
  const students = [
    [exam(1), exam(20, " BAHAR ")],
    [exam(20)],
    [exam(10), exam(12, "Bahar 2")],
  ].map((mockExams, i) => ({
    _id: String(i),
    name: "student" + i,
    teacherEmail: "hidden",
    mockExams,
    reportToken: "private",
  }));
  const result = await (await routes("admin", students).rankings.GET()).json();
  assert.equal(result.examGroups.length, 2);
  const rows =
    result.resultsByGroup[
      net.buildExamSessionKey("2026-04-01", "TYT", "Bahar")
    ];
  assert.deepEqual(
    rows.map((row) => row.net),
    [20, 20, 10],
  );
  assert.deepEqual(
    rows.map((row) => row.rank),
    [1, 1, 3],
  );
  assert.ok(rows.every((row) => row.teacherEmail === ""));
  assert.doesNotMatch(JSON.stringify(result), /private|hidden/);
});

test("overview and rankings flag the 2000 limit and omit private student fields", async () => {
  const students = Array.from({ length: 2001 }, (_, i) => ({
    _id: String(i),
    name: "Test",
    teacherEmail: "hidden",
    reportToken: "private",
    notes: "private",
    mockExams: [],
  }));
  const { overview, rankings } = routes("admin", students);
  const result = await (await overview.GET()).json();
  assert.equal(result.summary.truncated, true);
  assert.equal(result.students.length, 2000);
  assert.equal(result.students[0].weeklySolvedQuestions, 10);
  assert.equal(result.students[0].weeklyActual, 4);
  assert.doesNotMatch(JSON.stringify(result), /private|hidden/);
  assert.equal((await (await rankings.GET()).json()).truncated, true);
});
