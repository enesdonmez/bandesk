import { Check, CloudOff, Search, Star } from "lucide-react";

/**
 * Uygulamanın gerçek arayüzünden esinlenilmiş CSS kanban mock'u.
 * Feather yerine gerçek ürün ekran görüntünüzü koymak isterseniz
 * <img> yerine Public klasörüne atıp buraya ekleyebilirsiniz.
 */
export function BoardPreview() {
  return (
    <div className="relative mx-auto mt-16 max-w-5xl animate-[float-y_7s_ease-in-out_infinite]">
      {/* arkadaki glow */}
      <div className="absolute -inset-x-16 -top-24 h-full rounded-[48px] bg-[radial-gradient(60%_55%_at_50%_35%,#2563eb2e,transparent_70%)] blur-2xl" />

      <div className="relative overflow-hidden rounded-2xl border border-line bg-raised shadow-[0_40px_120px_-20px_#050a14cc]">
        {/* Pencere üst çubuğu */}
        <div className="flex items-center gap-3 border-b border-line-soft bg-surface px-4 py-3">
          <span className="size-3 rounded-full bg-[#ff5f57]" />
          <span className="size-3 rounded-full bg-[#febc2e]" />
          <span className="size-3 rounded-full bg-[#28c840]" />
          <div className="mx-auto flex h-7 w-72 items-center justify-center gap-2 rounded-md border border-line-soft bg-canvas px-3 text-xs text-faint">
            <Search className="size-3" />
            <span>Ürün yol haritası</span>
            <kbd className="ml-6 rounded border border-line bg-raised px-1.5 py-px text-[10px] text-dim">
              Ctrl K
            </kbd>
          </div>
          <div className="flex items-center gap-1.5">
            <Star className="size-3.5 text-[#febc2e]" fill="#febc2e" />
            <CloudOff className="size-3.5 text-dim" />
          </div>
        </div>

        {/* Gövde: sidebar + kanban kolonları */}
        <div className="flex bg-[#0d1420]">
          {/* Sidebar */}
          <div className="hidden w-52 shrink-0 flex-col gap-2 border-r border-line-soft bg-surface p-4 sm:flex">
            <div className="mb-2 flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-md bg-tint text-xs font-bold text-accent-soft">
                AV
              </div>
              <div>
                <p className="text-xs font-semibold text-ink">Acme a.ş.</p>
                <p className="text-[10px] text-faint">Çalışma alanı</p>
              </div>
            </div>
            {["Panolar", "Sayfalar", "Gelen kutusu", "Arşiv"].map((l, i) => (
              <div
                key={l}
                className={`flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs ${
                  i === 0 ? "bg-tint text-accent-soft" : "text-dim"
                }`}
              >
                {l}
                {i === 0 && (
                  <span className="rounded bg-accent-strong/30 px-1.5 text-[10px] text-accent-soft">
                    4
                  </span>
                )}
              </div>
            ))}
            <p className="mt-3 px-2.5 text-[10px] font-semibold tracking-wider text-faint uppercase">
              Panolar
            </p>
            {["Ürün", "Pazarlama", "Operasyon"].map((b) => (
              <div key={b} className="flex items-center gap-2 px-2.5 py-1 text-xs text-dim">
                <span className="size-2.5 rounded-sm bg-accent/70" />
                {b}
              </div>
            ))}
          </div>

          {/* Kanban */}
          <div className="flex-1 overflow-hidden p-4">
            <div className="mb-4 flex items-baseline gap-3">
              <h3 className="text-sm font-bold text-ink">Ürün yol haritası</h3>
              <span className="text-[11px] text-faint">4 liste · 12 kart</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {/* ÜBacklog */}
              <Kol title="Yapılacak" count={4} hint="text-faint">
                <Kart
                  label="Hata"
                  labelCls="bg-[#ef4444]/25 text-[#fca5a5]"
                  title="Kart kapak rengi kaydedilmiyor"
                  items={3}
                  done={3}
                  comments={2}
                />
                <Kart
                  label="Özellik"
                  labelCls="bg-[#3b82f6]/25 text-accent-soft"
                  title="Takvim görünümünde sürükle-bırak"
                  members
                  date="Eki 24"
                />
              </Kol>
              <Kol title="Devam ediyor" count={5} hint="text-accent-soft">
                <Kart
                  label="Özellik"
                  labelCls="bg-[#3b82f6]/25 text-accent-soft"
                  title="Çevrimdışı dosya kuyruğu yeniden denemesi"
                  cover="#1c3152"
                  members
                  checklist
                />
                <Kart
                  title="Hoş geldiniz sayfası taslağı"
                  items={5}
                  done={1}
                  comments={7}
                />
              </Kol>
              <Kol title="Tamamlandı" count={3} hint="text-emerald-400/80">
                <Kart title="JWT ile oturum yenileme" done titleCls>
                  {null}
                </Kart>
                <Kart
                  label="Hata"
                  labelCls="bg-[#ef4444]/25 text-[#fca5a5]"
                  title="Ctrl+K sonuç sıralaması"
                  done
                >
                  {null}
                </Kart>
              </Kol>
            </div>
          </div>
        </div>

        {/* Eşitleme durum çubuğu */}
        <div className="flex items-center justify-between border-t border-line-soft bg-surface px-4 py-2.5">
          <div className="flex items-center gap-2 text-[11px] text-dim">
            <span className="size-2 animate-pulse rounded-full bg-emerald-400" />
            3 değişiklik kuyruğa alındı · bağlantı gelince eşitlenecek
          </div>
          <div className="hidden gap-1.5 sm:flex">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-1 w-8 overflow-hidden rounded-full bg-line-soft"
              >
                <span
                  className="block h-full w-full rounded-full bg-accent/60"
                  style={{ animation: `slide-progress 2.2s ${i * 0.4}s ease-out infinite` }}
                />
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Kol({
  title,
  count,
  hint,
  children,
}: {
  title: string;
  count: number;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-64 flex-col gap-2.5 rounded-xl border border-line-soft bg-canvas/60 p-3">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
          {title}
          <span className={`text-[10px] font-medium ${hint}`}>{count}</span>
        </span>
        <span className="text-dim/60">+</span>
      </div>
      <div className="flex flex-col gap-2.5">{children}</div>
    </div>
  );
}

function Kart({
  title,
  label,
  labelCls = "",
  items,
  done,
  comments,
  members,
  date,
  checklist,
  cover,
  titleCls,
  children,
}: {
  title: string;
  label?: string;
  labelCls?: string;
  items?: number;
  done?: number | boolean;
  comments?: number;
  members?: boolean;
  date?: string;
  checklist?: boolean;
  cover?: string;
  titleCls?: boolean;
  children?: React.ReactNode;
}) {
  const isDone = done === true;
  const checked = typeof done === "number" ? done : isDone ? (items ?? 1) : 0;
  return (
    <div className="rounded-lg border border-line bg-raised p-2.5 shadow-[0_2px_6px_#00000030]">
      {cover && (
        <div
          className="mb-2 h-6 rounded-md"
          style={{ background: `linear-gradient(90deg, ${cover}, #2563eb55)` }}
        />
      )}
      {label && (
        <span
          className={`mb-1.5 inline-block rounded px-1.5 py-px text-[9px] font-semibold ${labelCls}`}
        >
          {label}
        </span>
      )}
      <p
        className={`text-[11px] leading-snug ${
          isDone || titleCls ? "text-dim line-through decoration-faint" : "text-ink"
        }`}
      >
        {title}
      </p>
      <div className="mt-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-[9px] text-faint">
          {items !== undefined && (
            <span className="flex items-center gap-1">
              <Check className="size-2.5" />
              {checked}/{items}
            </span>
          )}
          {comments !== undefined && <span>💬 {comments}</span>}
          {checklist && <span>☑ 2/4</span>}
          {date && (
            <span className="rounded bg-tint px-1 py-px font-medium text-accent-soft">
              {date}
            </span>
          )}
        </div>
        {(members || isDone) && (
          <div className="flex -space-x-1">
            {["A", "M", "E"].slice(0, isDone ? 1 : 2).map((ch, i) => (
              <span
                key={i}
                className="flex size-4 items-center justify-center rounded-full border border-raised bg-tint text-[7px] font-bold text-accent-soft"
              >
                {ch}
              </span>
            ))}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
