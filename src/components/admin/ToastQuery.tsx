"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Icon from "@/components/Icon";

/** Menampilkan notifikasi dari parameter ?msg=... lalu membersihkan alamatnya. */
export default function ToastQuery() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [toast, setToast] = useState<{ text: string; error: boolean } | null>(null);
  const msg = params.get("msg");
  const isError = params.get("err") === "1";

  useEffect(() => {
    if (!msg) return;
    setToast({ text: msg, error: isError });
    const next = new URLSearchParams(params.toString());
    next.delete("msg");
    next.delete("err");
    router.replace(next.toString() ? `${pathname}?${next.toString()}` : pathname, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [msg]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!toast) return null;
  return (
    <div className={`toast ${toast.error ? "toast-error" : ""}`} role="status">
      <Icon name={toast.error ? "info" : "check"} />
      {toast.text}
      <button aria-label="Tutup notifikasi" onClick={() => setToast(null)}>
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}
