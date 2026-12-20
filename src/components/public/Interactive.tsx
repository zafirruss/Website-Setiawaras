"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";

/** Salin teks ke papan klip; menampilkan "Tersalin" sebentar sebagai umpan balik. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Cadangan untuk browser lama / konteks non-HTTPS.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

function useFlash(ms = 1800): [boolean, () => void] {
  const [on, setOn] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [
    on,
    () => {
      setOn(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setOn(false), ms);
    },
  ];
}

/** Tombol ikon kecil "salin" di samping nomor telepon, email, atau alamat. */
export function CopyButton({ text, label = "Salin" }: { text: string; label?: string }) {
  const [done, flash] = useFlash();
  return (
    <button
      type="button"
      className={`copy-chip ${done ? "is-done" : ""}`}
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (await copyText(text)) flash();
      }}
      aria-label={`${label}: ${text}`}
    >
      <Icon name={done ? "check" : "clipboard"} size={13} />
      <span aria-live="polite">{done ? "Tersalin" : label}</span>
    </button>
  );
}

/** Bagikan halaman: lembar bagikan bawaan HP bila ada, selain itu salin tautan. */
export function ShareButton({ title, text }: { title: string; text?: string }) {
  const [done, flash] = useFlash();
  return (
    <button
      type="button"
      className={`button outline share-button ${done ? "is-done" : ""}`}
      onClick={async () => {
        const url = window.location.href;
        const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
        if (nav.share) {
          try {
            await nav.share({ title, text, url });
            return;
          } catch (err) {
            if ((err as Error)?.name === "AbortError") return;
          }
        }
        if (await copyText(url)) flash();
      }}
    >
      <Icon name={done ? "check" : "send"} size={17} />
      <span aria-live="polite">{done ? "Tautan tersalin" : "Bagikan halaman ini"}</span>
    </button>
  );
}

type View = "grid" | "list";
const VIEW_KEY = "setiawaras:listing-view";

/** Daftar kartu dengan pilihan tampilan Kisi / Daftar (diingat di perangkat). */
export function ListingView({ children, count }: { children: React.ReactNode; count: React.ReactNode }) {
  const [view, setView] = useState<View>("grid");
  useEffect(() => {
    const saved = window.localStorage.getItem(VIEW_KEY);
    if (saved === "list" || saved === "grid") setView(saved);
  }, []);
  const choose = (v: View) => {
    setView(v);
    try {
      window.localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* penyimpanan penuh / diblokir */
    }
  };
  return (
    <>
      <div className="listing-toolbar">
        <p className="result-count">{count}</p>
        <div className="view-toggle" role="group" aria-label="Pilih tampilan">
          <button type="button" aria-pressed={view === "grid"} onClick={() => choose("grid")} title="Tampilan kisi">
            <Icon name="grid" size={16} />
            <span>Kisi</span>
          </button>
          <button type="button" aria-pressed={view === "list"} onClick={() => choose("list")} title="Tampilan daftar">
            <Icon name="list" size={16} />
            <span>Daftar</span>
          </button>
        </div>
      </div>
      <div className={`card-grid ${view === "list" ? "is-list" : ""}`}>{children}</div>
    </>
  );
}

/** Navigasi tab dengan tombol panah kiri/kanan, Home, dan End (pola WAI-ARIA tabs). */
export function onTabKey<T>(e: React.KeyboardEvent, list: readonly T[], current: T, select: (t: T) => void) {
  const i = list.indexOf(current);
  let next = -1;
  if (e.key === "ArrowRight") next = (i + 1) % list.length;
  else if (e.key === "ArrowLeft") next = (i - 1 + list.length) % list.length;
  else if (e.key === "Home") next = 0;
  else if (e.key === "End") next = list.length - 1;
  if (next < 0) return;
  e.preventDefault();
  select(list[next]);
  const buttons = (e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role="tab"]');
  buttons[next]?.focus();
}
