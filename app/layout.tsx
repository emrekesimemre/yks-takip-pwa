import ConfirmProvider from "@/components/ConfirmProvider";
import AuthProvider from "@/components/AuthProvider";
import OfflineBanner from "@/components/OfflineBanner";
import PullToRefresh from "@/components/PullToRefresh";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const APP_NAME = "MentorApp";
const isPreview = process.env.VERCEL_ENV === "preview";
const APP_TITLE = "MentorApp — YKS & LGS Öğrenci Takip ve Veli Raporu";
const APP_DESCRIPTION =
  "Eğitim koçları ve öğretmenler için AI karne tarama, haftalık plan, yazılı takibi ve otomatik PDF veli raporu.";

export const metadata: Metadata = {
  metadataBase: new URL("https://mentorapp-tr.vercel.app"),
  applicationName: APP_NAME,
  title: {
    default: APP_TITLE,
    template: `%s | ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_NAME,
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    siteName: APP_NAME,
    title: APP_TITLE,
    description: APP_DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: APP_TITLE,
    description: APP_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" data-preview={isPreview || undefined}>
      <body
        className={`${inter.variable} font-sans antialiased overflow-x-hidden`}
        suppressHydrationWarning
      >
        {isPreview && (
          <div className="preview-banner sticky top-0 z-40 flex items-center justify-center bg-orange-400 text-xs font-bold tracking-widest text-slate-950 print:hidden">
            TEST ORTAMI
          </div>
        )}
        <PullToRefresh />
        <OfflineBanner />
        <AuthProvider>
          <ConfirmProvider>{children}</ConfirmProvider>
        </AuthProvider>
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{ duration: 4000 }}
        />
        <Analytics />
      </body>
    </html>
  );
}
