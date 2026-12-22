import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { load } from "./route-loader.mjs";
import { coachSignature } from "../utils/staff-label.ts";

test("profile updates only the signed-in teacher's public signature", async () => {
  const changes = [];
  const auth = { ok: true, teacherId: "own", teacherName: "Nil", teacherTitle: "Koç" };
  const route = load("app/api/profile/route", {
    zod: { z },
    "@/lib/api": load("lib/api", { "next/server": { NextResponse: Response }, mongoose: {} }),
    "@/lib/api-auth": { requireTeacherSession: async () => auth },
    "@/lib/quotas": { teacherUsage: async () => ({ plan: "free" }) },
    "@/utils/staff-label": { coachSignature },
    "@/models/Staff": { default: { updateOne: async (filter, update) => {
      changes.push({ filter, update });
      return { matchedCount: 1 };
    } } },
  });
  const url = "https://example.invalid/api/profile";
  const patch = data => route.PATCH(new Request(url, { method: "PATCH", body: JSON.stringify(data) }));
  const signature = await route.GET(new Request(url + "?signature=1"));
  assert.deepEqual(await signature.json(), { signature: "Nil · Koç" });
  assert.match(signature.headers.get("cache-control"), /no-store/);
  assert.equal((await (await route.GET(new Request(url))).json()).plan, "free");
  const valid = { coachName: " Ela ", coachTitle: " Rehber Öğretmen " };
  for (const invalid of [{ plan: "pro" }, { teacherId: "other" }, { coachTitle: "x".repeat(81) },
    { coachName: "test@example.invalid" }, { coachName: { $ne: null } }])
    assert.equal((await patch({ ...valid, ...invalid })).status, 400);
  assert.equal((await patch(valid)).status, 200);
  assert.deepEqual(changes, [{
    filter: { _id: "own", roles: "teacher", disabledAt: null },
    update: { $set: { coachName: "Ela", coachTitle: "Rehber Öğretmen" } },
  }]);
  assert.equal((await patch({ coachName: "", coachTitle: "" })).status, 200);
  auth.ok = false;
  auth.response = new Response(null, { status: 401 });
  assert.equal((await patch(valid)).status, 401);
  assert.equal(changes.length, 2);
});

test("profile shows the account's 30-day reset in Türkiye time and matching support cards", async () => {
  const react = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const plans = await import("../lib/plans.ts");
  const render = (component, props) => renderToStaticMarkup(react.createElement(component, props));
  const deps = {
    react, "react/jsx-runtime": await import("react/jsx-runtime"), "next/link": {},
    "react-icons/fi": await import("react-icons/fi"), "react-icons/fa": await import("react-icons/fa"),
    "./PrivacyNotice": { default: () => null }, "@/utils/staff-label": { coachSignature },
    sonner: {}, "@/lib/plans": plans,
  };
  const profile = supportWhatsApp => load("components/PlanUsage", {
    ...deps, "@/lib/contact": { supportEmail: "support@example.invalid", supportWhatsApp },
  }, ".tsx");
  const { default: Profile, UsageCards } = profile("https://wa.me/905550000000");
  const html = render(Profile, { pending: true });
  assert.match(html, /mailto:support@example.invalid/);
  assert.match(html, /Geri Bildirim \/ Destek/);
  assert.match(html, /Geri Bildirim \/ WhatsApp/);
  assert.match(html, /WhatsApp üzerinden mesaj gönder/);
  assert.match(html, /href="https:\/\/wa.me\/905550000000"/);
  assert.doesNotMatch(html.replace(/<[^>]+>/g, ""), /905550000000/);
  assert.equal(html.match(/shrink-0 text-lg text-slate-400/g)?.length, 2);
  assert.doesNotMatch(render(profile(null).default, { pending: true }), /WhatsApp|wa.me/);
  const start = new Date("2026-12-15T14:30:00Z");
  for (const plan of ["free", "pro"]) {
    const usage = plans.planUsage(plan, 2, 4, plans.nextScanReset(start), start);
    const cards = render(UsageCards, { usage });
    assert.match(cards, /AI karne taraması \(30 günlük dönem\)/);
    assert.match(cards, /Yalnızca başarılı taramalar sayılır\. Sayaç 30 günde bir sıfırlanır\./);
    assert.match(cards, /Sonraki sıfırlama · 14 Ocak 17:30 \(TSİ\)/);
    if (plan === "free") {
      assert.match(cards, /2 \/ 3 kullanım/);
      assert.match(cards, /4 \/ 6 kullanım/);
    } else {
      assert.equal(cards.match(/Sınırsız/g)?.length, 2);
    }
  }
});

test("Free and Pro reserve before parse, refund failures and return fresh usage on the next profile GET", async t => {
  const previous = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "test-only";
  t.after(() => {
    if (previous == null) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previous;
  });
  const plans = await import("../lib/plans.ts");
  const reset = plans.nextScanReset();
  const query = value => ({ select: () => ({ lean: async () => value }) });
  for (const plan of ["free", "pro"]) {
    const auth = { ok: true, teacherId: "own", plan };
    const start = plan === "free" ? 5 : 7;
    let used = start;
    const staff = {
      findOne: filter => query(filter.$or ? null : { plan, aiScanResetAt: reset, aiScanCount: used }),
      findOneAndUpdate(filter, update) {
        assert.equal(filter.$or?.[0].aiScanCount.$lt, plan === "free" ? 6 : undefined);
        used += update.$inc.aiScanCount;
        return query({ aiScanResetAt: reset });
      },
      async updateOne(filter, update) {
        assert.equal(filter.aiScanResetAt, reset);
        assert.equal(filter._id, auth.teacherId);
        used += update.$inc.aiScanCount;
      },
    };
    const models = {
      "@/models/Staff": { default: staff },
      "@/models/Student": { default: { countDocuments: async () => 2 } },
    };
    const quotas = load("lib/quotas", {
      ...models, mongoose: {}, "@/lib/accounts": { studentScope: () => ({}) }, "@/lib/plans": plans,
    });
    const deps = {
      ...models, "@/lib/api-auth": { requireTeacherSession: async () => auth },
      "@/lib/api": load("lib/api", { "next/server": { NextResponse: Response }, mongoose: {} }),
      "@/lib/quotas": quotas,
    };
    const { GET } = load("app/api/profile/route", { ...deps, zod: { z }, "@/utils/staff-label": { coachSignature } });
    const profile = async () => {
      const response = await GET(new Request("https://example.invalid/api/profile"));
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      return response.json();
    };
    let status;
    const { POST } = load("app/api/mock-exams/parse/route", {
      ...deps, "@/lib/mongo": {}, "@/lib/staff": { isProAllowlisted: () => false },
      "@/lib/rate-limit": { consumeRateLimit: () => ({ ok: true }) },
      "@/lib/scan": { readScan: async () => {
        assert.equal(used, start + 1);
        return status === 200 ? { data: { ok: true } } : { status, error: "test" };
      } },
    });
    assert.equal((await profile()).aiScanCount, start);
    for (status of [429, 503, 504, 499, 422, 200]) {
      const body = new FormData();
      body.set("file", new File(["%PDF-sample"], "sample.pdf", { type: "application/pdf" }));
      body.set("free", "true");
      const response = await POST(new Request("https://example.invalid/api/mock-exams/parse", { method: "POST", body }));
      assert.equal(response.status, status);
      const usage = await profile();
      const expected = status === 200 ? start + 1 : start;
      assert.equal(used, expected);
      assert.equal(usage.aiScanCount, expected);
      assert.equal(usage.remainingScans, plan === "free" ? 6 - expected : null);
    }
  }
});
