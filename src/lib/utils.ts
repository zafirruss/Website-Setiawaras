export const FALLBACK_IMAGE = "/images/setiawaras-landscape.webp";
export const FALLBACK_IMAGE_SMALL = "/images/setiawaras-landscape-800.webp";

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " dan ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function toDateInput(value: Date | null | undefined): string {
  return value ? value.toISOString().slice(0, 10) : "";
}

/** Memecah teks polos menjadi paragraf. Teks selalu dirender sebagai teks (bukan HTML) sehingga aman dari XSS. */
export function paragraphs(text: string | null | undefined): string[] {
  return (text ?? "")
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : clean.slice(0, max - 1).trimEnd() + "…";
}

/** Menambahkan transformasi f_auto,q_auto,w_N untuk gambar Cloudinary agar ringan di ponsel. */
export function optimizeImage(url: string, width = 900): string {
  // Gambar bawaan punya versi kecil (800px, ±60 KB) untuk kartu, thumbnail, dan layar HP.
  if (url === FALLBACK_IMAGE && width <= 900) return FALLBACK_IMAGE_SMALL;
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  if (/\/upload\/[^/]*(f_auto|w_\d+)/.test(url)) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`);
}

/** Gambar milik website sendiri: berkas bawaan (/images/...) atau hasil unggahan (/media/<id>.<ext>). */
export function isLocalImage(value: string): boolean {
  return /^\/images\/[\w.-]+$/.test(value) || /^\/media\/[a-z0-9]+\.(jpg|png|webp|pdf)$/i.test(value);
}

export function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname);
  } catch {
    return false;
  }
}

const GOOGLE_HOSTS = new Set([
  "google.com",
  "www.google.com",
  "maps.google.com",
  "google.co.id",
  "www.google.co.id",
]);

/** Allowlist domain peta (PRD 6.3 dan 13.1): HTTPS + domain Google Maps saja. */
export function isAllowedMapsUrl(value: string): boolean {
  if (!isHttpsUrl(value)) return false;
  const url = new URL(value);
  const host = url.hostname.toLowerCase();
  if (host === "maps.app.goo.gl") return true;
  if (host === "goo.gl") return url.pathname.startsWith("/maps");
  if (host === "g.co") return url.pathname.startsWith("/kgs");
  if (GOOGLE_HOSTS.has(host)) return host === "maps.google.com" || url.pathname.startsWith("/maps");
  return false;
}

export function whatsappHref(number: string): string {
  let digits = number.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  return `https://wa.me/${digits}`;
}

export function telHref(number: string): string {
  return "tel:" + number.replace(/[^\d+]/g, "");
}

/** Pola nama akun TikTok: huruf, angka, titik, garis bawah (2–24 karakter). */
export const TIKTOK_HANDLE = /^[A-Za-z0-9._]{2,24}$/;

/**
 * Menormalkan isian akun TikTok: "@desa", "desa", atau tautan "https://www.tiktok.com/@desa"
 * menjadi { handle: "@desa", url: "https://www.tiktok.com/@desa" }. Null bila tidak valid/kosong.
 */
export function tiktokAccount(value: string | null | undefined): { handle: string; url: string } | null {
  let v = (value ?? "").trim();
  if (!v) return null;
  const fromUrl = v.match(/^(?:https?:\/\/)?(?:www\.|m\.)?tiktok\.com\/@([^/?#]+)/i);
  if (fromUrl) v = fromUrl[1];
  v = v.replace(/^@/, "");
  if (!TIKTOK_HANDLE.test(v)) return null;
  return { handle: `@${v}`, url: `https://www.tiktok.com/@${v}` };
}

/** "Sambawa" → "Dusun Sambawa"; nama yang sudah diawali "Dusun" dibiarkan. */
export function dusunLabel(name: string): string {
  return /^dusun\s/i.test(name.trim()) ? name.trim() : `Dusun ${name.trim()}`;
}
