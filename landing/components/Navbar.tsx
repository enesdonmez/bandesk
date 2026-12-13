"use client";

import { useEffect, useState } from "react";
import { Code, Download, Menu, X } from "lucide-react";
import { cn } from "@/lib/cn";

/** Bandesk "B" monogramı (build/icon.svg değerlendirilerek inline çizildi) */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 256 256"
      width={size}
      height={size}
      fill="none"
      aria-hidden
      className="drop-shadow-[0_2px_10px_#2563eb66]"
    >
      <rect x="12" y="12" width="232" height="232" rx="63" fill="#2563eb" />
      <path
        fill="#fff"
        fillRule="evenodd"
        d="M80 54H129C160 54 178 71 178 96C178 109 172 119 160 125C178 131 188 143 188 160C188 187 167 202 135 202H80C75.6 202 72 198.4 72 194V62C72 57.6 75.6 54 80 54ZM102 82V113H126C140 113 148 108 148 98C148 87 140 82 126 82H102ZM102 139V176H133C149 176 158 170 158 158C158 146 149 139 133 139H102Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

const LINKS = [
  { href: "#ozellikler", label: "Özellikler" },
  { href: "#esitleme", label: "Eşitleme" },
  { href: "#guvenlik", label: "Güvenlik" },
  { href: "#indir", label: "İndir" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled
          ? "border-b border-line-soft bg-canvas/80 backdrop-blur-xl"
          : "border-b border-transparent",
      )}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <a href="#" className="flex items-center gap-2.5">
          <Logo size={30} />
          <span className="text-lg font-bold tracking-tight text-ink">
            Bandesk<span className="text-accent">.</span>
          </span>
          <span className="hidden rounded-full border border-line bg-raised px-2 py-0.5 text-[11px] text-dim sm:inline-block">
            v0.2.0 for Windows
          </span>
        </a>

        <div className="hidden items-center gap-7 md:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-sm text-dim transition-colors hover:text-ink"
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <a
            href="#"
            className="hidden h-9 w-9 items-center justify-center rounded-lg border border-line text-dim transition-colors hover:border-accent/60 hover:text-ink md:flex"
            aria-label="Kaynak kod"
          >
            <Code className="size-4" />
          </a>
          <a
            href="#indir"
            className="hidden h-9 items-center gap-2 rounded-lg bg-accent-strong px-4 text-sm font-semibold text-white shadow-[0_4px_18px_#2563eb55] transition-colors hover:bg-accent sm:flex"
          >
            <Download className="size-4" />
            Download
          </a>
          <button
            onClick={() => setOpen(!open)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-dim md:hidden"
            aria-label="Menu"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-line-soft bg-canvas/95 px-5 pb-4 backdrop-blur-xl md:hidden">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block py-2.5 text-sm text-dim hover:text-ink"
            >
              {l.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}
