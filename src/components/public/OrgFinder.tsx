"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Pencarian di bagan struktur: perangkat yang cocok (nama, jabatan, atau dusun) disorot,
 * yang lain diredupkan, dan cabang yang berisi hasil dibuka otomatis di tampilan HP.
 * Bagan tetap dirender server; komponen ini hanya menambah/menghapus kelas pada kartunya.
 */
export default function OrgFinder() {
  const ref = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState(0);

  useEffect(() => {
    const root = ref.current?.closest(".structure-section");
    if (!root) return;
    const query = norm(q);
    root.classList.toggle("is-filtering", Boolean(query));
    let count = 0;
    for (const card of root.querySelectorAll<HTMLElement>(".official-card")) {
      const match = Boolean(query) && norm(card.textContent ?? "").includes(query);
      card.classList.toggle("is-match", match);
      if (!match) continue;
      // Buka setiap cabang yang memuat hasil (daftar lipat di HP).
      let d = card.parentElement?.closest("details");
      while (d) {
        d.open = true;
        d = d.parentElement?.closest("details") ?? null;
      }
      if (card.offsetParent !== null) count++;
    }
    setHits(count);
  }, [q]);

  const firstMatch = () => {
    const root = ref.current?.closest(".structure-section");
    const el = Array.from(root?.querySelectorAll<HTMLElement>(".official-card.is-match") ?? []).find((c) => c.offsetParent !== null);
    el?.scrollIntoView({ behavior: document.documentElement.classList.contains("lite") ? "auto" : "smooth", block: "center" });
  };

  const setAll = (open: boolean) => {
    ref.current
      ?.closest(".structure-section")
      ?.querySelectorAll<HTMLDetailsElement>(".org-list details")
      .forEach((d) => (d.open = open));
  };

  return (
    <div className="org-finder" ref={ref}>
      <form
        className="search-field"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          firstMatch();
        }}
      >
        <Icon name="search" size={17} />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari nama, jabatan, atau dusun..."
          aria-label="Cari perangkat desa"
          autoComplete="off"
          maxLength={60}
        />
        {q && (
          <button type="button" className="search-clear" aria-label="Hapus kata kunci" onClick={() => setQ("")}>
            <Icon name="close" size={15} />
          </button>
        )}
      </form>
      <p className="org-finder-status" aria-live="polite">
        {q.trim() ? (
          hits ? (
            <>
              <strong>{hits}</strong> perangkat cocok.{" "}
              <button type="button" className="text-link" onClick={firstMatch}>
                Lihat
                <Icon name="arrow" size={14} />
              </button>
            </>
          ) : (
            "Tidak ada yang cocok. Coba kata kunci lain."
          )
        ) : (
          "Ketik untuk menyorot perangkat desa pada bagan."
        )}
      </p>
      <div className="org-expand">
        <button type="button" className="button outline" onClick={() => setAll(true)}>
          Buka semua
        </button>
        <button type="button" className="button outline" onClick={() => setAll(false)}>
          Tutup semua
        </button>
      </div>
    </div>
  );
}
