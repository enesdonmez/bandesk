import type { Metadata } from "next";
import { Manrope, DM_Sans } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin", "latin-ext"],
  variable: "--font-manrope",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-dmsans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bandesk — Çevrimdışı çalışan ekip Kanban panosu",
  description:
    "Bandesk; panolar, listeler, kartlar, sayfalar ve çevrimdışı işlem kuyruğu ile ekiplerinizin işini internet bağlantısı olmadan da sürdürmesine izin veren Windows masaüstü Kanban uygulamasıdır. İnternete çıktığında her şey sessizce eşzamanlanır.",
  metadataBase: new URL("https://bandesk.app"),
  openGraph: {
    title: "Bandesk — Çevrimdışı çalışan ekip Kanban panosu",
    description:
      "Pano, tablo, takvim ve liste görünümleri; çevrimdışı kuyruk; sayfalar; içinizin rahat olsun: hepsi cihazınızda.",
    type: "website",
    locale: "tr_TR",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr" className={`${manrope.variable} ${dmSans.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
