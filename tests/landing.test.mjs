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

function home({ session = null, isAdmin = false, isTeacher = false, assets = media, whatsapp = null } = {}) {
  const landing = load("components/LandingPage", {
    ...deps, "./LoginButton": login, "./PrivacyNotice": privacy, "@/data/landing": assets,
    "@/lib/contact": { ...deps["@/lib/contact"], supportWhatsApp: whatsapp },
  }, ".tsx");
  return load("app/page", {
    ...deps, "@/components/LandingPage": landing, "@/components/PrivacyNotice": privacy,
    "next-auth": { getServerSession: async () => session },
    "next/navigation": { redirect: path => { throw new Error(path); } },
    "@/lib/auth": {}, "@/lib/env": { getMongodbUri() {} },
    "@/lib/staff": { safeResolveStaffAccess: async () => ({ isAdmin, isTeacher }) },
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
  const session = { user: { name: "Test" } };
  await assert.rejects(home({ session, isTeacher: true })(params), /\/dashboard/);
  const account = renderToStaticMarkup(await home({ session, isAdmin: true, isTeacher: true })(params));
  assert.match(account, /Admin actions/);
  assert.doesNotMatch(account, /Google ile Ücretsiz Başla/);
});
