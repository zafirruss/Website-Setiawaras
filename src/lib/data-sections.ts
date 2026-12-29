// Bagian bawaan menu "Isi Data Desa". Bagian tambahan buatan desa disimpan di tabel DataSection.
import type { GroupKey } from "./indicators";

export type BuiltInSection = { slug: string; title: string; desc: string; icon: string; group?: GroupKey };

export const BUILT_IN_SECTIONS: BuiltInSection[] = [
  { slug: "penduduk", title: "Jumlah Penduduk", desc: "Laki-laki, perempuan, dan KK per dusun", icon: "users" },
  { slug: "bantuan", title: "Bantuan Sosial & UMKM", desc: "PKH, BPNT, BLT, UMKM", icon: "shop", group: "SOSIAL_EKONOMI" },
  { slug: "kesehatan", title: "Kesehatan", desc: "Balita, stunting, ibu hamil, penyakit", icon: "heart", group: "KESEHATAN" },
  { slug: "pendidikan", title: "Pendidikan", desc: "Anak usia sekolah", icon: "file", group: "PENDIDIKAN" },
  { slug: "lingkungan", title: "Lingkungan & Jalan", desc: "Jalan, lampu, air bersih, sampah", icon: "leaf", group: "LINGKUNGAN_INFRASTRUKTUR" },
  { slug: "bencana", title: "Bencana & Keamanan", desc: "Bencana dan gangguan keamanan", icon: "shield", group: "KEBENCANAAN_KEAMANAN" },
  // Data "Lainnya" tanpa bagian (mis. bagiannya terhapus). Hanya tampil bila ada isinya.
  { slug: "lainnya", title: "Lainnya", desc: "Data tambahan lain", icon: "list", group: "LAINNYA" },
];

/** Slug yang tidak boleh dipakai bagian buatan desa. */
export const RESERVED_SECTION_SLUGS = new Set(BUILT_IN_SECTIONS.map((s) => s.slug));

/** Saran satuan untuk data baru. */
export const UNIT_SUGGESTIONS = ["orang", "jiwa", "KK", "anak", "rumah", "unit", "titik", "kegiatan", "usaha", "kelompok", "hektare", "ekor", "ton"];
