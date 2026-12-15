"use client";

import FieldSelect from "@/components/ui/FieldSelect";

import { MobileStudentsSkeleton } from "./ui/StudentSkeletons";
import StudentStartCard from "./StudentStartCard";
import PlanUsage from "@/components/PlanUsage";

import { useAndroidBack } from "@/components/ui/useAndroidBack";

import { useSearchParams } from "next/navigation";
import MobileNav, { tabs, type Tab } from "./MobileNav";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useMemo, useState } from "react";
import {
  FiArchive,
  FiArrowUpRight,
  FiCamera,
  FiChevronDown,
  FiChevronRight,
  FiEdit2,
  FiPlus,
  FiSearch,
  FiTarget,
  FiUser,
  FiUsers,
} from "react-icons/fi";
import { useStudentStore, type Student } from "@/store/useStudentStore";
import { weeklyFlags, todayTR } from "@/utils/academic";
import { describeWeek, weekTotals } from "@/utils/weekly";
import { calculateExamTotalNet } from "@/utils/deneme";
import { BrandIconMark } from "@/lib/brand-icon";
import LogoutButton from "./LogoutButton";

const recentExamLimit = 4;
const filters = {
  all: "Tüm aktifler",
  behind: "Hedefi eksik",
  missing: "Plansız",
  overdue: "Görüşme bekleyen",
  archive: "Arşiv",
};
type Filter = keyof typeof filters;

type Props = {
  loading?: boolean;
  students: Student[];
  onAction: (action: { student: Student; action: "archive" | "restore" | "delete" }) => void;
  formatGrade: (grade?: string, field?: string) => string;
};

const card = "rounded-2xl border border-slate-200/80 bg-white shadow-sm";
const field = "min-h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm";
const detail = (s: Student) => "/dashboard/student/" + s._id;
const lower = (s: string) => s.toLocaleLowerCase("tr-TR");

