import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "./route-loader.mjs";
import * as media from "../data/landing.ts";
import * as plans from "../lib/plans.ts";

const deps = {
  react: await import("react"),
  "react/jsx-runtime": await import("react/jsx-runtime"),
  "react-icons/fi": await import("react-icons/fi"),
  "react-icons/lu": await import("react-icons/lu"),
  "react-icons/fa": await import("react-icons/fa"),
  "react-icons/fc": await import("react-icons/fc"),
  "next/image": { default: ({ src, alt }) => createElement("img", { src, alt }) },
  "@/lib/brand-icon": { BrandIconMark: () => null },
  "@/lib/contact": { supportEmail: "support@example.invalid", supportWhatsApp: null },
  "@/lib/plans": plans,
  "@/components/ui/useAndroidBack": { useAndroidBack() {} },
};
const login = load("components/LoginButton", { ...deps, "next-auth/react": {} }, ".tsx");
const privacy = load("components/PrivacyNotice", deps, ".tsx");

function home({ session = null, isAdmin = false, isTeacher = false, assets = media, whatsapp = null,
  staff = { safeResolveStaffAccess: async () => ({ isAdmin, isTeacher }) } } = {}) {
  const landing = load("components/LandingPage", {
    ...deps, "./LoginButton": login, "./PrivacyNotice": privacy, "@/data/landing": assets,
    "@/lib/contact": { ...deps["@/lib/contact"], supportWhatsApp: whatsapp },
  }, ".tsx");
  return load("app/page", {
    ...deps, "@/components/LandingPage": landing, "@/components/PrivacyNotice": privacy,
    "next-auth": { getServerSession: async () => session },
    "next/navigation": { redirect: path => { throw new Error(path); } },
    "@/lib/auth": {}, "@/lib/env": { getMongodbUri() {} },
    "@/lib/staff": staff,
    "@/components/LoginButton": login,
    "@/lib/dev-login": { devLoginEnabled: () => false },
    "@/components/DevLogin": { default: () => "DevLogin" },
    "@/components/AppFooter": { default: () => null },
    "@/components/HomeAuthActions": { default: props => props.isAdmin ? "Admin actions" : "Account actions" },
  }, ".tsx").default;
}

const params = { searchParams: Promise.resolve({}) };

test("public landing shows only enabled assets, free limits and existing Google sign-in", async () => {
  const html = renderToStaticMarkup(await home()(params));
  assert.match(html, /Google ile Ücretsiz Başla/);
  assert.match(html, /3 aktif öğrenci ve 30 günlük dönemde 6 AI karne taraması ücretsiz · Kredi kartı gerekmez/);
  assert.match(html, /Gizlilik ve KVKK Aydınlatma Notu/);
  assert.match(html, /mailto:support@example.invalid/);
  assert.doesNotMatch(html, /249\s*TL|2\.490|Sınırsız AI|-ihl\.vercel|wa\.me|DevLogin/i);
  assert.equal(html.match(/<details/g)?.length, 5);
  for (const id of ["ozellikler", "nasil-calisir", "sss", "ornek-rapor"])
    assert.ok(html.includes('id="' + id + '"'));
  for (const item of [...media.landingReports, ...media.landingScreens]) {
    assert.equal(html.includes(item.src), item.enabled);
    if (item.enabled) assert.ok(existsSync(new URL("../public" + item.src, import.meta.url)));
  }
  if (!media.landingReports.some(r => r.enabled)) assert.doesNotMatch(html, /href="[^"]*\.pdf"/);
});

test("configured support and enabled screens are visible without broken download links", async () => {
  const whatsapp = "https://wa.me/example";
  const assets = { landingScreens: [{ ...media.landingScreens[1], enabled: true }], landingReports: [] };
  const html = renderToStaticMarkup(await home({ assets, whatsapp })(params));
  assert.match(html, /Örnek PDF için WhatsApp’tan yazabilirsiniz/);
  assert.ok(html.includes(`href="${whatsapp}"`));
  assert.match(html, /src="\/landing\/haftalik-plan.png"/);
  assert.doesNotMatch(html, /href="[^"]*\.pdf"|planlama\.svg/);
});

test("OAuth callbacks stay on the root and query errors do not expose raw text", async () => {
  const calls = [];
  const { default: GoogleButton } = load("components/LoginButton", {
    ...deps, "next-auth/react": { signIn: (...args) => calls.push(args) },
  }, ".tsx");
  for (const compact of [false, true]) GoogleButton({ compact }).props.onClick();
  assert.deepEqual(calls, Array(2).fill(["google", { callbackUrl: "/" }]));
  const html = renderToStaticMarkup(await home()({ searchParams: Promise.resolve({ error: "OAuthCallback" }) }));
  assert.match(html, /role="alert"/);
  assert.doesNotMatch(html, /OAuthCallback/);
});

test("one available report enables downloads and signed-in users keep their previous flow", async () => {
  const assets = { landingScreens: [], landingReports: [{ ...media.landingReports[1], enabled: true }] };
  const html = renderToStaticMarkup(await home({ assets })(params));
  assert.match(html, /href="\/landing\/ornek-yks-rapor\.pdf" download/);
  assert.doesNotMatch(html, /ornek-lgs-rapor\.pdf/);
  const session = { user: { name: "Test", email: "test@example.invalid" } };
  await assert.rejects(home({ session, isAdmin: true })(params), /\/admin/);
  await assert.rejects(home({ session, isTeacher: true })(params), /\/dashboard/);
  const account = renderToStaticMarkup(await home({ session, isAdmin: true, isTeacher: true })(params));
  assert.match(account, /Admin actions/);
  assert.doesNotMatch(account, /Google ile Ücretsiz Başla/);
});

