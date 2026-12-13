"use client";

import { useEffect, useRef } from "react";
import type { HTMLAttributes } from "react";

/**
 * 21st.dev bento kartlarındaki hover spotlight etkisi:
 * fare nereye gelirse parlamayla birlikte gelerek takip eder.
 */
export function SpotCard({ className = "", ...rest }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const move = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
      el.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
    };
    el.addEventListener("pointermove", move);
    return () => el.removeEventListener("pointermove", move);
  }, []);

  return <div ref={ref} className={`spot-card ${className}`} {...rest} />;
}
