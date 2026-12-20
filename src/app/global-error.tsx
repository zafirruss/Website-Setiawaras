"use client";

import "./globals.css";
import ErrorView from "@/components/ErrorView";

/** Lapis terakhir bila layout utama pun gagal dimuat (menggantikan seluruh halaman). */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="id">
      <body>
        <ErrorView error={error} reset={reset} />
      </body>
    </html>
  );
}
