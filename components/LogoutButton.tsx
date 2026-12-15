"use client";

import { signOut } from "next-auth/react";
import { FiLogOut } from "react-icons/fi";

export default function LogoutButton({ profile = false }: { profile?: boolean }) {
  return (
    <button
      onClick={() => signOut({ callbackUrl: "/" })}
      className={
        profile
          ? "mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm font-semibold text-red-600 hover:bg-red-50"
          : "flex items-center gap-2 whitespace-nowrap text-sm text-slate-500 hover:text-red-600 transition-colors font-medium px-3 sm:px-4 py-2.5 rounded-xl hover:bg-red-50 border border-transparent hover:border-red-100 shrink-0"
      }
    >
      <FiLogOut className="text-lg" />
      {profile ? "Çıkış Yap" : "Çıkış"}
    </button>
  );
}
