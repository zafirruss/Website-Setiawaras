"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";

/**
 * Interaksi ringan untuk seluruh halaman publik, dalam satu komponen kecil:
 * - header menempel dan mengecil saat halaman digulir,
 * - elemen muncul halus saat masuk layar (hanya yang di bawah layar awal, jadi tidak ada kedip),
 * - angka ringkasan data "menghitung naik" saat pertama terlihat,
 * - tombol "kembali ke atas".
 *
 * Dibuat agar ringan di HP/laptop spesifikasi rendah: satu listener scroll pasif yang dibatasi
 * requestAnimationFrame, IntersectionObserver (bukan hitungan posisi tiap scroll), animasi hanya
 * memakai opacity/transform (diproses GPU), dipasang saat browser senggang (setelah halaman siap),
 * dan dimatikan bila pengguna memilih "kurangi gerakan", memakai mode hemat data, atau perangkatnya
 * berspesifikasi rendah (kelas "lite" di <html>).
 */

// Elemen yang diberi animasi muncul. Dipilih yang berupa "blok" agar jumlahnya sedikit.
const REVEAL =
  ".section-heading, .content-card, .quick-item, .home-data-item, .care-card, .about-copy, .about-visual," +
  " .culture-banner, .visit-cta, .stat-tile, .official-card, .contact-cards > *, .assembly-list > *, .gallery-strip > *";

// Angka yang dianimasikan (hanya komponen server yang isinya tidak diubah React lagi).
const COUNT_UP = ".home-data-item strong";

type NavigatorHints = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

/** Perangkat lemah / hemat data / kurangi gerakan: cukup tampilkan konten tanpa animasi. */
function prefersLite(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  const nav = navigator as NavigatorHints;
  if (nav.connection?.saveData) return true;
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) return true;
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 2) return true;
  return false;
}

/** Jalankan saat browser senggang (setelah React selesai menyambungkan halaman). */
function whenIdle(fn: () => void): () => void {
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(fn, { timeout: 1200 });
    return () => w.cancelIdleCallback?.(id);
  }
  const id = window.setTimeout(fn, 250);
  return () => window.clearTimeout(id);
}

const numberFormat = new Intl.NumberFormat("id-ID");

function countUp(el: HTMLElement) {
  const node = el.firstChild;
  if (!node || node.nodeType !== Node.TEXT_NODE || el.childNodes.length !== 1) return;
  const text = node.nodeValue?.trim() ?? "";
  // Hanya angka bulat murni berformat Indonesia, mis. "188" atau "1.204".
  if (!/^\d{1,3}(\.\d{3})*$/.test(text)) return;
  const target = Number(text.replace(/\./g, ""));
  if (!Number.isFinite(target) || target < 10) return;
  const duration = 900;
  const start = performance.now();
  el.style.setProperty("font-variant-numeric", "tabular-nums");
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    node.nodeValue = numberFormat.format(Math.round(target * eased));
    if (t < 1) requestAnimationFrame(step);
    else node.nodeValue = text;
  };
  requestAnimationFrame(step);
}

export default function SiteInteractions() {
  const pathname = usePathname();
  const [showTop, setShowTop] = useState(false);

  // Tandai perangkat ringan sekali di awal; CSS memakai kelas ini untuk mematikan animasi.
  useEffect(() => {
    document.documentElement.classList.toggle("lite", prefersLite());
  }, []);

  // Status gulir: satu listener pasif + rAF, hanya mengubah state bila nilainya berubah.
  useEffect(() => {
    const root = document.documentElement;
    let ticking = false;
    let lastTop = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      root.classList.toggle("is-scrolled", y > 24);
      const top = y > window.innerHeight * 1.2;
      if (top !== lastTop) {
        lastTop = top;
        setShowTop(top);
      }
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Animasi muncul + hitung naik, dipasang ulang setiap pindah halaman.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || prefersLite()) return;
    const main = document.getElementById("main-content");
    if (!main) return;
    let cancelScan: (() => void) | null = null;
    const seen = new WeakSet<Element>();

    // Pindai elemen yang belum pernah diproses. Dipanggil lagi bila isi halaman datang
    // belakangan (streaming / loading), jadi tidak ada bagian yang terlewat.
    const scan = () => {
      cancelScan = null;
      const fold = window.innerHeight;
      for (const el of main.querySelectorAll<HTMLElement>(REVEAL)) {
        if (seen.has(el)) continue;
        seen.add(el);
        // Yang sudah terlihat di layar tidak disembunyikan (menghindari kedip).
        if (el.getBoundingClientRect().top < fold) continue;
        el.classList.add("reveal");
        io.observe(el);
      }
      for (const el of main.querySelectorAll<HTMLElement>(COUNT_UP)) {
        if (seen.has(el)) continue;
        seen.add(el);
        el.dataset.countup = "";
        io.observe(el);
      }
    };
    const scheduleScan = () => {
      if (!cancelScan) cancelScan = whenIdle(scan);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          io.unobserve(el);
          if (el.dataset.countup !== undefined) {
            delete el.dataset.countup;
            countUp(el);
            continue;
          }
          el.classList.add("reveal-in");
          // Setelah selesai, lepas kelas animasi agar efek hover/transisi bawaan elemen berlaku lagi.
          window.setTimeout(() => el.classList.remove("reveal", "reveal-in"), 1000);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    // Hanya penambahan/penghapusan elemen yang dipantau (bukan perubahan kelas atau teks).
    const mo = new MutationObserver(scheduleScan);
    scheduleScan();
    mo.observe(main, { childList: true, subtree: true });

    return () => {
      cancelScan?.();
      mo.disconnect();
      io.disconnect();
    };
  }, [pathname]);

  return (
    <>
      {/* Garis progres gulir: digerakkan CSS (scroll-timeline), tanpa JavaScript. */}
      <div className="scroll-progress" aria-hidden="true" />
      <button
        type="button"
        className={`back-to-top ${showTop ? "show" : ""}`}
        aria-label="Kembali ke atas"
        tabIndex={showTop ? 0 : -1}
        onClick={() => {
          const smooth = !document.documentElement.classList.contains("lite");
          window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" });
          document.getElementById("main-content")?.focus({ preventScroll: true });
        }}
      >
        <Icon name="chevron" size={20} />
      </button>
    </>
  );
}
