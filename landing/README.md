# Bandesk Landing Page

Bandesk (çevrimdışı-First ekip Kanban) masaüstü uygulamasının Next.js landing page'i.
Ana uygulamayla **bağımsızdır**; yalnızca bu klasörde yaşamaktadır (root `package.json`
etkilenmez), ana uygulama koduna hiçbir müdahalede bulunulmadı.

## Kurulum ve çalıştırma

```powershell
cd landing
npm install
npm run dev        # http://localhost:3200
```

Üretim derlemesi:

```powershell
npm run build
npm start
```

## Yapı

```
app/
  layout.tsx       # Root layout, metadata, Manrope + DM Sans fontları
  page.tsx         # Bölüm bileştirme
  globals.css      # Tailwind v4 tokenları (@theme), animasyonlar
components/
  Navbar.tsx       # Sticky navigasyon + B monogramı (build/icon.svg çizimi)
  Hero.tsx         # Başlık + CTA + grid/spotlight arkaplan
  BoardPreview.tsx # Uygulama arayüzünden esinlenilmiş CSS kanban mock'u
  BentoGrid.tsx    # 6 özelliklik bento ızgara (hover spotlight'lı)
  Marquee.tsx      # Sonsuz kayan özellik şeridi
  SyncSection.tsx  # Çevrimdışı-first eşitleme akışı (3 adım)
  SecuritySection.tsx
  CtaSection.tsx   # İndir + self-host
  Footer.tsx
  Reveal.tsx       # IntersectionObserver scroll-reveal
  SpotCard.tsx     # Fareyi takip eden spotlight efekti
```

## Notlar

- Stil, ana uygulamanın dark teması paletini aynen kullanır: `#101722` yüzeyler,
  `#2563eb`/`#3b82b6` mavi vurgu, DM Sans & Manrope fontları.
- 21st.dev landing template'lerindeki desenler (spotlight hero, bento grid, marquee,
  scroll reveal) CSS animasyonlarıyla elden yazıldı; `framer-motion` gibi bağımlılık
  eklenmedi.
- Href'ler (`#indir`, `#`) placeholder'dır; gerçek indirme/güncelleme URL'niz
  `.env` dosyasındaki `PANO_UPDATE_URL` değerine bağlanmalıdır.
