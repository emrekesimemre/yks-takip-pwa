import { requireTeacherSession } from "@/lib/api-auth";
import { teacherUsage } from "@/lib/quotas";

export async function GET() {
  const auth = await requireTeacherSession();
  if (!auth.ok) return auth.response;
  return Response.json(await teacherUsage(auth), { headers: { "Cache-Control": "private, no-store" } });
}
