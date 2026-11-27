import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nova商譽寶（NovaShield）｜NovaOS 拓新雲端・門市 5 星商譽的第一道防線",
  description:
    "NovaOS 拓新雲端旗下微服務 Nova商譽寶（NovaShield）：讓滿意好評順暢引導至 Google Maps，讓負評客訴在 LINE 私訊溫柔解決。",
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
