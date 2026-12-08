// Navigasi dan teks judul halaman (dari mockup yang disetujui).
export const menuItems = [
  { name: "Profil Desa", path: "profil", icon: "home", desc: "Kenali desa lebih dekat" },
  { name: "Adat & Budaya", path: "budaya", icon: "culture", desc: "Cerita dan warisan kita" },
  { name: "UMKM Desa", path: "umkm", icon: "shop", desc: "Dukung karya warga" },
  { name: "Wisata Desa", path: "wisata", icon: "mountain", desc: "Temukan pesona alam" },
  { name: "Tanaman Obat", path: "tanaman-obat", icon: "leaf", desc: "Kenali kekayaan hayati" },
  { name: "Evakuasi Bencana", path: "evakuasi", icon: "shield", desc: "Kenali, siapkan, lindungi" },
];
export const pageInfo: Record<string, { title: string; eyebrow: string; desc: string }> = {
  profil: {
    title: "Mengenal Desa Setiawaras",
    eyebrow: "Tentang Desa Kita",
    desc: "Mengenal identitas, perjalanan, dan semangat kebersamaan yang menghidupkan desa.",
  },
  budaya: {
    title: "Budaya yang Terus Hidup",
    eyebrow: "Warisan & Kearifan Lokal",
    desc: "Merawat cerita, menjaga tradisi, dan meneruskan nilai-nilai baik kepada generasi berikutnya.",
  },
  umkm: {
    title: "Karya Lokal, Cerita Besar",
    eyebrow: "UMKM Desa",
    desc: "Temukan ragam karya dan cita rasa dari tangan-tangan terampil warga Setiawaras.",
  },
  wisata: {
    title: "Ada Cerita di Setiap Sudutnya",
    eyebrow: "Jelajahi Wisata",
    desc: "Menghirup udara segar, menikmati bentang alam, dan menemukan makna perjalanan yang sederhana.",
  },
  "tanaman-obat": {
    title: "Kebaikan dari Pekarangan",
    eyebrow: "Tanaman Obat",
    desc: "Ruang pengetahuan lokal untuk mengenal tanaman, dengan informasi yang bertanggung jawab.",
  },
  evakuasi: {
    title: "Desa Tangguh, Warga Siaga",
    eyebrow: "Informasi Evakuasi Bencana",
    desc: "Kenali risikonya, siapkan langkahnya. Keselamatan dimulai dari kesiapsiagaan bersama.",
  },
  galeri: {
    title: "Sepotong Cerita Setiawaras",
    eyebrow: "Galeri Desa",
    desc: "Bentang alam, kehidupan warga, dan momen kebersamaan dalam bingkai.",
  },
  berita: {
    title: "Kabar dari Desa Kita",
    eyebrow: "Berita & Pengumuman",
    desc: "Ikuti cerita, kegiatan, dan informasi terbaru dari Desa Setiawaras.",
  },
  kontak: {
    title: "Mari Terhubung",
    eyebrow: "Kontak Desa",
    desc: "Punya pertanyaan, ide, atau ingin mengenal desa lebih dekat? Kami senang mendengar dari Anda.",
  },
};

export type EntryType = "wisata" | "umkm" | "budaya" | "tanaman-obat" | "berita";

export const ENTRY_TYPES: EntryType[] = ["budaya", "umkm", "wisata", "tanaman-obat", "berita"];

export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (configured) return configured;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
