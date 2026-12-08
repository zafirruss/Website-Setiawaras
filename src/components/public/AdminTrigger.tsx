"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";

/**
 * Tombol login admin yang tersembunyi: simbol "©" di footer.
 * Klik 3 kali berturut-turut (dalam 1,5 detik) untuk membuka halaman login admin.
 * Ini hanya menyembunyikan jalan masuknya; keamanan sebenarnya ada pada login,
 * middleware, dan pemeriksaan hak akses di server.
 */
export default function AdminTrigger() {
  const router = useRouter();
  const clicks = useRef<number[]>([]);

  function handleClick() {
    const now = Date.now();
    clicks.current = [...clicks.current.filter((t) => now - t < 1500), now];
    if (clicks.current.length >= 3) {
      clicks.current = [];
      router.push("/admin/login");
    }
  }

  return (
    <button type="button" className="admin-trigger" onClick={handleClick} tabIndex={-1} aria-hidden="true">
      ©
    </button>
  );
}
