import { Eye, FileLock2, Lock, ShieldCheck } from "lucide-react";
import { SpotCard } from "@/components/SpotCard";
import { Reveal } from "@/components/Reveal";

const ITEMS = [
  {
    icon: Lock,
    title: "Token diskte açık metin değil",
    text: "Oturum jetonları Windows güvenli depolama API'siyle şifrelenir; tarayıcı önizlemesinde IndexedDB kullanılır.",
  },
  {
    icon: ShieldCheck,
    title: "Sandbox + context isolation",
    text: "Renderer'ın Node.js erişimi yoktur; dar bir preload arabirimi yalnızca önbellek ve dosya işlemlerini sunar. Üretim arayüzünde CSP etkindir.",
  },
  {
    icon: FileLock2,
    title: "Atomik SQLite yazma",
    text: "Her kayıt geçici dosya ve atomik yeniden adlandırmayla yazılır; yarı yazılmış veri dosyası oluşmaz.",
  },
  {
    icon: Eye,
    title: "Yetki sunucuda denetlenir",
    text: "Pano erişimi, yönetici sınırları ve dosya yetkileri, durum değişikliğiyle aynı veritabanı transaction'ında tamamlanır.",
  },
];

export function SecuritySection() {
  return (
    <section id="guvenlik" className="mx-auto max-w-6xl px-5 py-24">
      <Reveal>
        <p className="flex items-center gap-2 text-xs font-semibold tracking-widest text-accent-soft uppercase">
          <ShieldCheck className="size-3.5" /> Güvenlik
        </p>
        <h2 className="mt-3 max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
          Verileriniz cihazınıza ve sunucunuza bağlı.
        </h2>
        <p className="mt-4 max-w-2xl text-dim">
          Yerel dosyalar çevrimdışı indirme için cihazda kalır; ekip sunucusunu
          kendi Docker ortamınızda çalıştırırsınız. Kod tarafınızda şaşırtmaca
          yok, dağınıklık yok—yalnızca doğru ayrım.
        </p>
      </Reveal>

      <div className="mt-12 grid gap-4 sm:grid-cols-2">
        {ITEMS.map((it, i) => (
          <Reveal key={it.title} delay={i * 80}>
            <SpotCard className="flex h-full gap-4 rounded-2xl border border-line-soft bg-raised/70 p-6 transition-colors hover:border-accent/40">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tint text-accent-soft">
                <it.icon className="size-5" />
              </div>
              <div>
                <h3 className="font-bold">{it.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-dim">{it.text}</p>
              </div>
            </SpotCard>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
