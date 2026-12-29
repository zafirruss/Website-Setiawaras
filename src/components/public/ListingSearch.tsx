"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import Icon from "@/components/Icon";

/**
 * Kotak cari di halaman daftar: hasil diperbarui otomatis saat mengetik (jeda 400 ms),
 * tanpa harus menekan Enter. Tetap berupa <form> GET biasa, jadi tanpa JS pun berfungsi.
 */
export default function ListingSearch({
  initial,
  kategori,
  param = "kategori",
  placeholder,
}: {
  initial: string;
  kategori?: string;
  /** Nama parameter filter di URL (mis. "dusun" untuk halaman berita). */
  param?: string;
  placeholder: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [value, setValue] = useState(initial);
  const [pending, startTransition] = useTransition();
  const last = useRef(initial.trim());

  useEffect(() => {
    const q = value.trim();
    if (q === last.current) return;
    const timer = setTimeout(() => {
      last.current = q;
      const qs = new URLSearchParams();
      if (kategori) qs.set(param, kategori);
      if (q) qs.set("q", q);
      const s = qs.toString();
      startTransition(() => router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false }));
    }, 400);
    return () => clearTimeout(timer);
  }, [value, kategori, param, pathname, router]);

  return (
    <form className={`search-field ${pending ? "is-loading" : ""}`} role="search" action={pathname} method="get">
      <Icon name="search" size={17} />
      <input
        aria-label="Cari dalam daftar"
        name="q"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        value={value}
        maxLength={80}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
      />
      {kategori && <input type="hidden" name={param} value={kategori} />}
      {value && (
        <button type="button" className="search-clear" aria-label="Hapus kata kunci" onClick={() => setValue("")}>
          <Icon name="close" size={15} />
        </button>
      )}
    </form>
  );
}
