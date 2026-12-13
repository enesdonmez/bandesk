import { Download, HardDriveDownload, Terminal } from "lucide-react";
import { Reveal } from "@/components/Reveal";

export function CtaSection() {
  return (
    <section id="indir" className="relative overflow-hidden py-28">
      <div className="animate-[glow-pulse_6s_ease-in-out_infinite] pointer-events-none absolute left-1/2 top-1/2 h-[380px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,#2563eb2b,transparent)] blur-3xl" />

      <div className="relative mx-auto max-w-4xl px-5 text-center">
        <Reveal>
          <h2 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            Bugün indirin, <span className="text-gradient">çevrimdışı sürün.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-dim">
            Hesap açmadan örnek pano ile başlayın; kafanıza göre kararırsa ekip
            sunucusunu kendi makinanızda ayağa kaldırın.
          </p>
        </Reveal>

        <Reveal delay={120}>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {/* Masaüstü indir */}
            <div className="flex flex-col items-center rounded-2xl border border-line bg-raised/70 p-7">
              <HardDriveDownload className="size-8 text-accent-soft" />
              <h3 className="mt-4 text-lg font-bold">Windows kurulumu</h3>
              <p className="mt-1.5 text-sm text-dim">
                NSIS yükleyici, masaüstü kısayolu ve otomatik güncelleme hazırlığı
                dahildir.
              </p>
              <span className="mt-3 text-xs text-faint">Bandesk-Setup-0.2.0.exe</span>
              <a
                href="#"
                className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent-strong text-sm font-semibold text-white shadow-[0_6px_24px_#2563eb55] transition-colors hover:bg-accent"
              >
                <Download className="size-4" />
                İndir (Windows)
              </a>
            </div>

            {/* Self-host */}
            <div className="flex flex-col items-center rounded-2xl border border-line bg-raised/70 p-7">
              <Terminal className="size-8 text-accent-soft" />
              <h3 className="mt-4 text-lg font-bold">Ekip sunucusu (self-host)</h3>
              <p className="mt-1.5 text-sm text-dim">
                PostgreSQL + MinIO + API, tek Docker Compose komutuyla ayağa
                kalkar.
              </p>
              <div className="mt-3 w-full overflow-x-auto rounded-lg border border-line bg-canvas px-3 py-2.5 text-left">
                <code className="text-xs text-accent-soft">
                  $ npm run setup && npm run services
                </code>
              </div>
              <a
                href="#"
                className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line text-sm font-semibold text-dim transition-colors hover:border-accent/50 hover:text-ink"
              >
                Kurulum kılavuzu
              </a>
            </div>
          </div>
        </Reveal>

        <Reveal delay={200}>
          <p className="mt-8 text-xs text-faint">
            Yükleyici imzasızdır; SmartScreen uyarısı görebilirsiniz. Uygulamanın
            tarayıcı önizlemesi için{" "}
            <code className="text-dim">npm run dev</code> → 127.0.0.1:5173
          </p>
        </Reveal>
      </div>
    </section>
  );
}
