import { NextResponse } from "next/server";
import { clientIp, jsonError, readJsonBody } from "@/lib/api";
import { requireAdminSession } from "@/lib/api-auth";
import { staffUpdateHtml, staffUpdateSubject } from "@/lib/emails";
import { sendMail } from "@/lib/mail";
import { consumeRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import {
  deleteStaff,
  isBootstrapAdminEmail,
  listStaff,
  normalizeEmail,
  StaffError,
  updateStaffName,
  updateStaffRoles,
} from "@/lib/staff";

function staffErrorResponse(error: unknown) {
  if (error instanceof StaffError) {
    return jsonError(error.message, error.status);
  }
  console.error(error);
  return jsonError("Personel işlemi başarısız.", 500);
}

function staffManagerForbidden() {
  return jsonError(
    "Personel yönetimi yalnızca ortam ayarındaki yöneticiye açıktır.",
    403,
  );
}

export async function GET() {
  try {
    const auth = await requireAdminSession();
    if (!auth.ok) return auth.response;
    if (!isBootstrapAdminEmail(auth.email)) return staffManagerForbidden();

    const staff = await listStaff();
    return NextResponse.json({ staff, currentEmail: auth.email });
  } catch (error) {
    return staffErrorResponse(error);
  }
}

export async function POST() {
  try {
    const auth = await requireAdminSession();
    if (!auth.ok) return auth.response;
    return jsonError("Yeni personel ekleme kapalı.", 403);
  } catch (error) {
    return staffErrorResponse(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await requireAdminSession();
    if (!auth.ok) return auth.response;
    if (!isBootstrapAdminEmail(auth.email)) return staffManagerForbidden();

    const limited = consumeRateLimit(
      `staff-update:${auth.email}:${clientIp(req)}`,
      20,
      10 * 60 * 1000,
    );
    if (!limited.ok) return rateLimitResponse(limited.retryAfterSec);

    const parsedBody = await readJsonBody(req);
    if (!parsedBody.ok) return parsedBody.response;
    if (
      !parsedBody.data ||
      typeof parsedBody.data !== "object" ||
      Array.isArray(parsedBody.data)
    ) {
      return jsonError("Geçersiz istek gövdesi.", 400);
    }
    const body = parsedBody.data as {
      email?: unknown;
      name?: unknown;
      roles?: unknown;
    };

    if ((body.name === undefined) === (body.roles === undefined)) {
      return jsonError("Ad ve rol değişikliklerini ayrı ayrı gönderin.", 400);
    }
    if (body.name !== undefined) {
      await updateStaffName(auth.email, body.email, body.name);
      const staff = await listStaff();
      return NextResponse.json({ staff, currentEmail: auth.email });
    }

    await updateStaffRoles(auth.email, body.email, body.roles);
    const staff = await listStaff();
    const updatedEmail = normalizeEmail(body.email);
    const updated = staff.find((member) => member.email === updatedEmail);
    let emailSent = false;
    if (updatedEmail && updated) {
      const mail = await sendMail({
        to: updatedEmail,
        subject: staffUpdateSubject,
        html: staffUpdateHtml({
          roles: updated.roles,
          actorEmail: auth.email,
          staffName: updated.name,
        }),
        replyTo: auth.email,
      });
      emailSent = mail.sent;
    }
    return NextResponse.json({
      staff,
      currentEmail: auth.email,
      emailSent,
    });
  } catch (error) {
    return staffErrorResponse(error);
  }
}

export async function DELETE(req: Request) {
  try {
    const auth = await requireAdminSession();
    if (!auth.ok) return auth.response;
    if (!isBootstrapAdminEmail(auth.email)) return staffManagerForbidden();

    const parsedBody = await readJsonBody(req);
    if (!parsedBody.ok) return parsedBody.response;
    if (
      !parsedBody.data ||
      typeof parsedBody.data !== "object" ||
      Array.isArray(parsedBody.data)
    ) {
      return jsonError("Geçersiz istek gövdesi.", 400);
    }
    const body = parsedBody.data as { email?: unknown };

    await deleteStaff(auth.email, body.email);
    const staff = await listStaff();
    return NextResponse.json({ staff, currentEmail: auth.email });
  } catch (error) {
    return staffErrorResponse(error);
  }
}
