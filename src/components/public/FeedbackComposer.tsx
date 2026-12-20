"use client";

import { useMemo, useState } from "react";
import Icon from "@/components/Icon";
import { whatsappHref } from "@/lib/utils";

const TOPICS = ["Pertanyaan", "Koreksi informasi", "Usulan konten", "Kerja sama"] as const;
const PAGES = [
  "Umum",
  "Profil & Sejarah",
  "Struktur Pemerintahan",
  "Data Desa",
  "Adat & Budaya",
  "UMKM Desa",
  "Wisata Desa",
  "Tanaman Obat",
  "Evakuasi Bencana",
  "Galeri",
  "Berita",
];
const MAX = 600;

/**
 * Penyusun pesan saran & koreksi. Tidak ada data yang disimpan di server: pesan disusun di
 * browser lalu dibuka di WhatsApp atau aplikasi email pengunjung untuk dikirim ke kanal resmi desa.
 */
export default function FeedbackComposer({ whatsapp, email, villageName }: { whatsapp?: string | null; email?: string | null; villageName: string }) {
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>("Pertanyaan");
  const [page, setPage] = useState("Umum");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [touched, setTouched] = useState(false);

  const text = useMemo(() => {
    const meta = [`Topik: ${topic}`, `Halaman: ${page}`, name.trim() && `Nama: ${name.trim()}`].filter(Boolean).join("\n");
    return [`Halo Pemerintah Desa ${villageName},`, meta, message.trim()].filter(Boolean).join("\n\n");
  }, [villageName, topic, page, name, message]);
  const valid = message.trim().length >= 10;

  const send = (via: "wa" | "mail") => {
    setTouched(true);
    if (!valid) return;
    if (via === "wa" && whatsapp) {
      window.open(`${whatsappHref(whatsapp)}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    } else if (email) {
      const subject = encodeURIComponent(`${topic} – Website Desa ${villageName}`);
      window.location.href = `mailto:${email}?subject=${subject}&body=${encodeURIComponent(text)}`;
    }
  };

  if (!whatsapp && !email) {
    return <p className="muted">Kanal resmi desa belum diumumkan. Mohon kembali beberapa saat lagi.</p>;
  }

  return (
    <form className="feedback-composer" onSubmit={(e) => e.preventDefault()} noValidate>
      <fieldset>
        <legend>Jenis masukan</legend>
        <div className="filter-chips">
          {TOPICS.map((t) => (
            <button type="button" key={t} aria-pressed={topic === t} className={topic === t ? "selected" : ""} onClick={() => setTopic(t)}>
              {t}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="feedback-row">
        <label>
          Nama (opsional)
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" placeholder="Nama Anda" />
        </label>
        <label>
          Halaman terkait
          <select value={page} onChange={(e) => setPage(e.target.value)}>
            {PAGES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Pesan
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, MAX))}
          onBlur={() => setTouched(true)}
          rows={5}
          placeholder={topic === "Koreksi informasi" ? "Tuliskan informasi yang kurang tepat dan koreksinya..." : "Tuliskan pesan Anda..."}
          aria-invalid={touched && !valid}
          aria-describedby="feedback-hint"
        />
      </label>
      <p id="feedback-hint" className={`feedback-hint ${touched && !valid ? "is-error" : ""}`}>
        {touched && !valid ? "Pesan minimal 10 karakter." : "Pesan akan dibuka di aplikasi pilihan Anda sebelum dikirim."}
        <span>
          {message.length}/{MAX}
        </span>
      </p>
      <details className="feedback-preview">
        <summary>Lihat pratinjau pesan</summary>
        <pre>{text}</pre>
      </details>
      <div className="evac-actions">
        {whatsapp && (
          <button type="button" className="button" onClick={() => send("wa")}>
            Kirim lewat WhatsApp
            <Icon name="send" size={17} />
          </button>
        )}
        {email && (
          <button type="button" className="button outline" onClick={() => send("mail")}>
            Kirim Email
            <Icon name="mail" size={17} />
          </button>
        )}
      </div>
    </form>
  );
}
