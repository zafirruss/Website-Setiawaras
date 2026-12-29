/**
 * Konten unggulan (Wisata & UMKM) yang disimpan di kode agar selalu tampil lengkap, termasuk saat
 * database kosong. Foto sampul dari admin dengan slug yang sama otomatis menggantikan ilustrasi.
 */
// Etalase unggulan dikosongkan atas permintaan desa (29 Des 2026): Wisata & UMKM diisi sendiri lewat admin.
// Isi lama tetap tersimpan di src/lib/wisata-unggulan.ts dan src/lib/umkm-unggulan.ts bila ingin ditampilkan lagi:
// cukup ganti `items: []` di bawah menjadi FEATURED_TOURISM / FEATURED_UMKM.

export type Source = { label: string; url: string };
export type ArtKind = "cave" | "waterfall" | "durian" | "cattle" | "homestay" | "bricks";

export type FeaturedItem = {
  slug: string;
  name: string;
  kind: string;
  tagline: string;
  badge: string;
  summary: string;
  art: ArtKind;
  stats: { value: string; label: string }[];
  info: { icon: string; label: string; value: string; note?: string }[];
  story: string[];
  highlights: { icon: string; title: string; text: string }[];
  rules: { title: string; items: string[] };
  facilities?: string[];
  audience?: string[];
  timeline: { when: string; text: string }[];
  contacts: { kind: "instagram" | "phone" | "mail"; label: string; value: string; href: string }[];
  mapsQuery?: string;
  sidebarNote?: string;
  sources: Source[];
};

export type FeaturedSection = "wisata" | "umkm";

export const FEATURED: Record<
  FeaturedSection,
  { eyebrow: string; title: string; intro: string; label: string; moreEyebrow: string; moreTitle: string; items: FeaturedItem[] }
> = {
  wisata: {
    eyebrow: "DESTINASI UNGGULAN",
    title: "Dua Pesona Alam Setiawaras.",
    intro: "Goa bersejarah dan air terjun bertingkat yang menjadi andalan Desa Wisata Setiawaras. Pilih destinasi untuk melihat informasinya.",
    label: "Wisata Desa",
    moreEyebrow: "JELAJAHI LEBIH JAUH",
    moreTitle: "Wisata Lainnya di Setiawaras.",
    items: [],
  },
  umkm: {
    eyebrow: "USAHA & POTENSI EKONOMI",
    title: "Karya dan Usaha Warga Setiawaras.",
    intro: "Dari kebun durian, ternak BUMDes, penginapan desa wisata, hingga olahan limbah tambang. Pilih usaha untuk melihat informasinya.",
    label: "UMKM Desa",
    moreEyebrow: "DUKUNG USAHA WARGA",
    moreTitle: "UMKM Lainnya di Setiawaras.",
    items: [],
  },
};

export const isFeaturedSection = (s: string): s is FeaturedSection => s === "wisata" || s === "umkm";
export const featuredSlugs = (s: FeaturedSection) => FEATURED[s].items.map((t) => t.slug);
export const getFeatured = (s: string, slug: string): FeaturedItem | null =>
  isFeaturedSection(s) ? (FEATURED[s].items.find((t) => t.slug === slug) ?? null) : null;
export const mapsLink = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

type AdminRow = {
  status: string;
  name: string;
  coverImage: string | null;
  address: string | null;
  shortDescription?: string | null;
  operatingHours?: string | null;
  ticketInfo?: string | null;
};

/** Entri yang diarsipkan/draf di admin tidak ditampilkan ke publik. Tanpa baris admin: tetap tampil. */
export const isHiddenByAdmin = (row?: AdminRow | null) => Boolean(row && row.status !== "PUBLISHED");

/**
 * Gabungkan perubahan dari admin ke konten unggulan: nama, ringkasan, jam buka, tiket, dan alamat.
 * Kolom admin yang kosong tidak menimpa konten bawaan.
 */
export function withAdmin(t: FeaturedItem, row?: AdminRow | null): FeaturedItem & { cover?: string } {
  if (!row) return t;
  const set = (labels: string[], value?: string | null) => (i: FeaturedItem["info"][number]) =>
    labels.includes(i.label) && value?.trim() && value.trim() !== i.value ? { ...i, value: value.trim(), note: undefined } : i;
  let info = t.info;
  for (const [labels, value] of [
    [["Jam buka", "Jam kunjung"], row.operatingHours],
    [["Tiket masuk", "Paket wisata"], row.ticketInfo],
    [["Lokasi"], row.address],
  ] as const) {
    info = info.map(set([...labels], value));
  }
  return {
    ...t,
    name: row.name?.trim() || t.name,
    summary: row.shortDescription?.trim() || t.summary,
    info,
    cover: row.coverImage || undefined,
  };
}
