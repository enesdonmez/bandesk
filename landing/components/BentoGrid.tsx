import {
  ArrowDownUp,
  Calendar,
  FileText,
  Inbox,
  ListTodo,
  Repeat,
  Search,
  Sparkles,
  Table2,
} from "lucide-react";
import { SpotCard } from "@/components/SpotCard";
import { Reveal } from "@/components/Reveal";

export function BentoGrid() {
  return (
    <section id="ozellikler" className="relative mx-auto max-w-6xl px-5 py-24">
      <Reveal>
        <p className="flex items-center gap-2 text-xs font-semibold tracking-widest text-accent-soft uppercase">
          <Sparkles className="size-3.5" /> Özellikler
        </p>
        <h2 className="mt-3 max-w-2xl text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          Trello düzeni, masaüstü gücü.
        </h2>
        <p className="mt-4 max-w-2xl text-dim">
          Sürükle-bırak, kontrol listeleri, yorumlar, dosyalar, filtreler ve arşiv.
          Hepsi yerel hızda çalışır; ekipte aynı sunucuya otomatik eşitlenir.
        </p>
      </Reveal>

      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {/* Görünümler — geniş kart */}
        <Reveal className="sm:col-span-2 lg:col-span-4">
          <SpotCard className="group h-full rounded-2xl border border-line-soft bg-raised/70 p-6 transition-colors hover:border-accent/40">
            <div className="flex items-center gap-2 text-xs text-accent-soft">
              <Calendar className="size-4" />
              <Table2 className="size-4" />
              <ListTodo className="size-4" />
              <span className="ml-1 font-medium">4 farklı görünüm</span>
            </div>
            <h3 className="mt-3 text-xl font-bold">Pano, Tablo, Takvim ve Liste</h3>
            <p className="mt-2 text-sm leading-relaxed text-dim">
              Bir kartı kanbanda sürükleyin, tabloda süzün, takvimde gün değiştirin.
              Görünüm filtreleri ve sıralamanız kaydedilir; sayfayı açtığınızda
              kaldığınız yerden devam eder.
            </p>

            {/* Takvim mini görseli */}
            <div className="mt-6 overflow-hidden rounded-xl border border-line-soft bg-canvas">
              <div className="grid grid-cols-7 border-b border-line-soft bg-surface/60 px-3 py-2 text-center text-[9px] tracking-wider text-faint uppercase">
                <span>Pzt</span><span>Sal</span><span>Çar</span><span>Per</span>
                <span>Cum</span><span>Cmt</span><span>Paz</span>
              </div>
              <div className="grid grid-cols-7 gap-px p-1.5">
                {Array.from({ length: 21 }).map((_, i) => {
                  const events: Record<number, string> = {
                    3: "bg-accent-strong/70",
                    9: "bg-[#ef4444]/70",
                    12: "bg-accent/60",
                    13: "bg-accent-strong/50",
                    17: "bg-emerald-500/70",
                  };
                  return (
                    <div
                      key={i}
                      className="relative h-8 rounded-md bg-surface/40"
                    >
                      {events[i] && (
                        <span
                          className={`absolute inset-x-1 top-1/2 h-1.5 -translate-y-1/2 rounded-full ${events[i]}`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </SpotCard>
        </Reveal>

        {/* Çevrimdışı kuyruk */}
        <Reveal delay={80} className="lg:col-span-2">
          <SpotCard className="group h-full rounded-2xl border border-line-soft bg-raised/70 p-6 transition-colors hover:border-accent/40">
            <ArrowDownUp className="size-5 text-accent-soft" />
            <h3 className="mt-3 text-xl font-bold">Çevrimdışı işlem kuyruğu</h3>
            <p className="mt-2 text-sm leading-relaxed text-dim">
              Kuyruğunuzdaki bekleyenleri görün; reddedilen değişikliklerin içeriği
              korunur, tek tıkla yeniden deneyin veya listeden çıkarın.
            </p>
            <div className="mt-5 space-y-2">
              {[
                { t: "Kart taşı", state: "kuyrukta", cls: "bg-[#febc2e]/20 text-[#febc2e]" },
                { t: "Yorum ekle", state: "kuyrukta", cls: "bg-[#febc2e]/20 text-[#febc2e]" },
                { t: "Etiket güncelle", state: "gönderildi", cls: "bg-emerald-500/20 text-emerald-400" },
              ].map((r) => (
                <div
                  key={r.t}
                  className="flex items-center justify-between rounded-lg border border-line-soft bg-canvas px-2.5 py-1.5 text-[11px]"
                >
                  <span className="text-dim">{r.t}</span>
                  <span className={`rounded px-1.5 py-px text-[9px] font-semibold ${r.cls}`}>
                    {r.state}
                  </span>
                </div>
              ))}
            </div>
          </SpotCard>
        </Reveal>

        {/* Sayfalar */}
        <Reveal className="lg:col-span-3">
          <SpotCard className="group h-full rounded-2xl border border-line-soft bg-raised/70 p-6 transition-colors hover:border-accent/40">
            <FileText className="size-5 text-accent-soft" />
            <h3 className="mt-3 text-xl font-bold">İç içe sayfalar</h3>
            <p className="mt-2 text-sm leading-relaxed text-dim">
              Pano yanındaki dökümantasyon: iç içe sayfalar; metin, başlık, liste,
              görev ve dosya blokları. Bloklar bağımsız eşitlendiği için büyük
              sayfalar dahi hızlı açılır; dosyalar çevrimdışı eklenir.
            </p>
            <div className="mt-5 space-y-2">
              {[
                { w: "w-3/5", indent: "", icon: "▤" },
                { w: "w-4/6", indent: "ml-4", icon: "…" },
                { w: "w-1/2", indent: "ml-8", icon: "▪" },
                { w: "w-2/5", indent: "ml-4", icon: "▪" },
              ].map((b, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-2 rounded-md bg-canvas/80 px-3 py-2 ${b.indent}`}
                >
                  <span className="text-[10px] text-faint">{b.icon}</span>
                  <div className={`h-1.5 rounded-full bg-line ${b.w}`} />
                </div>
              ))}
            </div>
          </SpotCard>
        </Reveal>

        {/* Arama + Gelen kutusu */}
        <Reveal delay={80} className="lg:col-span-3">
          <SpotCard className="group h-full rounded-2xl border border-line-soft bg-raised/70 p-6 transition-colors hover:border-accent/40">
            <div className="flex items-center gap-2">
              <Search className="size-5 text-accent-soft" />
              <Inbox className="size-5 text-accent-soft" />
            </div>
            <h3 className="mt-3 text-xl font-bold">Ctrl+K arama ve gelen kutusu</h3>
            <p className="mt-2 text-sm leading-relaxed text-dim">
              Kartlara, sayfalara ve panolara genel arayın. Kart atamaları ve
              yorumlardaki @kişi etiketlerini gelen kutusundan takip edin.
            </p>
            <div className="mt-5 rounded-xl border border-line-soft bg-canvas p-3">
              <div className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-xs text-faint">
                <Search className="size-3.5" />
                <span className="text-dim">tekrar</span>
                <kbd className="ml-auto rounded border border-line bg-raised px-1.5 text-[9px] text-dim">
                  ↵
                </kbd>
              </div>
              <div className="mt-2 space-y-1">
                {["Aylık rapor hazırlama (yinelenen)", "Faturaları kontrol listesine ekle", "Aylık bütçe – operasyon"].map(
                  (r) => (
                    <div
                      key={r}
                      className="flex items-center gap-2 rounded-md px-3 py-1.5 text-[11px] text-dim hover:bg-surface"
                    >
                      <span className="size-1.5 rounded-full bg-accent/60" />
                      {r}
                    </div>
                  ),
                )}
              </div>
            </div>
          </SpotCard>
        </Reveal>

        {/* Kartlar derinliği */}
        <Reveal className="lg:col-span-3">
          <SpotCard className="group h-full rounded-2xl border border-line-soft bg-raised/70 p-6 transition-colors hover:border-accent/40">
            <Repeat className="size-5 text-accent-soft" />
            <h3 className="mt-3 text-xl font-bold">Alt kartlar, bağımlılıklar, yinelenen kartlar</h3>
            <p className="mt-2 text-sm leading-relaxed text-dim">
              Döngü denetimli görev bağımlılıkları iş sırasını korur; günlük,
              haftalık veya aylık yinelenen kartları sunucu her dönem için
              yalnızca bir kez oluşturur.
            </p>
            {/* Bağımlılık zinciri */}
            <div className="mt-5 flex flex-col gap-2">
              {["Tasarım notu onayı", "Yayın metnini geçir", "Canlıya kaldır"].map(
                (s, i) => (
                  <div key={s} className="flex items-center gap-2.5">
                    <span
                      className={`size-4 rounded-full ${i === 2 ? "" : "bg-emerald-500/25"} flex items-center justify-center border ${
                        i === 2 ? "border-accent/60 border-dashed" : "border-emerald-500/60"
                      }`}
                    >
                      {i < 2 && <span className="size-1.5 rounded-full bg-emerald-400" />}
                    </span>
                    <span
                      className={`rounded-md border px-2.5 py-1 text-[11px] ${
                        i === 2
                          ? "border-accent/40 bg-tint/60 text-ink"
                          : "border-line-soft bg-canvas text-dim line-through decoration-faint"
                      }`}
                    >
                      {s}
                    </span>
                  </div>
                ),
              )}
            </div>
          </SpotCard>
        </Reveal>

        {/* Formlar & özel alanlar */}
        <Reveal delay={80} className="lg:col-span-3">
          <SpotCard className="group h-full rounded-2xl border border-line-soft bg-raised/70 p-6 transition-colors hover:border-accent/40">
            <ListTodo className="size-5 text-accent-soft" />
            <h3 className="mt-3 text-xl font-bold">Formlar ve özel alanlar</h3>
            <p className="mt-2 text-sm leading-relaxed text-dim">
              Kartlarınıza kendi rakam, tarih ve metin alanı ekleyin; formları pano
              üyeleriyle paylaşın, gelen yanıtları tek tıkla karta dönüştürün ve
              panonun özet paneliyle durumu görün.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              {[
                { v: "24", l: "Bu hafta gelen form" },
                { v: "142", l: "Kart" },
                { v: "%87", l: "Tamamlanma" },
              ].map((s) => (
                <div key={s.l} className="rounded-xl border border-line-soft bg-canvas py-3">
                  <p className="text-xl font-bold text-accent-soft">{s.v}</p>
                  <p className="mt-1 text-[10px] text-faint">{s.l}</p>
                </div>
              ))}
            </div>
          </SpotCard>
        </Reveal>
      </div>
    </section>
  );
}
