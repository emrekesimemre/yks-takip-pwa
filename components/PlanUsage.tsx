"use client";

import { useEffect, useState } from "react";
import { supportEmail } from "@/lib/contact";
import { FREE, type Usage } from "@/lib/plans";

export default function PlanUsage() {
  return (
    <div className="space-y-4">
      <UsageDetails />
      <a
        href={`mailto:${supportEmail}?subject=MentorApp%20geri%20bildirim`}
        className="btn-secondary flex w-full justify-center"
      >
        Geri Bildirim / Destek
      </a>
      <p className="break-all text-center text-xs text-slate-600">{supportEmail}</p>
    </div>
  );
}

function UsageDetails() {
  const [usage, setUsage] = useState<Usage | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/profile", { cache: "no-store", signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) setUsage(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [attempt]);

  if (failed)
    return (
      <div role="alert">
        Plan bilgileri alınamadı.{" "}
        <button
          className="font-semibold text-blue-700"
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          Tekrar dene
        </button>
      </div>
    );
  if (!usage) return <p role="status">Plan bilgileri yükleniyor…</p>;

  const free = usage.plan === "free";
  const renewal = new Date(usage.aiScanResetAt).toLocaleString("tr-TR", {
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    month: "long",
    timeZone: "Europe/Istanbul",
  });
  return (
    <section className="space-y-3 border-y border-slate-200 py-4 text-sm">
      <h3 className="flex items-center justify-between font-semibold text-slate-900">
        Planım
        <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-700">
          {free ? "Ücretsiz" : "Pro"}
        </span>
      </h3>
      <dl className="space-y-3">
        {[
          ["Aktif öğrenci", usage.activeStudents, usage.remainingStudents, FREE.students],
          ["AI karne taraması (30 gün)", usage.aiScanCount, usage.remainingScans, FREE.scans],
        ].map(([label, used, remaining, limit]) => (
          <div key={label} className="rounded-xl bg-slate-50 p-3">
            <dt className="font-medium text-slate-700">{label}</dt>
            <dd className="mt-1 flex flex-wrap justify-between gap-2 text-slate-600">
              <span>
                {used}
                {free && ` / ${limit}`} kullanım
              </span>
              <strong className={remaining === 0 ? "text-amber-700" : "text-blue-700"}>
                {free ? `${remaining} hak kaldı` : "Sınırsız"}
              </strong>
            </dd>
          </div>
        ))}
      </dl>
      {free && (
        <p className="text-xs leading-5 text-slate-600">
          Tarama hakları {renewal} itibarıyla yenilenir. Arşivlenen öğrenciler kotaya dahil edilmez.
        </p>
      )}
    </section>
  );
}
