import test from "node:test";
import { load } from "./route-loader.mjs";
import assert from "node:assert/strict";
import { devLoginEnabled } from "../lib/dev-login.ts";

test("dev login requires all three gates", () => {
  const prev = process.env;
  try {
    for (const NODE_ENV of ["development", "production", "test"]) {
      for (const VERCEL_ENV of ["production", "preview", undefined]) {
        for (const ENABLE_DEV_LOGIN of ["true", "false", "", "1", "TRUE", undefined]) {
          process.env = { ...prev, NODE_ENV, VERCEL_ENV, ENABLE_DEV_LOGIN };
          assert.equal(devLoginEnabled(), NODE_ENV === "development" &&
            VERCEL_ENV !== "production" && ENABLE_DEV_LOGIN === "true");
        }
      }
    }
  } finally {
    process.env = prev;
  }
});

test("Google signup, JWT and API sessions use the same trimmed lowercase address", async () => {
  const email = "  Teacher@Example.INVALID  ";
  const normalized = "teacher@example.invalid";
  const staff = load("lib/staff", { "@/lib/mongo": {}, "@/models/Staff": {}, "@/utils/staff-label": {} });
  assert.equal(staff.normalizeEmail(email), normalized);
  let registered;
  const accounts = {
    prepareAccount: async input => { registered = input.email; return "staff"; },
    lookupTeacher: async address => ({ email: address }),
    studentScope: () => ({}),
  };
  const auth = load("lib/auth", {
    "@/lib/accounts": accounts,
    "@/lib/staff": {
      resolveStaffAccess: async address => ({ isTeacher: address === normalized }),
      safeResolveStaffAccess: async address => ({ staffId: "staff", isTeacher: address === normalized, error: false }),
    },
    "@/lib/dev-login": { devTeachers: [], devLoginEnabled: () => false },
    "@/lib/env": { assertServerEnv() {} }, "@/lib/nextauth-url": { ensureNextAuthUrl() {} },
    "next-auth/providers/google": { default: config => config },
    "next-auth/providers/credentials": { default: config => config },
  });
  const { callbacks } = auth.authOptions;
  assert.equal(await callbacks.signIn({
    user: { email }, account: { provider: "google", providerAccountId: "1" },
    profile: { email: normalized, email_verified: true },
  }), true);
  assert.equal(registered, normalized);
  assert.equal((await callbacks.jwt({ token: { email } })).email, normalized);
  const api = load("lib/api-auth", {
    "next-auth": { getServerSession: async () => ({ user: { email } }) },
    "@/lib/accounts": accounts, "@/lib/auth": { isAdminEmail: async address => address === normalized },
    "@/lib/api": {},
  });
  assert.equal((await api.requireTeacherSession()).email, normalized);
  assert.equal((await api.requireAdminSession()).email, normalized);
});
