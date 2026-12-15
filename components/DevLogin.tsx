"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";

export default function DevLogin({ teachers }: { teachers: { id: string; name: string }[] }) {
  const [pending, setPending] = useState("");
  const [failed, setFailed] = useState(false);

  async function login(teacher: string) {
    setPending(teacher);
    setFailed(false);
    try {
      const result = await signIn("dev-teacher", {
        teacher, redirect: false, callbackUrl: "/dashboard",
      });
      if (result?.ok && !result.error && result.url) {
        window.location.assign(result.url);
        return;
      }
    } catch {
      // Show the same recovery instructions for network and sign-in errors.
    }
    setPending("");
    setFailed(true);
  }

  return (
    <fieldset className="border-t border-slate-300 pt-2" disabled={!!pending}>
      <legend className="mx-auto px-2 text-sm font-semibold text-slate-700">Geliştirici Modu</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {teachers.map(({ id, name }) => (
          <button key={id} type="button" onClick={() => login(id)}
            className="rounded-xl bg-blue-700 px-3 py-3 text-sm font-medium text-white disabled:opacity-60">
            {pending === id ? "Giriş yapılıyor…" : name}
          </button>
        ))}
      </div>
      {failed && <p role="alert" className="mt-2 text-sm text-red-800">
        Giriş yapılamadı. Dev bağlantısını ve npm run seed:dev adımını kontrol edin.
      </p>}
    </fieldset>
  );
}
