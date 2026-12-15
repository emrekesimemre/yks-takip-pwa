"use client";

import PlanUsage from "@/components/PlanUsage";

import { useState } from "react";
import AnimatedModal from "@/components/ui/AnimatedModal";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import PanelSwitcher from "@/components/PanelSwitcher";
import { BrandIconMark } from "@/lib/brand-icon";

type Props = {
  userName?: string | null;
  isAdmin: boolean;
  isTeacher: boolean;
};

export default function AppHeader({ userName, isAdmin, isTeacher }: Props) {
  const [profile, setProfile] = useState(false);
  const pathname = usePathname();
  const isStudentPage = pathname.startsWith("/dashboard/student/");

  return (
    <>
      <header
        className={`glass-header sticky top-0 z-40 print:hidden ${pathname === "/dashboard" || isStudentPage ? "max-md:hidden" : ""}`}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2 min-w-0">
          <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
            <BrandIconMark size={44} className="shrink-0" />
            <div className="hidden sm:block">
              <div className="font-bold text-lg text-slate-900 tracking-tight leading-none">
                MentorApp
              </div>
              <div className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">
                Öğrenci Yönetimi
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <PanelSwitcher isAdmin={isAdmin} isTeacher={isTeacher} active="teacher" />
            {isStudentPage && (
              <Link
                href="/dashboard"
                className="hidden md:inline-flex text-sm font-medium text-slate-600 hover:text-blue-600 px-2 sm:px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors whitespace-nowrap"
              >
                ← Öğrenciler
              </Link>
            )}
            {isTeacher && (
              <button
                aria-label="Profil ve planım"
                title="Profil ve planım"
                onClick={() => setProfile(true)}
                className="hidden md:flex items-center gap-2 pl-3 border-l border-slate-200"
              >
                <span className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center text-sm font-bold text-blue-700">
                  {(userName || "Profil").charAt(0).toUpperCase()}
                </span>
                <span className="text-sm font-medium text-slate-700 max-w-[140px] truncate">
                  {userName || "Profil"}
                </span>
              </button>
            )}
            {!(isAdmin && isTeacher) && <LogoutButton />}
          </div>
        </div>
      </header>
      <AnimatedModal
        isOpen={profile}
        onClose={() => setProfile(false)}
        className="w-full max-w-sm max-h-[85dvh] overflow-y-auto rounded-2xl bg-white p-5"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold">Profil</h2>
          <button className="btn-secondary" onClick={() => setProfile(false)}>
            Kapat
          </button>
        </div>
        {profile && <PlanUsage />}
      </AnimatedModal>
    </>
  );
}
