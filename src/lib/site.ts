// Navigasi dan teks judul halaman (dari mockup yang disetujui).
import { PAGE_KEYS } from "@/lib/site-settings";

export const menuItems = [
  { name: "Profil Desa", path: "profil", icon: "home", desc: "Kenali desa lebih dekat" },
  { name: "Adat & Budaya", path: "budaya", icon: "culture", desc: "Cerita dan warisan kita" },
  { name: "UMKM Desa", path: "umkm", icon: "shop", desc: "Dukung karya warga" },
  { name: "Wisata Desa", path: "wisata", icon: "mountain", desc: "Temukan pesona alam" },
  { name: "Tanaman Obat", path: "tanaman-obat", icon: "leaf", desc: "Kenali kekayaan hayati" },
  { name: "Evakuasi Bencana", path: "evakuasi", icon: "shield", desc: "Kenali, siapkan, lindungi" },
];
/** Teks bawaan judul halaman (satu sumber: PAGE_KEYS). Teks yang tampil bisa diubah di menu Tampilan Website. */
export const pageInfo: Record<string, { title: string; eyebrow: string; desc: string }> = Object.fromEntries(
  PAGE_KEYS.map((p) => [p.key, { title: p.title, eyebrow: p.eyebrow, desc: p.desc }]),
);

/** Submenu "Profil Desa" di navigasi utama. */
export const profileMenu = [
  { name: "Tentang Desa", path: "profil", icon: "home", desc: "Identitas dan profil desa" },
  { name: "Sejarah", path: "sejarah", icon: "culture", desc: "Perjalanan desa dari masa ke masa" },
  { name: "Struktur Pemerintahan", path: "struktur-pemerintahan", icon: "tree", desc: "Perangkat pemerintah desa" },
  { name: "Data Desa", path: "data-desa", icon: "chart", desc: "Penduduk, stunting, bantuan sosial, dan lainnya" },
];

export type EntryType = "wisata" | "umkm" | "budaya" | "tanaman-obat" | "berita";

export const ENTRY_TYPES: EntryType[] = ["budaya", "umkm", "wisata", "tanaman-obat", "berita"];

export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (configured) return configured;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
