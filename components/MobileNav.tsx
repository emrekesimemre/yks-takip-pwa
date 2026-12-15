"use client";

import { FiGrid, FiUsers, FiPlusCircle, FiUser } from "react-icons/fi";

export const tabs = [
  ["summary", "Özet", FiGrid],
  ["list", "Öğrenciler", FiUsers],
  ["quick", "Hızlı İşlem", FiPlusCircle],
  ["profile", "Profil", FiUser],
] as const;

export type Tab = (typeof tabs)[number][0];

export default function MobileNav({ tab, navigate }: { tab: Tab; navigate: (tab: Tab) => void }) {
  return (
    <nav
      aria-label="Öğretmen menüsü"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_18px_#17255408] print:hidden"
    >
      {tabs.map(([key, label, Icon]) => (
        <button
          key={key}
          aria-current={tab === key ? "page" : undefined}
          onClick={() => navigate(key)}
          className="flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold text-slate-500 aria-[current=page]:text-blue-700"
        >
          <Icon size={22} strokeWidth={tab === key ? 2.5 : 1.8} />
          {label}
        </button>
      ))}
    </nav>
  );
}