export default function MobileDashboard({ loading = false, students, onAction, formatGrade }: Props) {
  const { data, status } = useSession();
  const { setAddModalOpen, setEditingStudent } = useStudentStore();
  const view = useSearchParams().get("view");
  const tab = tabs.find(([key]) => key === view)?.[0] ?? "summary";
  useAndroidBack(tab !== "summary", () => navigate("summary"));
  const [query, setQuery] = useState("");
  const [grade, setGrade] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const today = todayTR();
  const active = useMemo(() => students.filter((s) => !s.archivedAt), [students]);
  const empty = active.length === 0;
  const showArchive = tab === "list" && (empty || filter === "archive");
  const rows = useMemo(
    () =>
      active.map((student) => {
        const week = weekTotals(describeWeek(student));
        return {
          student,
          week,
          flags: weeklyFlags(student, today, week),
        };
      }),
    [active, today],
  );
  const behind = rows.filter((r) => r.flags.behind);
  const visibleBehind = behind.slice(0, 3);
  const [showAllExams, setShowAllExams] = useState(false);
  const exams = useMemo(
    () =>
      active
        .flatMap((student) => (student.mockExams ?? []).map((exam) => ({ student, exam })))
        .sort(
          (a, b) =>
            (b.exam.addedAt ?? "").localeCompare(a.exam.addedAt ?? "") ||
            b.exam.date.localeCompare(a.exam.date),
        ),
    [active],
  );
  const remainingExams = exams.length - recentExamLimit;
  const recent = showAllExams ? exams : exams.slice(0, recentExamLimit);
  const hasUploadTimes = recent.some((e) => e.exam.addedAt);
  const matches = (s: Student) =>
    lower(s.name).includes(lower(query.trim())) && (!grade || (s.grade || "12") === grade);
  const archived = students.filter((s) => s.archivedAt && matches(s));
  const visible = rows.filter(
    ({ student, flags }) => matches(student) && (tab === "quick" || (filter !== "archive" && flags[filter])),
  );

  function navigate(next: Tab, selected: Filter = "all") {
    const url = new URL(window.location.href);
    if (next === "summary") url.searchParams.delete("view");
    else url.searchParams.set("view", next);
    window.history.replaceState(null, "", url);
    setQuery("");
    setGrade("");
    setFilter(selected);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  return (
    <div className="mobile-dashboard mx-auto max-w-lg px-1 pt-[env(safe-area-inset-top)] pb-24 text-slate-900 md:hidden">
      <header className="mb-6 flex items-center gap-2.5">
        <BrandIconMark size={38} />
        <div className="flex-1">
          <div className="font-bold tracking-tight">MentorApp</div>
          <div className="text-xs text-slate-500">
            {new Date(today).toLocaleDateString("tr-TR", {
              day: "numeric",
              month: "long",
              weekday: "long",
              timeZone: "Europe/Istanbul",
            })}
          </div>
        </div>
        <button
          className="grid size-11 place-items-center rounded-full border border-blue-100 bg-blue-100 font-bold text-blue-800"
          aria-label="Profili aç"
          onClick={() => navigate("profile")}
        >
          {data?.user?.name?.charAt(0) || <FiUser />}
        </button>
      </header>
      <h1 className="mb-4 text-2xl font-bold tracking-tight">
        {{ summary: "Bugünün özeti", list: "Öğrencilerim", quick: "Hızlı işlem", profile: "Profil" }[tab]}
      </h1>

      {loading && tab !== "profile" && <MobileStudentsSkeleton tab={tab} />}

      {!loading && empty && (tab === "summary" || tab === "list") && (
        <StudentStartCard onAdd={() => {
          setQuery("");
          setGrade("");
          setFilter("all");
          setEditingStudent(null);
          setAddModalOpen(true);
        }} />
      )}

      {tab === "summary" && !empty && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <button
              className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 p-4 text-left text-white shadow-sm"
              onClick={() => navigate("list")}
            >
              <span className="flex items-center justify-between">
                <FiUsers size={21} />
                <FiArrowUpRight />
              </span>
              <strong className="mt-3 block text-3xl">{active.length}</strong>
              <span className="text-sm">Aktif öğrenci</span>
            </button>
            <button className={card + " p-4 text-left"} onClick={() => navigate("list", "behind")}>
              <span className="flex items-center justify-between text-orange-600">
                <FiTarget size={21} />
                <FiArrowUpRight />
              </span>
              <strong className="mt-3 block text-3xl">{behind.length}</strong>
              <span className="text-sm">Hedefi eksik</span>
            </button>
          </div>
          <div className="mt-5 flex items-center justify-between gap-2">
            <h2 className="flex flex-wrap items-center gap-x-2 font-bold">
              Haftalık hedefler
              {visibleBehind.length < behind.length && (
                <span className="whitespace-nowrap text-xs font-medium text-slate-500">
                  {visibleBehind.length} / {behind.length}
                </span>
              )}
            </h2>
            <button
              className="min-h-11 shrink-0 text-sm font-semibold text-blue-700"
              onClick={() => navigate("list", "behind")}
            >
              Tüm eksikler
            </button>
          </div>
          <div className={card + " divide-y divide-slate-100 px-4"}>
            {visibleBehind.map(({ student, week }) => (
              <Link className="block py-3" key={student._id} href={detail(student)}>
                <div className="mb-2 flex items-center gap-2 text-sm">
                  <span className="flex-1 truncate font-semibold">{student.name}</span>
                  <span className="text-xs text-slate-600">
                    {week.actual} / {week.target} soru
                  </span>
                  <FiChevronRight className="text-slate-400" />
                </div>
                <div className="h-1.5 rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-500"
                    style={{ width: (week.percent ?? 0) + "%" }}
                  />
                </div>
              </Link>
            ))}
            {!behind.length && <p className="py-4 text-sm text-slate-600">Eksik soru hedefi yok.</p>}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(["missing", "overdue"] as const).map((key) => (
              <button
                key={key}
                className="min-h-11 rounded-xl bg-blue-50 text-xs font-semibold text-blue-800"
                onClick={() => navigate("list", key)}
              >
                {filters[key]} · {rows.filter((r) => r.flags[key]).length}
              </button>
            ))}
          </div>
          <h2 className="mb-3 mt-6 flex items-center justify-between gap-2 font-bold">
            {hasUploadTimes ? "Son eklenen denemeler" : "Son denemeler"}
            {remainingExams > 0 && (
              <span className="shrink-0 text-xs font-medium text-slate-500">
                {recent.length} / {exams.length}
              </span>
            )}
          </h2>
          <div className={card + " divide-y divide-slate-100 px-4"}>
            {recent.map(({ student, exam }) => (
              <Link
                key={student._id + ":" + exam.id}
                href={detail(student) + "?open=exams"}
                className="flex items-center gap-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{student.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {exam.name} · {exam.date.split("-").reverse().join(".")}
                  </p>
                </div>
                <span className="text-sm font-bold text-teal-700">
                  {calculateExamTotalNet(exam).toLocaleString("tr-TR")} net
                </span>
                <FiChevronRight className="text-slate-400" />
              </Link>
            ))}
            {!recent.length && <p className="py-4 text-sm text-slate-600">Henüz deneme eklenmedi.</p>}
            {remainingExams > 0 && (
              <button
                type="button"
                aria-expanded={showAllExams}
                onClick={() => setShowAllExams((open) => !open)}
                className="flex min-h-11 w-full items-center justify-center gap-2 text-sm font-semibold text-blue-700"
              >
                {showAllExams ? "Daha az göster" : `${remainingExams} deneme daha göster`}
                <FiChevronDown aria-hidden="true" className={showAllExams ? "rotate-180" : ""} />
              </button>
            )}
          </div>
        </>
      )}

      {!loading && ((tab === "list" && students.length > 0) || tab === "quick") && (
        <>
          {empty && showArchive && <h2 className="mb-3 font-semibold">Arşivdeki öğrenciler</h2>}
          {tab === "quick" && (
            <>
              <button className="btn-primary mb-6 w-full" onClick={() => setAddModalOpen(true)}>
                <FiPlus /> Yeni öğrenci ekle
              </button>
              <h2 className="mb-3 flex items-center gap-2 font-semibold">
                <FiCamera /> Karne taranacak öğrenciyi seç
              </h2>
            </>
          )}
          <label className={card + " field-group flex min-h-12 items-center gap-2 px-3 transition-colors"}>
            <FiSearch className="text-slate-500" />
            <input
              type="search"
              aria-label="Öğrenci ara"
              placeholder="Öğrenci ara"
              className="min-w-0 flex-1 bg-transparent py-3"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="mt-3 flex gap-2">
            {tab === "list" && !empty && (
              <FieldSelect
                label="Öğrenci durumu"
                className={field + " flex-1"}
                value={filter}
                onChange={(value) => setFilter(value as Filter)}
                options={Object.entries(filters).map(([value, label]) => ({ value, label }))}
              />
            )}
            <FieldSelect
              label="Sınıf"
              className={field + " flex-1"}
              value={grade}
              onChange={(value) => setGrade(value)}
              options={[
                { value: "", label: "Tüm sınıflar" },
                ...["9", "10", "11", "12", "mezun"].map(value => ({ value, label: formatGrade(value) })),
              ]}
            />
          </div>
          <div className="mt-4 space-y-3">
            {showArchive
              ? archived.map((student) => (
                  <div key={student._id} className={card + " p-4"}>
                    <strong>{student.name}</strong>
                    <div className="flex justify-between text-sm">
                      <button
                        className="min-h-11 text-blue-700"
                        onClick={() => onAction({ student, action: "restore" })}
                      >
                        Arşivden çıkar
                      </button>
                      <button
                        className="min-h-11 text-red-700"
                        onClick={() => onAction({ student, action: "delete" })}
                      >
                        Kalıcı sil
                      </button>
                    </div>
                  </div>
                ))
              : visible.map(({ student, week }) => (
                  <article key={student._id} className={card}>
                    <Link
                      className="flex items-center gap-3 p-4"
                      href={detail(student) + (tab === "quick" ? "?open=scan" : "")}
                    >
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-indigo-50 font-bold text-indigo-700">
                        {student.name.charAt(0)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate font-bold">{student.name}</h2>
                        <p className="truncate text-xs text-slate-500">
                          {formatGrade(student.grade, student.field)} ·{" "}
                          {student.target || "Hedef belirtilmedi"}
                        </p>
                      </div>
                      {tab === "quick" ? <FiCamera className="text-blue-600" /> : <FiChevronRight />}
                    </Link>
                    {tab === "list" && (
                      <div className="mx-4 flex items-center border-t border-slate-100">
                        <Link
                          className="flex-1 py-4 text-xs font-medium text-slate-600"
                          href={detail(student)}
                        >
                          {week.target
                            ? "Bu hafta · " + week.actual + " / " + week.target + " soru"
                            : "Soru hedefi yok"}
                        </Link>
                        <button
                          className="grid size-11 place-items-center text-slate-600"
                          aria-label={student.name + " düzenle"}
                          onClick={() => setEditingStudent(student)}
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          className="grid size-11 place-items-center text-slate-600"
                          aria-label={student.name + " arşivle"}
                          onClick={() => onAction({ student, action: "archive" })}
                        >
                          <FiArchive />
                        </button>
                      </div>
                    )}
                  </article>
                ))}
            {!(showArchive ? archived : visible).length && (
              <p className="py-6 text-center text-slate-500">Öğrenci bulunamadı.</p>
            )}
          </div>
        </>
      )}

      {tab === "profile" && (
        <>
          <section className={card + " space-y-3 p-5"}>
            {status === "loading" ? (
              <div aria-hidden="true" className="animate-pulse space-y-3 motion-reduce:animate-none">
                <div className="h-6 w-36 rounded bg-slate-200" />
                <div className="h-5 w-48 max-w-full rounded bg-slate-200" />
              </div>
            ) : (
              <>
                <h2 className="wrap-anywhere font-bold">{data?.user?.name || "Öğretmen"}</h2>
                <p className="wrap-anywhere text-sm text-slate-600">{data?.user?.email}</p>
              </>
            )}
            <PlanUsage pending={loading} showAdmin={data?.user?.isAdmin} />
          </section>
          <LogoutButton profile />
        </>
      )}

      <MobileNav tab={tab} navigate={navigate} />
    </div>
  );
}
