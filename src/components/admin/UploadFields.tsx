"use client";

import { useRef, useState } from "react";
import Icon from "@/components/Icon";

type UploadResponse = { id: string; url: string; fileName: string; mimeType: string; error?: string };

const MB = 1024 * 1024;
/** Batas foto yang boleh dipilih pengguna. Foto dikecilkan di browser sebelum dikirim. */
const MAX_PHOTO = 15 * MB;
/** Batas berkas yang dikirim ke server (batas Vercel ±4,5 MB), berlaku juga untuk PDF. */
const MAX_SEND = 4 * MB;
const MAX_SIDE = 2000;

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Mengecilkan foto di browser: sisi terpanjang maks. 2000 px, format WebP (atau JPEG/PNG bila browser
 * tidak mendukung). Foto 10–15 MB dari ponsel biasanya menjadi 200–600 KB tanpa terlihat berbeda.
 */
async function shrinkImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) {
    if (file.size <= MAX_SEND && ["image/jpeg", "image/png", "image/webp"].includes(file.type)) return file;
    throw new Error("Foto tidak bisa dibaca. Coba pilih foto lain berformat JPG atau PNG.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= 800 * 1024 && ["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    bitmap.close();
    return file; // sudah kecil, kirim apa adanya
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const transparent = file.type === "image/png" || file.type === "image/webp";
  let blob: Blob | null = null;
  for (const q of [0.85, 0.72, 0.6]) {
    blob = await canvasToBlob(canvas, "image/webp", q);
    if (!blob || blob.type !== "image/webp") blob = await canvasToBlob(canvas, transparent ? "image/png" : "image/jpeg", q);
    if (blob && blob.size <= MAX_SEND) break;
  }
  if (!blob || blob.size > MAX_SEND) throw new Error("Foto tidak bisa diperkecil. Coba pilih foto lain.");
  const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
  const base = file.name.replace(/\.[^.]+$/, "") || "foto";
  return new File([blob], `${base}.${ext}`, { type: blob.type });
}

const SAVE_REMINDER = "✓ Sudah terunggah. Tekan tombol Simpan di bagian bawah halaman agar tampil di website.";

/** Memberi tahu formulir bahwa ada perubahan (untuk pengingat "belum disimpan"). */
function notifyChange(el: HTMLElement | null) {
  el?.dispatchEvent(new Event("input", { bubbles: true }));
}

async function upload(original: File, accept: "image" | "doc"): Promise<UploadResponse> {
  const file = original.type === "application/pdf" ? original : await shrinkImage(original);
  const body = new FormData();
  body.append("file", file);
  body.append("accept", accept);
  const res = await fetch("/api/upload", { method: "POST", body });
  const json = (await res.json().catch(() => ({}))) as UploadResponse;
  if (!res.ok) throw new Error(json.error || "Unggah gagal.");
  return json;
}

function checkClient(file: File, accept: "image" | "doc"): string | null {
  const isPdf = file.type === "application/pdf";
  if (isPdf && accept === "doc") return file.size > MAX_SEND ? "Ukuran PDF maksimal 4 MB." : null;
  if (!file.type.startsWith("image/")) return accept === "doc" ? "Pilih berkas PDF atau foto." : "Pilih berkas foto (JPG, PNG, atau WebP).";
  if (file.size > MAX_PHOTO) return "Ukuran foto maksimal 15 MB.";
  return null;
}

/** Field gambar: cukup klik "Unggah foto" (disimpan di database website), atau tempel tautan HTTPS. Nilai disimpan sebagai URL. */
export function ImageField({
  name,
  defaultValue,
  label,
  help,
  error,
  fallbackUrl,
}: {
  name: string;
  defaultValue: string;
  label: string;
  help?: string;
  error?: string;
  /** Foto yang tampil di website bila isian ini kosong (hanya pratinjau, tidak ikut disimpan). */
  fallbackUrl?: string;
}) {
  const [url, setUrl] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(file?: File) {
    if (!file) return;
    const problem = checkClient(file, "image");
    if (problem) return setMessage(problem);
    setBusy(true);
    setMessage("");
    setNotice("");
    try {
      const result = await upload(file, "image");
      setUrl(result.url);
      setNotice(SAVE_REMINDER);
      notifyChange(fileRef.current);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Unggah gagal.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="field-block">
      <span className="field-label">{label}</span>
      <input type="hidden" name={name} value={url} />
      {!url && fallbackUrl && (
        <div className="image-preview image-preview-fallback">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fallbackUrl} alt="Foto yang dipakai saat ini" />
          <small>Saat ini memakai foto bawaan. Unggah foto untuk menggantinya.</small>
        </div>
      )}
      {url && (
        <div className="image-preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Pratinjau foto" />
          <button type="button" className="text-link" onClick={() => setUrl("")}>
            <Icon name="trash" size={15} /> Hapus foto
          </button>
        </div>
      )}
      <div className="image-actions">
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        <button type="button" className="button outline" disabled={busy} onClick={() => fileRef.current?.click()}>
          <Icon name="image" size={16} />
          {busy ? "Mengunggah… mohon tunggu" : url ? "Ganti foto" : "Unggah foto"}
        </button>
      </div>
      <small className="field-help">{help ? `${help} ` : ""}Pilih foto dari komputer atau HP (maksimal 15 MB). Foto otomatis diperkecil agar website tetap cepat.</small>
      <details className="image-link-option">
        <summary>Atau pakai tautan gambar dari internet</summary>
        <input
          type="text"
          inputMode="url"
          // Bukan type="url": alamat foto unggahan berbentuk /media/... yang ditolak validasi bawaan browser,
          // dan kolom ini sering tersembunyi sehingga formulir "diam" tanpa pesan. Validasi dilakukan di server.
          autoComplete="off"
          aria-label={`${label} (tautan HTTPS)`}
          placeholder="https://…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
      </details>
      {notice && <small className="field-success">{notice}</small>}
      {message && <small className="field-error">{message}</small>}
      {error && <small className="field-error">{error}</small>}
    </div>
  );
}

/** Field berkas yang disimpan sebagai ID Media (galeri dan lembar evakuasi). */
export function MediaField({
  name,
  defaultId,
  defaultUrl,
  defaultName,
  accept,
  label,
  help,
  error,
}: {
  name: string;
  defaultId: string;
  defaultUrl: string;
  defaultName: string;
  accept: "image" | "doc";
  label: string;
  help?: string;
  error?: string;
}) {
  const [id, setId] = useState(defaultId);
  const [url, setUrl] = useState(defaultUrl);
  const [fileName, setFileName] = useState(defaultName);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const isPdf = fileName.toLowerCase().endsWith(".pdf");

  async function onFile(file?: File) {
    if (!file) return;
    const problem = checkClient(file, accept);
    if (problem) return setMessage(problem);
    setBusy(true);
    setMessage("");
    setNotice("");
    try {
      const result = await upload(file, accept);
      setId(result.id);
      setUrl(result.url);
      setFileName(result.fileName);
      setNotice(SAVE_REMINDER);
      notifyChange(fileRef.current);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Unggah gagal.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="field-block">
      <span className="field-label">{label}</span>
      <input type="hidden" name={name} value={id} />
      {url && (
        <div className="image-preview">
          {isPdf ? (
            <a className="text-link" href={url} target="_blank" rel="noopener noreferrer">
              <Icon name="file" size={16} /> {fileName}
            </a>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="Pratinjau" />
          )}
          <button
            type="button"
            className="text-link"
            onClick={() => {
              setId("");
              setUrl("");
              setFileName("");
            }}
          >
            <Icon name="trash" size={15} /> Lepas berkas
          </button>
        </div>
      )}
      <div className="image-actions">
        <input
          ref={fileRef}
          type="file"
          accept={accept === "doc" ? "application/pdf,image/*" : "image/*"}
          hidden
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <button type="button" className="button outline" disabled={busy} onClick={() => fileRef.current?.click()}>
          <Icon name="download" size={16} />
          {busy ? "Mengunggah… mohon tunggu" : id ? "Ganti berkas" : "Unggah berkas"}
        </button>
      </div>
      <small className="field-help">
        {help ? `${help} ` : ""}
        {accept === "doc" ? "Foto maksimal 15 MB, PDF maksimal 4 MB." : "Foto maksimal 15 MB, otomatis diperkecil."}
      </small>
      {notice && <small className="field-success">{notice}</small>}
      {message && <small className="field-error">{message}</small>}
      {error && <small className="field-error">{error}</small>}
    </div>
  );
}
