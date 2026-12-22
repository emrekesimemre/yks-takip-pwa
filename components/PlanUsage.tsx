"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FiChevronRight, FiGrid, FiMail } from "react-icons/fi";
import { supportEmail, supportWhatsApp } from "@/lib/contact";
import { FaWhatsapp } from "react-icons/fa";
import PrivacyNotice from "./PrivacyNotice";
import { coachSignature } from "@/utils/staff-label";
import { toast } from "sonner";
import { FREE, type Usage } from "@/lib/plans";

const actionRow =
  "flex min-h-16 w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50";

const supportCards = [
  {
    title: "Geri Bildirim / Destek", description: supportEmail,
    href: `mailto:${supportEmail}?subject=MentorApp%20geri%20bildirim`,
    Icon: FiMail, color: "text-blue-600",
  },
  {
    title: "Geri Bildirim / WhatsApp", description: "WhatsApp üzerinden mesaj gönder",
    href: supportWhatsApp, external: true,
    Icon: FaWhatsapp, color: "text-emerald-700",
  },
];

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
      {supportCards.map(({ title, description, href, Icon, color, external }) => href && (
        <a key={title} href={href} className={actionRow}
          target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
          <Icon aria-hidden="true" className={`shrink-0 text-lg ${color}`} />
          <span className="min-w-0 flex-1">
            {title}
            <span className="mt-0.5 block wrap-anywhere text-xs font-normal text-slate-500">
              {description}
            </span>
          </span>
          <FiChevronRight aria-hidden="true" className="shrink-0 text-lg text-slate-400" />
        </a>
      ))}
      <PrivacyNotice />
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

type Signature = { coachName: string; coachTitle: string };

function SignatureForm({ profile }: { profile: Signature }) {
  const [name, setName] = useState(profile.coachName ?? "");
  const [title, setTitle] = useState(profile.coachTitle ?? "");
  const [saving, setSaving] = useState(false);

  return (
    <form className="mt-3 text-sm" onSubmit={async event => {
      event.preventDefault();
      if (saving) return;
      setSaving(true);
      try {
        const response = await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ coachName: name.trim(), coachTitle: title.trim() }),
        });
        if (!response.ok) {
          toast.error((await response.json()).error || "İmza kaydedilemedi.");
          return;
        }
        const saved: Signature = await response.json();
        setName(saved.coachName);
        setTitle(saved.coachTitle);
        toast.success("Koç imzası kaydedildi.");
      } catch {
        toast.error("İmza kaydedilemedi. Tekrar deneyin.");
      } finally {
        setSaving(false);
      }
    }}>
      <fieldset disabled={saving} className="min-w-0 space-y-2">
        <legend className="font-semibold">Koç imzası</legend>
        <label className="block">Ad soyad
          <input className="input-premium" value={name} onChange={e => setName(e.target.value)} maxLength={80} />
        </label>
        <label className="block">Unvan
          <input className="input-premium" value={title} onChange={e => setTitle(e.target.value)}
            maxLength={80} placeholder="Rehber Öğretmen" />
        </label>
        <p className="text-xs leading-5 text-slate-600">Veli raporlarında ve e-postalarda görünecek imza
          <strong className="block wrap-anywhere">{coachSignature(name, title)}</strong>
        </p>
        <button type="submit" className="btn-primary">{saving ? "Kaydediliyor…" : "İmzayı kaydet"}</button>
      </fieldset>
    </form>
  );
}

function UsageDetails() {
  const [usage, setUsage] = useState<(Usage & Signature) | null>(null);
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
  return <>
    <UsageCards usage={usage} />
    {usage && <SignatureForm profile={usage} />}
  </>;
}

export function UsageCards({ usage }: { usage: Usage | null }) {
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
            ["AI karne taraması (30 günlük dönem)", usage?.aiScanCount, usage?.remainingScans, FREE.scans],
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
          <>
            <p>Yalnızca başarılı taramalar sayılır. Sayaç 30 günde bir sıfırlanır.</p>
            <p className="font-medium">Sonraki sıfırlama · {renewal} (TSİ)</p>
            <p>{free ? "Arşivlenen öğrenciler kotaya dahil edilmez." : "Pro planınızda tarama sınırı yoktur."}</p>
          </>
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
