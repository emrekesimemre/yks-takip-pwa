import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { safeResolveStaffAccess } from "@/lib/staff";
import AppHeader from "@/components/AppHeader";
import AppFooter from "@/components/AppFooter";
import InstallPrompt from "@/components/InstallPrompt";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/");
  }

  const access = await safeResolveStaffAccess(session.user?.email);
  if (access.error) {
    throw new Error("Yetki bilgisi alınamadı. Lütfen tekrar deneyin.");
  }

  const { isTeacher, isAdmin } = access;

  if (!isTeacher) {
    redirect(isAdmin ? "/admin" : "/");
  }

  return (
    <div className="min-h-screen app-bg overflow-x-hidden flex flex-col max-md:has-[.mobile-dashboard]:pb-[calc(4rem+env(safe-area-inset-bottom))]">
      <AppHeader
        userName={session.user?.name}
        isAdmin={isAdmin}
        isTeacher={isTeacher}
      />
      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-8 print:p-0 print:max-w-none w-full min-w-0 flex-1">
        <InstallPrompt />
        {children}
      </main>
      <AppFooter />
    </div>
  );
}
