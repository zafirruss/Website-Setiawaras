"use client";

import ErrorView from "@/components/ErrorView";

export default function PrintError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView error={error} reset={reset} homeHref="/evakuasi" homeLabel="Kembali ke Evakuasi" />;
}
