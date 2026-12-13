import { Logo } from "@/components/Navbar";

const COLUMNS = [
  {
    title: "Ürün",
    links: ["Özellikler", "Çevrimdışı eşitleme", "Güvenlik", "Sürüm notları"],
    hrefs: ["#ozellikler", "#esitleme", "#guvenlik", "#"],
  },
  {
    title: "Kaynaklar",
    links: ["Kurulum kılavuzu", "API dokümanı", "Mimari ve eşzamanlama", "Sıkça sorulanlar"],
    hrefs: ["#", "#", "#", "#"],
  },
  {
    title: "Proje",
    links: ["Kaynak kod", "Sorun bildir", "Katkı rehberi", "Lisans"],
    hrefs: ["#", "#", "#", "#"],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-line-soft bg-surface/50">
      <div className="mx-auto max-w-6xl px-5 py-14">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div className="max-w-xs">
            <div className="flex items-center gap-2.5">
              <Logo size={28} />
              <span className="text-lg font-bold tracking-tight text-ink">
                Bandesk<span className="text-accent">.</span>
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-dim">
              Ekipler için çevrimdışı Kanban. Panolar, sayfalar ve eşitleme — hepsi
              önce cihazınıza yazar.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="text-xs font-semibold tracking-wider text-ink uppercase">
                  {col.title}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l, i) => (
                    <li key={l}>
                      <a
                        href={col.hrefs[i]}
                        className="text-sm text-dim transition-colors hover:text-ink"
                      >
                        {l}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-line-soft pt-6 text-xs text-faint sm:flex-row">
          <span>© {new Date().getFullYear()} Bandesk. Tüm hakları saklıdır.</span>
          <span>Electron · React · TypeScript · PostgreSQL · MinIO</span>
        </div>
      </div>
    </footer>
  );
}
