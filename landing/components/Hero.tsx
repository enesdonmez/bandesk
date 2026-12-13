import { ArrowRight, Download, Keyboard, Monitor, WifiOff } from "lucide-react";
import { BoardPreview } from "@/components/BoardPreview";
import { Reveal } from "@/components/Reveal";

const CHIPS = [
  { icon: WifiOff, text: "Çevrimdışı-First" },
  { icon: Monitor, text: "Windows Masaüstü" },
  { icon: Keyboard, text: "Ctrl+K ile Arama" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-32 pb-24 sm:pt-40">
      {/* Arkaplan: grid + üst spotlight (21st.dev hero deseni) */}
      <div className="bg-grid pointer-events-none absolute inset-0" />
      <div className="animate-[glow-pulse_6s_ease-in-out_infinite] pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,#2563eb33,transparent)] blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-5 text-center">
        <Reveal>
          <a
            href="#indir"
            className="group inline-flex items-center gap-2 rounded-full border border-line bg-raised/80 py-1.5 pr-3 pl-1.5 text-xs text-dim transition-colors hover:border-accent/50 hover:text-ink"
          >
            <span className="rounded-full bg-accent-strong px-2.5 py-1 font-semibold text-white">
              Yeni
            </span>
            v0.2.0 — sayfalar, alt kartlar ve formlar geldi
            <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
          </a>
        </Reveal>

        <Reveal delay={100}>
          <h1 className="mx-auto mt-7 max-w-3xl text-5xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-6xl">
            <span className="text-gradient">Ekiplerinizin Kanban panosu,</span>
            <br />
            internet olmadan da{" "}
            <span className="text-gradient">çalışır.</span>
          </h1>
        </Reveal>

        <Reveal delay={200}>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-dim">
            Bandesk; panolar, kartlar, kontrol listeleri ve sayfaları önce cihazınıza
            yazar, sonra sessizce eşitler. Bağlantı kopukluğu artık işinizi
            durdurmuyor — bekleme kuyruğundaki her değişiklik bağlantı gelince
            güvenle gönderiliyor.
          </p>
        </Reveal>

        <Reveal delay={300}>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#indir"
              className="flex h-12 items-center gap-2 rounded-xl bg-accent-strong px-6 text-sm font-semibold text-white shadow-[0_8px_30px_#2563eb66] transition-all hover:-translate-y-0.5 hover:bg-accent"
            >
              <Download className="size-4" />
              Windows için İndir
            </a>
            <a
              href="#ozellikler"
              className="flex h-12 items-center gap-2 rounded-xl border border-line bg-raised px-6 text-sm font-semibold text-dim transition-all hover:-translate-y-0.5 hover:border-accent/50 hover:text-ink"
            >
              Özellikleri keşfet
              <ArrowRight className="size-4" />
            </a>
          </div>
        </Reveal>

        <Reveal delay={400}>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5 text-xs text-faint">
            {CHIPS.map((c) => (
              <span
                key={c.text}
                className="flex items-center gap-1.5 rounded-full border border-line-soft bg-surface/70 px-3 py-1.5"
              >
                <c.icon className="size-3.5 text-accent" />
                {c.text}
              </span>
            ))}
            <span className="px-1">Hesap açmadan örnek pano ile başlayın</span>
          </div>
        </Reveal>

        <Reveal delay={250}>
          <BoardPreview />
        </Reveal>
      </div>
    </section>
  );
}
