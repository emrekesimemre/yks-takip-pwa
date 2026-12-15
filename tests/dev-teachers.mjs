// Run explicitly after npm run seed:dev with the local Next.js server running.
import assert from "node:assert/strict";
import { devTeachers } from "../lib/dev-login.ts";

async function login(teacher) {
  const cookies = new Map();
  async function request(path, init = {}) {
    const cookie = [...cookies].map(([k,v]) => k + "=" + v).join("; ");
    const res = await fetch("http://localhost:3000" + path, {
      ...init, redirect: "manual", headers: { ...init.headers, cookie },
    });
    for (const item of res.headers.getSetCookie()) {
      const [pair] = item.split(";");
      cookies.set(pair.slice(0, pair.indexOf("=")), pair.slice(pair.indexOf("=") + 1));
    }
    return res;
  }
  const { csrfToken } = await (await request("/api/auth/csrf")).json();
  const res = await request("/api/auth/callback/dev-teacher", {
    method: "POST", body: new URLSearchParams({ csrfToken, teacher, json: "true" }),
  });
  assert.equal(res.status, teacher === "unknown" ? 401 : 200);
  return request;
}

const home = await (await fetch("http://localhost:3000")).text();
assert.ok(home.includes("Geliştirici Modu"));
assert.ok(home.includes("Gizlilik ve KVKK Aydınlatma Notu"));
assert.ok(home.includes("mentorapp.destek@gmail.com"));
for (const { name } of devTeachers) assert.ok(home.includes(name));
await login("unknown");
const sessions = [];
for (const { id, email } of devTeachers) {
  const request = await login(id);
  const { user } = await (await request("/api/auth/session")).json();
  assert.equal(user.email, email);
  assert.equal(user.isAdmin, false);
  assert.equal((await request("/dashboard")).status, 200);
  const list = await (await request("/api/students")).json();
  assert.ok(list.length >= 3 && list.every(s => s.teacherEmail === email));
  assert.ok(user.staffId && list.every(s => s.teacherId === user.staffId));
  const profile = await (await request("/api/profile")).json();
  assert.equal(profile.plan, "pro");
  assert.equal(profile.activeStudents, list.filter(s => !s.archivedAt).length);
  const samples = list.filter(s => s.weeklySelectedTopics.length &&
    ["TYT", "AYT"].every(type => s.mockExams.some(e => e.type === type)));
  assert.ok(samples.length >= 3);
  const [sample] = samples;
  const path = "/api/students/" + sample._id;
  assert.equal((await request(path)).status, 200);
  sessions.push({ request, path, sample });
  console.log(id, list.length, "öğrenci, denemeler ve haftalık plan doğrulandı.");
}
for (const { request } of sessions) {
  const { path, sample } = sessions.find(s => s.request !== request);
  assert.equal((await request(path)).status, 404);
  const res = await request(path, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ progressVersion: sample.progressVersion,
      weeklySelectedTopics: sample.weeklySelectedTopics, mockExams: sample.mockExams }),
  });
  assert.equal(res.status, 409);
}
console.log("Karşılıklı okuma ve güncelleme reddedildi.");
