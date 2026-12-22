import Image from "next/image";
import type { ReactNode } from "react";
import {
  FiArrowDown, FiArrowRight, FiBarChart2, FiCalendar, FiCheck, FiCheckCircle,
  FiDownload, FiFileText, FiLayers, FiMail, FiPlus, FiUserPlus,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { LuGraduationCap, LuScanLine } from "react-icons/lu";
import { landingReports, landingScreens } from "@/data/landing";
import { BrandIconMark } from "@/lib/brand-icon";
import { supportEmail, supportWhatsApp } from "@/lib/contact";
import { FREE } from "@/lib/plans";
import LoginButton from "./LoginButton";
import PrivacyNotice from "./PrivacyNotice";

const width = "mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-12";
const heading = "text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl";
const secondary = "inline-flex min-h-13 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-[15px] font-semibold text-slate-800 transition-colors hover:border-blue-300 hover:text-blue-700";
const allowance = `${FREE.students} aktif öğrenci ve 30 günlük dönemde ${FREE.scans} AI karne taraması`;

const steps = [
  { icon: FiUserPlus, title: "Öğrenci Ekle" },
  { icon: FiCalendar, title: "Haftalık Planla" },
  { icon: LuScanLine, title: "Karne Tara & Analiz Et" },
  { icon: FiFileText, title: "PDF Rapor Paylaş" },
];

const features = [
  {
    icon: LuScanLine, color: "bg-blue-50 text-blue-700", title: "AI Karne Tarama",
    text: "PDF veya fotoğraftan doğru, yanlış, boş sayılarını ve konu verilerini okuyun. Kaydetmeden önce sonuçları kontrol edip elle düzeltebilirsiniz.",
  },
  {
    icon: FiCalendar, color: "bg-teal-50 text-teal-700", title: "Haftalık Plan & Yazılı Takibi",
    text: "Haftalık konu ve soru hedeflerini belirleyin. Okul ve seçmeli dersleri, yazılı tarihlerini ve notları aynı öğrenci ekranından yönetin.",
  },
  {
    icon: FiBarChart2, color: "bg-violet-50 text-violet-700", title: "YKS & LGS Deneme Analizi",
    text: "Her deneme serisinin gelişimini ayrı grafikte izleyin. LGS’de 4 şık ve 3 yanlışın 1 doğruyu götürmesi esas alınır. Genel Ortaokul, İHO ve DKAB muafiyeti desteklenir.",
  },
  {
    icon: FiFileText, color: "bg-amber-50 text-amber-700", title: "Veli Gelişim Raporu",
    text: "Koç imzanızla PDF raporu hazırlayıp WhatsApp’tan paylaşın. Dilerseniz süreli bir web bağlantısı oluşturun veya raporu e-postayla gönderin.",
  },
];

const questions = [
  ["Hangi sınavları destekliyor?", "YKS’de TYT, AYT ve YDT’yi, 8. sınıfta LGS’yi destekler. Genel Ortaokul, İHO ve İHL öğrencileriyle kullanabilirsiniz."],
  ["Ücretsiz mi?", `Evet, ${allowance} ile kredi kartı gerekmeden başlayabilirsiniz.`],
  ["Öğrenci verileri ve karne taraması nasıl işleniyor?", "AI karne taraması için seçtiğiniz dosya Google Gemini’ye gönderilir. Taramadan önce öğrencinin adını ve kimlik bilgilerini kapatmanızı öneririz. Veri işleme ve silme açıklamalarını sayfanın altındaki Gizlilik ve KVKK Aydınlatma Notu’nda bulabilirsiniz."],
  ["Veliye rapor nasıl gönderiliyor?", "PDF’i indirip WhatsApp’tan paylaşabilir, süreli web bağlantısı oluşturabilir veya e-posta gönderebilirsiniz."],
  ["Telefonda çalışıyor mu?", "Evet, MentorApp telefon ve tabletlerle uyumludur. Tarayıcınızdan ana ekrana ekleyerek uygulama gibi kullanabilirsiniz."],
];

function Brand() {
  return (
    <a href="#baslangic" className="inline-flex items-center gap-2 text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
      <BrandIconMark size={38} />MentorApp
    </a>
  );
}

function Contact({ sample = false }: { sample?: boolean }) {
  const style = "inline-flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-blue-700 hover:underline";
  if (supportWhatsApp) return (
    <a className={style} href={supportWhatsApp} target="_blank" rel="noopener noreferrer">
      <FaWhatsapp aria-hidden="true" size={19} className="shrink-0" />
      {sample ? "Örnek PDF için WhatsApp’tan yazabilirsiniz" : "WhatsApp destek"}
    </a>
  );
  return sample ? (
    <a className={style} href={`mailto:${supportEmail}?subject=MentorApp%20%C3%B6rnek%20PDF`}>
      <FiMail aria-hidden="true" /> Örnek PDF için e-posta gönderin
    </a>
  ) : null;
}

export default function LandingPage({ loginError, children }: { loginError: boolean; children?: ReactNode }) {
  const screens = landingScreens.filter(item => item.enabled);
  const plan = screens.find(item => item.id === "plan");
  const reports = landingReports.filter(item => item.enabled);
  return (
    <div id="baslangic" className="bg-white text-slate-900">
      <header className="border-b border-slate-200/80">
        <div className={`${width} flex flex-wrap items-center justify-between gap-y-2 py-3 md:py-4`}>
          <Brand />
          <nav aria-label="Sayfa bölümleri" className="order-last flex w-full items-center justify-between text-sm font-medium text-slate-600 sm:justify-center sm:gap-9 md:order-none md:w-auto">
            <a className="py-2 hover:text-blue-700" href="#ozellikler">Özellikler</a>
            <a className="py-2 hover:text-blue-700" href="#nasil-calisir">Nasıl Çalışır?</a>
            <a className="py-2 hover:text-blue-700" href="#sss">SSS</a>
          </nav>
          <LoginButton compact />
        </div>
      </header>

      <main>
        <section className="border-b border-slate-200/70 bg-[#f6f9ff]">
          <div className={`${width} grid items-center gap-6 py-10 sm:py-14 lg:grid-cols-[1.12fr_1fr] lg:gap-4 lg:py-20`}>
            <div className="min-w-0">
              {loginError && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                Google ile giriş tamamlanamadı. Lütfen tekrar deneyin.
              </p>}
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 sm:text-sm">
                <LuGraduationCap size={18} aria-hidden="true" /> Eğitim koçları ve öğretmenler için
              </div>
              <h1 className="mt-5 text-[clamp(1.875rem,8.8vw,3.5rem)] leading-[1.12] font-bold tracking-[-0.045em] text-balance text-slate-950 lg:text-[clamp(2.65rem,4.1vw,3.25rem)]">
                Öğrencilerinize <span className="whitespace-nowrap text-blue-600">daha çok,</span> evrak işlerine <span className="whitespace-nowrap">daha az</span> zaman ayırın.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                YKS ve 8. sınıf LGS öğrencilerinizi tek yerden takip edin; deneme karnelerini yapay zekâyla okuyun, haftalık plan ve yazılı notlarını yönetin, velilere PDF gelişim raporu paylaşın.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <LoginButton />
                {reports.length ? (
                  <a className={secondary} href={reports[0].src} download>
                    <FiDownload aria-hidden="true" /> Örnek Veli Raporu (PDF)
                  </a>
                ) : (
                  <a className={secondary} href="#ozellikler">Özellikleri keşfet <FiArrowDown aria-hidden="true" /></a>
                )}
              </div>
              <p className="mt-4 flex items-start gap-2 text-[13px] leading-5 text-slate-600">
                <FiCheckCircle className="mt-0.5 shrink-0 text-teal-600" size={16} aria-hidden="true" />
                <span>{allowance} ücretsiz · Kredi kartı gerekmez</span>
              </p>
              {children}
            </div>
            <div className="mx-auto w-full max-w-lg lg:max-w-none">
              {plan ? (
                <Image className="max-h-[460px] w-full rounded-2xl object-contain" src={plan.src} alt={plan.title} width={1080} height={900} unoptimized />
              ) : (
                <Image alt="" src="/landing/planlama.svg" width={560} height={480} className="w-full" unoptimized priority />
              )}
            </div>
          </div>
        </section>

        <section id="nasil-calisir" className={`${width} py-14 sm:py-18`}>
          <h2 className={`${heading} text-center`}>Nasıl Çalışır?</h2>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
            {steps.map(({ icon: Icon, title }, index) => (
              <li key={title} className="relative flex items-center gap-4 sm:flex-col sm:text-center">
                <span className="relative grid size-16 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-600">
                  <Icon size={28} aria-hidden="true" />
                  <span className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-blue-600 text-xs font-semibold text-white ring-3 ring-white">{index + 1}</span>
                </span>
                <h3 className="font-semibold">{title}</h3>
                {index < steps.length - 1 && <span aria-hidden="true" className="absolute top-6 left-[70%] hidden w-[60%] items-center text-blue-300 lg:flex">
                  <span className="grow border-t border-dashed" /><FiArrowRight />
                </span>}
              </li>
            ))}
          </ol>
        </section>

        <section id="ozellikler" className="bg-slate-50 py-14 sm:py-20">
          <div className={width}>
            <h2 className={`${heading} text-center`}>Temel Özellikler</h2>
            <div className="mt-9 grid gap-5 md:grid-cols-2">
              {features.map(({ icon: Icon, title, text, color }) => (
                <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
                  <div className={`mb-4 grid size-11 place-items-center rounded-xl ${color}`}><Icon size={23} aria-hidden="true" /></div>
                  <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
                  <p className="mt-2 leading-7 text-slate-600">{text}</p>
                </article>
              ))}
            </div>
            <section id="ornek-rapor" className="mt-6 scroll-mt-6 rounded-2xl border border-blue-100 bg-blue-50 p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-3 text-xl font-semibold tracking-tight">
                  <FiLayers aria-hidden="true" className="shrink-0 text-blue-700" />
                  {screens.length ? "Ekran Görüntüleri ve Örnek Rapor" : "Örnek Veli Raporu"}
                </h2>
                {reports.length ? reports.map(report => (
                  <a key={report.src} className={secondary} href={report.src} download>
                    <FiDownload aria-hidden="true" /> {report.title}
                  </a>
                )) : <Contact sample />}
              </div>
              {screens.length > 0 && <div className="mt-6 grid gap-4 sm:grid-cols-3">
                {screens.map(screen => (
                  <a key={screen.id} className="text-center text-sm font-medium" href={screen.src} target="_blank" rel="noopener noreferrer">
                    <Image src={screen.src} alt="" width={720} height={540} unoptimized className="mb-3 aspect-[4/3] w-full rounded-xl bg-white object-contain" />
                    {screen.title}
                  </a>
                ))}
              </div>}
            </section>
          </div>
        </section>

        <div className={`${width} grid items-start gap-12 py-14 sm:py-20 lg:grid-cols-[2fr_3fr] lg:gap-20`}>
          <section className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:p-8">
            <h2 className="text-2xl font-bold tracking-tight">Pilot Erişimi — Ücretsiz</h2>
            <ul className="my-6 space-y-3 text-slate-700">
              {[`${FREE.students} aktif öğrenci`, `30 günlük dönemde ${FREE.scans} AI karne taraması`, "Haftalık plan ve yazılı takibi", "Veli PDF raporu"].map(item => (
                <li key={item} className="flex gap-2" ><FiCheck className="mt-1 shrink-0 text-teal-700" aria-hidden="true" />{item}</li>
              ))}
            </ul>
            <LoginButton />
            <p className="mt-5 text-sm leading-6 text-slate-600">
              Daha fazla öğrenciyle test etmek veya görüş paylaşmak için{" "}
              {supportWhatsApp
                ? <a href={supportWhatsApp} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-700 underline">WhatsApp’tan ulaşabilirsiniz.</a>
                : <a href={`mailto:${supportEmail}`} className="font-semibold text-blue-700 underline">e-postayla ulaşabilirsiniz.</a>}
            </p>
          </section>
          <section id="sss" className="min-w-0 scroll-mt-8">
            <h2 className={heading}>Sıkça Sorulan Sorular</h2>
            <div className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
              {questions.map(([question, answer]) => (
                <details key={question} className="group">
                  <summary className="flex list-none items-center justify-between gap-4 py-5 font-semibold [&::-webkit-details-marker]:hidden">
                    {question}<FiPlus className="shrink-0 text-blue-600 group-open:rotate-45" size={20} aria-hidden="true" />
                  </summary>
                  <p className="pb-5 leading-7 text-slate-600">{answer}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className={`${width} flex flex-col items-center justify-between gap-3 py-8 lg:flex-row`}>
          <Brand />
          <a className="inline-flex min-h-11 items-center gap-2 text-sm text-slate-700 hover:underline" href={`mailto:${supportEmail}`}>
            <FiMail aria-hidden="true" />{supportEmail}
          </a>
          <Contact />
          <PrivacyNotice />
        </div>
      </footer>
    </div>
  );
}
