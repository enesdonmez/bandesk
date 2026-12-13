import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { Marquee } from "@/components/Marquee";
import { BentoGrid } from "@/components/BentoGrid";
import { SyncSection } from "@/components/SyncSection";
import { SecuritySection } from "@/components/SecuritySection";
import { CtaSection } from "@/components/CtaSection";
import { Footer } from "@/components/Footer";

const CAPABILITIES = [
  "Pano · Tablo · Takvim · Liste",
  "Sürükle-bırak kart taşıma",
  "Kontrol listeleri",
  "Alt kartlar & bağımlılıklar",
  "Yinelenen kartlar",
  "Kart şablonları",
  "Etiket & üye filtreleri",
  "Ctrl+K genel arama",
  "İç içe sayfalar",
  "20 MB dosya ekleri",
  "Yorumlar & @kişi etiketleri",
  "Arşiv & geri yükleme",
  "Gelen kutusu",
  "Özel alanlar",
  "Form yanıtları → kart",
  "Koyu / açık / sistem temaları",
];

export default function Home() {
  return (
    <main>
      <Navbar />
      <Hero />
      <Marquee items={CAPABILITIES} />
      <BentoGrid />
      <SyncSection />
      <SecuritySection />
      <CtaSection />
      <Footer />
    </main>
  );
}
