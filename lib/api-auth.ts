import { getServerSession } from "next-auth";
import { lookupTeacher, studentScope, type Teacher } from "@/lib/accounts";
import { authOptions, isAdminEmail } from "@/lib/auth";
import { forbidden, unauthorized } from "@/lib/api";
import type { NextResponse } from "next/server";

type AuthFailure = { ok: false; response: NextResponse };
type AuthSuccess = { ok: true; email: string };

export async function requireTeacherSession(): Promise<AuthFailure | (AuthSuccess & Teacher & { scope: ReturnType<typeof studentScope> })> {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email?.trim().toLowerCase();
  if (!email) return { ok: false, response: unauthorized() };
  const teacher = await lookupTeacher(email, session?.user.staffId);
  if (!teacher) {
    return { ok: false, response: forbidden() };
  }
  return { ok: true, ...teacher, scope: studentScope(teacher) };
}

export async function requireAdminSession(): Promise<AuthFailure | AuthSuccess> {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email?.trim().toLowerCase();
  if (!email) return { ok: false, response: unauthorized() };
  if (!(await isAdminEmail(email))) {
    return { ok: false, response: forbidden() };
  }
  return { ok: true, email };
}
