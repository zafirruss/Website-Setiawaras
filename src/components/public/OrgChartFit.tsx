"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * Wadah bagan struktur yang selalu muat selebar layar.
 * Bila bagan pohon klasik (garis datar) lebih lebar dari layar karena perangkatnya banyak,
 * bagan beralih ke susunan bertumpuk (kelas `is-compact`): cabang tetap turun ke bawah,
 * kartu yang tidak muat pindah ke baris berikutnya, jadi tidak perlu digeser kanan-kiri.
 * Di tablet/HP susunan bertumpuk sudah dipakai lewat media query, tanpa menunggu JavaScript.
 */
export default function OrgChartFit({ children, label }: { children: ReactNode; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let lastWidth = -1;
    const check = () => {
      const width = el.clientWidth;
      if (width === lastWidth) return;
      lastWidth = width;
      // Ukur dalam susunan klasik; perubahan kelas sementara ini tidak sempat tergambar.
      const was = el.classList.contains("is-compact");
      el.classList.remove("is-compact");
      const box = el.getBoundingClientRect();
      let over = false;
      for (const card of el.querySelectorAll<HTMLElement>(".official-card")) {
        const r = card.getBoundingClientRect();
        if (r.left < box.left - 1 || r.right > box.right + 1) {
          over = true;
          break;
        }
      }
      el.classList.toggle("is-compact", was);
      setCompact(over);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} className={`org-chart${compact ? " is-compact" : ""}`} aria-label={label}>
      {children}
    </div>
  );
}
