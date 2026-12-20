"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";
import { Brand, toHref, type BrandInfo } from "@/components/public/ui";
import { menuItems, pageInfo, profileMenu } from "@/lib/site";
import type { Entry } from "@/lib/queries";
import { optimizeImage } from "@/lib/utils";

export default function SiteHeader({
  brand,
  button,
}: {
  brand: BrandInfo;
  button: { text: string; href: string };
}) {
  const pathname = usePathname();
  const page = pathname.split("/")[1] ?? "";
  const isHome = pathname === "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdown, setDropdown] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navRef = useRef<HTMLElement>(null);

  // Tutup menu saat berpindah halaman.
  useEffect(() => {
    setMobileOpen(false);
    setDropdown("");
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  // Submenu tertutup otomatis bila pengguna menekan/mengetuk di mana pun di luar menu yang terbuka,
  // atau bila fokus keyboard berpindah keluar darinya.
  useEffect(() => {
    if (!dropdown) return;
    const openEl = () => navRef.current?.querySelector<HTMLElement>(`[data-dropdown="${dropdown}"]`) ?? null;
    const onPointer = (e: PointerEvent) => {
      if (!openEl()?.contains(e.target as Node)) setDropdown("");
    };
    const onFocus = (e: FocusEvent) => {
      if (e.target instanceof Node && !openEl()?.contains(e.target)) setDropdown("");
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("focusin", onFocus);
    };
  }, [dropdown]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setDropdown("");
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Pencarian langsung (debounce 250 ms).
  useEffect(() => {
    if (!searchOpen) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        const json = (await res.json()) as { results: Entry[] };
        setResults(json.results ?? []);
      } catch {
        /* dibatalkan atau offline */
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, searchOpen]);

  const groups = [
    { name: "Profil Desa", key: "profil", items: profileMenu },
    { name: "Potensi Desa", key: "potensi", items: menuItems.slice(1, 4) },
    {
      name: "Informasi",
      key: "informasi",
      items: [
        ...menuItems.slice(4),
        { name: "Berita & Pengumuman", path: "berita", icon: "file", desc: "Kabar terbaru dari desa" },
      ],
    },
  ];

  return (
    <>
      <a className="skip-link" href="#main-content">
        Langsung ke konten
      </a>
      <header>
        <div className="container header-inner">
          <Brand brand={brand} />
          <nav ref={navRef} className={mobileOpen ? "nav-open" : ""} aria-label="Navigasi utama">
            <Link className={isHome ? "active" : ""} href="/">
              Beranda
            </Link>
            {groups.map((group) => {
              const open = dropdown === group.key;
              return (
                <div className={`nav-dropdown ${open ? "is-open" : ""}`} key={group.key} data-dropdown={group.key}>
                  <button
                    className={group.items.some((item) => item.path === page) ? "active" : ""}
                    onClick={() => setDropdown(open ? "" : group.key)}
                    aria-expanded={open}
                    aria-controls={`submenu-${group.key}`}
                  >
                    {group.name}
                    <Icon name="chevron" size={13} />
                  </button>
                  {/* Selalu dirender agar bisa dianimasikan masuk & keluar; saat tertutup tidak bisa difokus (inert). */}
                  <div id={`submenu-${group.key}`} className={`dropdown-panel ${open ? "is-open" : ""}`} inert={!open}>
                    <div className="dropdown-inner">
                      {group.items.map((item) => (
                        <Link key={item.path} href={`/${item.path}`} onClick={() => setDropdown("")}>
                          <span>
                            <Icon name={item.icon} />
                          </span>
                          <div>
                            <strong>{item.name}</strong>
                            <small>{item.desc}</small>
                          </div>
                          <Icon name="diagonal" size={15} />
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
            <Link className={page === "galeri" ? "active" : ""} href="/galeri">
              Galeri
            </Link>
            <Link className={page === "kontak" ? "active" : ""} href="/kontak">
              Kontak
            </Link>
          </nav>
          <div className="header-actions">
            <button className="icon-button search-button" aria-label="Cari informasi desa" onClick={() => setSearchOpen(true)}>
              <Icon name="search" size={21} />
            </button>
            <Link className="button" href={toHref(button.href)}>
              {button.text}
              <Icon name="arrow" size={17} />
            </Link>
            <button
              className="icon-button mobile-menu"
              aria-label="Buka navigasi"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              <Icon name={mobileOpen ? "close" : "menu"} />
            </button>
          </div>
        </div>
      </header>

      {searchOpen && (
        <div className="modal-backdrop" onClick={() => setSearchOpen(false)}>
          <section
            className="search-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Pencarian desa"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-top">
              <h2>Cari cerita & potensi desa</h2>
              <button className="icon-button" aria-label="Tutup pencarian" onClick={() => setSearchOpen(false)}>
                <Icon name="close" />
              </button>
            </div>
            <div className="search-field">
              <Icon name="search" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari wisata, UMKM, tanaman obat..."
                aria-label="Kata kunci pencarian"
              />
            </div>
            <p className="search-caption" aria-live="polite">
              {query ? `Hasil untuk “${query}”` : "Jelajahi informasi pilihan"}
            </p>
            <div className="search-results">
              {results.map((e) => (
                <Link href={`/${e.type}/${e.id}`} key={`${e.type}-${e.id}`} onClick={() => setSearchOpen(false)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={optimizeImage(e.image, 200)} alt="" />
                  <div>
                    <small>{pageInfo[e.type]?.eyebrow}</small>
                    <strong>{e.title}</strong>
                  </div>
                  <Icon name="arrow" size={17} />
                </Link>
              ))}
              {!loading && query && results.length === 0 && (
                <div className="empty-state">
                  <Icon name="search" size={35} />
                  <h3>Belum ada hasil</h3>
                  <p>Coba kata kunci lain, misalnya nama wisata, usaha, atau tanaman.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
