"use client";

import { useRef, useState } from "react";
import Icon from "@/components/Icon";

type UploadResponse = { id: string; url: string; fileName: string; mimeType: string; error?: string };

async function upload(file: File, accept: "image" | "doc"): Promise<UploadResponse> {
  const body = new FormData();
  body.append("file", file);
  body.append("accept", accept);
  const res = await fetch("/api/upload", { method: "POST", body });
  const json = (await res.json().catch(() => ({}))) as UploadResponse;
  if (!res.ok) throw new Error(json.error || "Unggah gagal.");
  return json;
}

function checkClient(file: File, accept: "image" | "doc"): string | null {
  const okTypes = accept === "doc" ? ["image/jpeg", "image/png", "image/webp", "application/pdf"] : ["image/jpeg", "image/png", "image/webp"];
  if (!okTypes.includes(file.type)) return accept === "doc" ? "Gunakan PDF, JPG, PNG, atau WebP." : "Gunakan JPG, PNG, atau WebP.";
  const limit = 4;
  if (file.size > limit * 1024 * 1024) return `Ukuran maksimal ${limit} MB.`;
  return null;
}

/** Field gambar: unggah ke Cloudinary atau tempel tautan HTTPS. Nilai disimpan sebagai URL. */
export function ImageField({ name, defaultValue, label, help, error }: { name: string; defaultValue: string; label: string; help?: string; error?: string }) {
  const [url, setUrl] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(file?: File) {
    if (!file) return;
    const problem = checkClient(file, "image");
    if (problem) return setMessage(problem);
    setBusy(true);
    setMessage("");
    try {
      const result = await upload(file, "image");
      setUrl(result.url);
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
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        <button type="button" className="button outline" disabled={busy} onClick={() => fileRef.current?.click()}>
          <Icon name="image" size={16} />
          {busy ? "Mengunggah…" : url ? "Ganti foto" : "Unggah foto"}
        </button>
        <input
          type="url"
          inputMode="url"
          aria-label={`${label} (tautan HTTPS)`}
          placeholder="atau tempel tautan gambar https://…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
      </div>
      <small className="field-help">{help ? `${help} ` : ""}JPG, PNG, WebP · maksimal 4 MB.</small>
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
  const fileRef = useRef<HTMLInputElement>(null);
  const isPdf = fileName.toLowerCase().endsWith(".pdf");

  async function onFile(file?: File) {
    if (!file) return;
    const problem = checkClient(file, accept);
    if (problem) return setMessage(problem);
    setBusy(true);
    setMessage("");
    try {
      const result = await upload(file, accept);
      setId(result.id);
      setUrl(result.url);
      setFileName(result.fileName);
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
          accept={accept === "doc" ? "application/pdf,image/jpeg,image/png,image/webp" : "image/jpeg,image/png,image/webp"}
          hidden
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <button type="button" className="button outline" disabled={busy} onClick={() => fileRef.current?.click()}>
          <Icon name="download" size={16} />
          {busy ? "Mengunggah…" : id ? "Ganti berkas" : "Unggah berkas"}
        </button>
      </div>
      <small className="field-help">{help ?? ""}</small>
      {message && <small className="field-error">{message}</small>}
      {error && <small className="field-error">{error}</small>}
    </div>
  );
}
