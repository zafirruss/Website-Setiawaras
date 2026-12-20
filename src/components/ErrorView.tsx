"use client";

import { startTransition, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

/**
 * Tampilan galat yang ramah untuk error.tsx. Galat paling umum adalah database yang sedang
 * tersendat; "Coba lagi" memuat ulang data dari server (router.refresh) lalu merender ulang.
 */
export default function ErrorView({
  error,
  reset,
  homeHref = "/",
  homeLabel = "Kembali ke beranda",
}: {
  error: Error & { digest?: string };
  reset: () => void;
  homeHref?: string;
  homeLabel?: string;
}) {
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    console.error(error);
  }, [error]);

  function retry() {
    setRetrying(true);
    startTransition(() => {
      router.refresh();
      reset();
      setRetrying(false);
    });
  }

  return (
    <div className="container section" role="alert" style={{ paddingBlock: 80, textAlign: "center", maxWidth: 640 }}>
      <h1 style={{ fontSize: "1.6rem" }}>Halaman belum dapat dimuat</h1>
      <p>
        Koneksi ke server sedang tersendat atau terjadi kesalahan sementara. Data Anda yang sudah tersimpan tetap aman.
        Silakan coba lagi beberapa saat.
      </p>
      <p style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 24 }}>
        <button type="button" className="button" onClick={retry} disabled={retrying}>
          {retrying ? "Memuat ulang…" : "Coba lagi"}
        </button>
        <Link className="button outline" href={homeHref}>
          {homeLabel}
        </Link>
      </p>
      {error.digest && (
        <p style={{ marginTop: 24, fontSize: ".8rem", opacity: 0.6 }}>Kode galat: {error.digest}</p>
      )}
    </div>
  );
}
