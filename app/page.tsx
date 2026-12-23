import PrivacyNotice from "@/components/PrivacyNotice";
import { devLoginEnabled, devTeachers } from "@/lib/dev-login";
import DevLogin from "@/components/DevLogin";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getMongodbUri } from "@/lib/env";
import { safeResolveStaffAccess } from "@/lib/staff";
import LandingPage from "@/components/LandingPage";
import HomeAuthActions from "@/components/HomeAuthActions";
import LoginButton from "@/components/LoginButton";
import AppFooter from "@/components/AppFooter";
import { FiBarChart2, FiCalendar, FiTarget } from "react-icons/fi";
import { BrandIconMark } from "@/lib/brand-icon";

export default async function Home({ searchParams }: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  if (process.env.NODE_ENV === "development") {
    try {
      getMongodbUri();
    } catch {
      return (
        <main className="min-h-screen login-bg grid place-items-center p-4">
          <div className="glass-card max-w-md rounded-2xl p-6 text-slate-800">
            <h1 className="text-lg font-semibold">Test veritabanı ayarı eksik</h1>
            <p className="mt-3 text-sm">
              Google ile girişten önce <code>.env.local</code> dosyasında
              {" "}<code>yks_development_user</code> hesabının şifresini ve
              {" "}<code>yks-development</code> bağlantısını kontrol edin.
            </p>
            <p className="mt-2 text-sm">Ayarları kaydedip yerel sunucuyu yeniden başlatın.</p>
          </div>
        </main>
      );
    }
  }
  const session = await getServerSession(authOptions);
  if (!session) {
    const { error } = await searchParams;
    return (
      <LandingPage loginError={Boolean(error)}>
        {devLoginEnabled() && (
          <DevLogin teachers={devTeachers.map(({ id, name }) => ({ id, name }))} />
        )}
      </LandingPage>
    );
  }

  const access = session.staffLookupFailed
    ? { error: true as const }
    : await safeResolveStaffAccess(session.user?.email);
  if (access.error || !session.user?.email || (!access.isAdmin && !access.isTeacher)) {
    return (
      <main className="min-h-screen login-bg grid place-items-center p-4">
        <div role="alert" className="glass-card max-w-md space-y-4 rounded-2xl p-6 text-slate-800">
          {access.error ? (
            <>
              <h1 className="text-lg font-semibold">Yetki bilgileri alınamadı</h1>
              <p>Hesabınızı şu anda doğrulayamıyoruz. Lütfen kısa bir süre sonra tekrar deneyin.</p>
              {/* Force a new server request even when the current URL is already /. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/" className="btn-primary inline-flex">Tekrar dene</a>
            </>
          ) : (
            <>
              <h1 className="text-lg font-semibold">Yeniden giriş yapın</h1>
              <p>Oturumunuz geçersiz veya bu hesabın panel erişimi yok. Yetkili Google hesabınızla giriş yapın.</p>
              <LoginButton compact />
            </>
          )}
        </div>
      </main>
    );
  }

  const { isAdmin, isTeacher } = access;
  if (!isAdmin) redirect("/dashboard");
  if (!isTeacher) redirect("/admin");

  const features = [
    {
      icon: FiCalendar,
      title: "Haftalık Plan",
      desc: "Konu seçimi ve yazdırılabilir çizelge",
    },
    {
      icon: FiBarChart2,
      title: "Deneme Analizi",
      desc: "AI karne tarama ve ders bazlı net takibi",
    },
    {
      icon: FiTarget,
      title: "İlerleme Takibi",
      desc: "TYT/AYT konu tamamlama oranları",
    },
  ];

  return (
    <div className="min-h-screen login-bg flex flex-col relative overflow-hidden">
      <main className="flex-1 flex items-center justify-center p-4 relative">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-float" />
          <div
            className="absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-float"
            style={{ animationDelay: "2s" }}
          />
        </div>

        <div className="min-w-0 max-w-lg w-full relative z-10">
          <div className="text-center mb-8">
            <div className="inline-flex mb-6 animate-float">
              <BrandIconMark size={64} />
            </div>
            <h1 className="text-4xl font-bold text-white tracking-tight mb-3">
              MentorApp
            </h1>
            <p className="text-slate-400 text-lg leading-relaxed max-w-sm mx-auto">
              Öğrencilerinizin haftalık programını ve deneme netlerini
              profesyonelce yönetin.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-xl space-y-4 sm:p-8 sm:space-y-6">
            <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
              {features.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="grid grid-cols-[auto_1fr] items-center gap-x-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 sm:block sm:text-center"
                >
                  <div className="row-span-2 size-9 sm:mx-auto sm:mb-2 rounded-lg bg-blue-50 flex items-center justify-center">
                    <Icon className="text-blue-600 text-lg" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800">
                    {title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    {desc}
                  </p>
                </div>
              ))}
            </div>

            <HomeAuthActions
              userName={session.user?.name}
              isAdmin={isAdmin}
              isTeacher={isTeacher}
            />
            <PrivacyNotice />
          </div>
        </div>
      </main>
      <div className="relative z-10">
        <AppFooter variant="dark" />
      </div>
    </div>
  );
}
