import { Database, Send, WifiOff } from "lucide-react";
import { Reveal } from "@/components/Reveal";

const STEPS = [
  {
    icon: Database,
    title: "1. Önce diske yaz",
    text: "Her değişiklik, sunucuyu beklemeden yerel SQLite dosyasına işlenir. SQLite gerçek bir dosya biçimi üretir; her yazma atomik yeniden adlandırmayla kaydedilir. Uygulama ağır bağlantıda bile anında tepki verir.",
  },
  {
    icon: Send,
    title: "2. Kuyruk sırayla gider",
    text: "İşlemler kimlikleriyle sıralı gönderilir; aynı işlem yeniden gönderilirse sunucuda tekrar uygulanmaz. Uygulama kapansa dahi kuyruk korunur, oturum süresi dolunca aynı hesapla tekrar giriş yapıp devam edebilirsiniz.",
  },
  {
    icon: WifiOff,
    title: "3. Bağlantı gelince eşitlensin",
    text: "WebSocket yalnızca \"değişti\" sinyali taşır; somut veriyi HTTPS üzerinden alırsınız. Çakışan düzenlemelerde sunucunun kabul ettiği değişiklik kazanır; reddedilenler kuyruktan çıkarılır ve eşzamanlama panelinde saklanır.",
  },
];

export function SyncSection() {
  return (
    <section id="esitleme" className="relative border-y border-line-soft bg-surface/40 py-24">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal className="text-center">
          <p className="flex items-center justify-center gap-2 text-xs font-semibold tracking-widest text-accent-soft uppercase">
            <WifiOff className="size-3.5" /> Çevrimdışı-First
          </p>
          <h2 className="mx-auto mt-3 max-w-2xl text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            Nerede olursanız olun, işi yazın.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-dim">
            Metroda, uçakta, sahada; internet kesilse bile Bandesk kartlarınızı ve
            sayfalarınızı tamamen yerel hızda açıp düzenlemenize izin verir.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 100}>
              <div className="relative h-full rounded-2xl border border-line-soft bg-raised/70 p-6">
                <div className="flex size-10 items-center justify-center rounded-xl bg-tint text-accent-soft">
                  <s.icon className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-dim">{s.text}</p>
                {/* adım oku */}
                {i < STEPS.length - 1 && (
                  <span className="absolute top-10 -right-3.5 z-10 hidden h-7 w-7 items-center justify-center rounded-full border border-line bg-canvas text-xs text-accent md:flex">
                    →
                  </span>
                )}
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={200}>
          <p className="mx-auto mt-10 max-w-3xl rounded-xl border border-line-soft bg-canvas px-5 py-4 text-center text-sm text-dim">
            Basit alanlarda sunucunun kabul ettiği son değişiklik geçerlidir;
            taşıma işlemlerinde kesin sıralamayı sunucu belirler. Reddedilen
            işlemler kuyruktan çıkar, içerikleri eşzamanlama panelinde korunur.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
