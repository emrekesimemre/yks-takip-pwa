"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FiChevronRight, FiGrid, FiMail } from "react-icons/fi";
import { supportEmail } from "@/lib/contact";
import { FREE, type Usage } from "@/lib/plans";

const actionRow =
  "flex min-h-16 w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50";

export default function PlanUsage({
  showAdmin = false,
  pending = false,
}: {
  showAdmin?: boolean;
  pending?: boolean;
}) {
  return (
    <div className="space-y-3">
      {pending ? <UsageCards usage={null} /> : <UsageDetails />}
      <a href={`mailto:${supportEmail}?subject=MentorApp%20geri%20bildirim`} className={actionRow}>
        <FiMail aria-hidden="true" className="shrink-0 text-lg text-blue-600" />
        <span className="min-w-0 flex-1">
          Geri Bildirim / Destek
          <span className="mt-0.5 block wrap-anywhere text-xs font-normal text-slate-500">
            {supportEmail}
          </span>
        </span>
        <FiChevronRight aria-hidden="true" className="shrink-0 text-lg text-slate-400" />
      </a>
      {showAdmin && (
        <Link href="/admin" className={actionRow}>
          <FiGrid aria-hidden="true" className="shrink-0 text-lg text-blue-600" />
          <span className="flex-1">Yönetici paneli</span>
          <FiChevronRight aria-hidden="true" className="shrink-0 text-lg text-slate-400" />
        </Link>
      )}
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
  return <UsageCards usage={usage} />;
}

function UsageCards({ usage }: { usage: Usage | null }) {
  const free = usage?.plan === "free";
  const renewal =
    usage &&
    new Date(usage.aiScanResetAt).toLocaleString("tr-TR", {
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      month: "long",
      timeZone: "Europe/Istanbul",
    });
  return (
    <section aria-busy={!usage} className="space-y-3 border-y border-slate-200 py-4 text-sm">
      {!usage && (
        <span className="sr-only" role="status">
          Plan bilgileri yükleniyor…
        </span>
      )}
      <h3 className="flex items-center justify-between font-semibold text-slate-900">
        Planım
        {usage ? (
          <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-700">
            {free ? "Ücretsiz" : "Pro"}
          </span>
        ) : (
          <span
            aria-hidden="true"
            className="h-7 w-20 animate-pulse rounded-full bg-slate-200 motion-reduce:animate-none"
          />
        )}
      </h3>
      <dl className="space-y-3">
        {(
          [
            ["Aktif öğrenci", usage?.activeStudents, usage?.remainingStudents, FREE.students],
            ["AI karne taraması (30 gün)", usage?.aiScanCount, usage?.remainingScans, FREE.scans],
          ] as const
        ).map(([label, used, remaining, limit]) => (
          <div key={label} className="rounded-xl bg-slate-50 p-3">
            <dt className="font-medium text-slate-700">{label}</dt>
            <dd className="mt-1 flex min-h-5 flex-wrap items-center justify-between gap-2 text-slate-600">
              {usage ? (
                <>
                  <span>
                    {used}
                    {free && ` / ${limit}`} kullanım
                  </span>
                  <strong className={remaining === 0 ? "text-amber-700" : "text-blue-700"}>
                    {free ? `${remaining} hak kaldı` : "Sınırsız"}
                  </strong>
                </>
              ) : (
                <span
                  aria-hidden="true"
                  className="flex w-full animate-pulse justify-between motion-reduce:animate-none"
                >
                  <span className="h-3 w-1/3 rounded bg-slate-200" />
                  <span className="h-3 w-1/4 rounded bg-slate-200" />
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <div className="min-h-12 text-xs leading-4 text-slate-600">
        {usage ? (
          free ? (
            `Tarama hakları ${renewal} itibarıyla yenilenir. Arşivlenen öğrenciler kotaya dahil edilmez.`
          ) : (
            `Tarama sayacı ${renewal} itibarıyla sıfırlanır. Pro planınızda tarama sınırı yoktur.`
          )
        ) : (
          <div aria-hidden="true" className="animate-pulse space-y-2 pt-1 motion-reduce:animate-none">
            <div className="h-2 w-full rounded bg-slate-200" />
            <div className="h-2 w-2/3 rounded bg-slate-200" />
          </div>
        )}
      </div>
    </section>
  );
}
