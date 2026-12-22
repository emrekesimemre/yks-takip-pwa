"use client";

import { signIn } from "next-auth/react";
import { FcGoogle } from "react-icons/fc";
import { FiArrowUpRight } from "react-icons/fi";

export default function LoginButton({ compact = false }: { compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => signIn("google", { callbackUrl: "/" })}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors ${compact
        ? "min-h-11 border border-slate-200 bg-white px-4 text-sm text-slate-800 hover:bg-slate-50"
        : "min-h-13 bg-blue-600 px-5 py-3 text-[15px] text-white shadow-sm hover:bg-blue-700"}`}
    >
      {compact ? (
        <>Giriş Yap <FiArrowUpRight aria-hidden="true" size={17} /></>
      ) : (
        <>
          <span className="rounded-full bg-white p-1"><FcGoogle aria-hidden="true" size={18} /></span>
          Google ile Ücretsiz Başla
        </>
      )}
    </button>
  );
}
