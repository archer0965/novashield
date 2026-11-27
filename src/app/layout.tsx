import type { Metadata } from "next";
import { NOVASHIELD_SITE_URL } from "@/lib/novaos-trust";
import "./globals.css";

const siteTitle =
  "Nova商譽寶（NovaShield）｜NovaOS 拓新雲端・門市 5 星商譽的第一道防線";
const siteDescription =
  "NovaOS 拓新雲端旗下微服務 Nova商譽寶（NovaShield）：讓滿意好評順暢引導至 Google Maps，讓負評客訴在 LINE 私訊溫柔解決。";

export const metadata: Metadata = {
  metadataBase: new URL(NOVASHIELD_SITE_URL),
  title: siteTitle,
  description: siteDescription,
  applicationName: "Nova商譽寶 NovaShield",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "zh_TW",
    url: NOVASHIELD_SITE_URL,
    siteName: "Nova商譽寶（NovaShield）｜拓新雲端 NovaOS",
    title: siteTitle,
    description: siteDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-amber-100 selection:text-amber-900">
        {children}
      </body>
    </html>
  );
}