function authInstance(rows) {
  const query = data => ({ select: () => ({ lean: async () => structuredClone(data) }) });
  const find = ({ email, disabledAt }) =>
    rows.find(row => row.email === email && row.disabledAt === disabledAt);
  const models = {
    "@/lib/mongo": { default: async () => {} },
    "@/models/Student": { default: { updateMany: async () => {} } },
    "@/models/Staff": { default: {
      countDocuments: async () => rows.length,
      updateMany: async () => {},
      find: () => query(rows),
      findOne: filter => query(find(filter)),
      updateOne: async (filter, update) => {
        if (!rows.some(row => row.email === filter.email))
          rows.push({ _id: "new", disabledAt: null, ...update.$setOnInsert });
      },
      findOneAndUpdate: filter => query(find(filter)),
    } },
  };
  const staff = load("lib/staff", { ...models, "@/utils/staff-label": load("utils/staff-label", {}) });
  const accounts = load("lib/accounts", { ...models, "@/lib/plans": plans, "@/lib/staff": staff });
  const auth = load("lib/auth", {
    "@/lib/accounts": accounts, "@/lib/staff": staff,
    "@/lib/dev-login": { devTeachers: [], devLoginEnabled: () => false },
    "@/lib/env": { assertServerEnv() {} }, "@/lib/nextauth-url": { ensureNextAuthUrl() {} },
    "next-auth/providers/google": { default: config => config },
    "next-auth/providers/credentials": { default: config => config },
  });
  return { staff, auth, callbacks: auth.authOptions.callbacks, model: models["@/models/Staff"].default };
}

const existing = () => ({ _id: "old", email: "old@example.invalid", roles: ["admin", "teacher"], disabledAt: null });

test("new unlisted Google teacher reaches dashboard with another instance's stale list", async () => {
  const rows = [existing()];
  const page = authInstance(rows);
  await page.staff.listTeachers();
  const login = authInstance(rows);
  const user = { email: "new@example.invalid", name: "New" };
  assert.equal(await login.callbacks.signIn({
    user, account: { provider: "google", providerAccountId: "subject" },
    profile: { email: user.email, email_verified: true },
  }), true);
  assert.deepEqual(rows[1].roles, ["teacher"]);
  assert.equal(rows[1].plan, "free");
  assert.equal(rows[1].selfRegistered, true);
  assert.equal(rows[1].aiScanCount, 0);
  assert.ok(rows[1].aiScanResetAt instanceof Date);
  const signed = await login.callbacks.jwt({ token: {}, user });
  const token = await page.callbacks.jwt({ token: signed });
  const session = await page.callbacks.session({ session: { user: { ...user } }, token });
  assert.equal(session.user.staffId, "new");
  assert.equal(session.user.isTeacher, true);
  await assert.rejects(home({ session, staff: page.staff })(params), /\/dashboard/);
});

test("admin API rejects revoked admin immediately even with a warm list and previous session", async () => {
  const row = existing();
  const { staff, auth } = authInstance([row]);
  await staff.listTeachers();
  const api = load("lib/api-auth", {
    "next-auth": { getServerSession: async () => ({ user: { email: row.email, isAdmin: true } }) },
    "@/lib/accounts": {}, "@/lib/auth": auth,
    "@/lib/api": { forbidden: () => new Response(null, { status: 403 }) },
  });
  assert.equal((await api.requireAdminSession()).ok, true);
  row.roles = ["teacher"];
  assert.equal((await api.requireAdminSession()).response.status, 403);
});

test("mismatched staffId, disabled and deleted accounts require sign-in", async () => {
  const rows = [existing()];
  const { callbacks, staff } = authInstance(rows);
  const { email } = rows[0];
  const signed = await callbacks.jwt({ token: { email } });
  for (const state of ["mismatch", "disabled", "deleted"]) {
    if (state === "disabled") rows[0].disabledAt = new Date();
    if (state === "deleted") rows.pop();
    const token = await callbacks.jwt({ token: { ...signed, staffId: state === "mismatch" ? "wrong" : "old" } });
    assert.deepEqual(token, {});
    const session = await callbacks.session({ session: { user: { email, name: "Old" } }, token });
    const html = renderToStaticMarkup(await home({ session, staff })(params));
    assert.match(html, /Yeniden giriş yapın/);
    assert.doesNotMatch(html, /Account actions|Admin actions/);
  }
  const session = { user: { email } };
  assert.match(renderToStaticMarkup(await home({ session, staff })(params)), /Yeniden giriş yapın/);
});

test("temporary lookup failure withholds permissions and supports retry during JWT or page lookup", async t => {
  const row = existing();
  const { callbacks, staff, model } = authInstance([row]);
  const signed = await callbacks.jwt({ token: { email: row.email } });
  const original = model.findOne;
  t.mock.method(console, "error", () => {});
  model.findOne = () => { throw new Error("temporary"); };
  const failed = await callbacks.jwt({ token: { ...signed } });
  const session = await callbacks.session({ session: { user: { email: row.email } }, token: failed });
  assert.equal(session.user.email, undefined);
  assert.equal(session.user.isAdmin, false);
  assert.equal(session.staffLookupFailed, true);
  for (const input of [session, { user: { email: row.email } }]) {
    const html = renderToStaticMarkup(await home({ session: input, staff })(params));
    assert.match(html, /Yetki bilgileri alınamadı/);
    assert.match(html, /href="\/".*Tekrar dene/);
    assert.doesNotMatch(html, /Account actions|Admin actions/);
  }
  model.findOne = original;
  assert.deepEqual(await callbacks.jwt({ token: failed }), signed);
});
