// Definisi indikator laporan mingguan bawaan. Dipakai oleh seed (prisma/seed.ts) dan oleh perhitungan statistik.
// JANGAN memakai alias "@/..." di berkas ini karena juga diimpor oleh skrip seed (tsx).

export type GroupKey =
  | "KEPENDUDUKAN"
  | "KESEHATAN"
  | "SOSIAL_EKONOMI"
  | "LINGKUNGAN_INFRASTRUKTUR"
  | "KEBENCANAAN_KEAMANAN"
  | "PENDIDIKAN"
  | "LAINNYA";
export type KindKey = "FLOW" | "STOCK";

export const GROUP_LABEL: Record<GroupKey, string> = {
  KEPENDUDUKAN: "Kependudukan",
  KESEHATAN: "Kesehatan",
  SOSIAL_EKONOMI: "Sosial Ekonomi",
  PENDIDIKAN: "Pendidikan",
  LINGKUNGAN_INFRASTRUKTUR: "Lingkungan & Infrastruktur",
  KEBENCANAAN_KEAMANAN: "Kebencanaan & Keamanan",
  LAINNYA: "Lainnya",
};

export const GROUP_ORDER: GroupKey[] = [
  "KEPENDUDUKAN",
  "KESEHATAN",
  "SOSIAL_EKONOMI",
  "PENDIDIKAN",
  "LINGKUNGAN_INFRASTRUKTUR",
  "KEBENCANAAN_KEAMANAN",
  "LAINNYA",
];

export const KIND_LABEL: Record<KindKey, string> = {
  FLOW: "Kejadian minggu ini",
  STOCK: "Kondisi akhir minggu",
};

export type IndicatorSeed = {
  key: string;
  label: string;
  description?: string;
  group: GroupKey;
  kind: KindKey;
  unit: string;
  publicVisible: boolean;
  sensitive: boolean;
  maxValue: number;
};

const k = (
  key: string,
  label: string,
  group: GroupKey,
  kind: KindKey,
  unit: string,
  opts: { pub?: boolean; sensitive?: boolean; max?: number; desc?: string } = {},
): IndicatorSeed => ({
  key,
  label,
  group,
  kind,
  unit,
  description: opts.desc,
  publicVisible: opts.pub ?? false,
  sensitive: opts.sensitive ?? false,
  maxValue: opts.max ?? 500,
});

export const DEFAULT_INDICATORS: IndicatorSeed[] = [
  // KEPENDUDUKAN (FLOW): jumlah penduduk DIHITUNG dari mutasi ini, tidak diketik ulang.
  k("lahir_laki", "Kelahiran laki-laki", "KEPENDUDUKAN", "FLOW", "jiwa", { pub: true, max: 50 }),
  k("lahir_perempuan", "Kelahiran perempuan", "KEPENDUDUKAN", "FLOW", "jiwa", { pub: true, max: 50 }),
  k("meninggal_laki", "Kematian laki-laki", "KEPENDUDUKAN", "FLOW", "jiwa", { pub: true, max: 50 }),
  k("meninggal_perempuan", "Kematian perempuan", "KEPENDUDUKAN", "FLOW", "jiwa", { pub: true, max: 50 }),
  k("pindah_masuk_laki", "Pindah masuk laki-laki", "KEPENDUDUKAN", "FLOW", "jiwa", { pub: true, max: 200 }),
  k("pindah_masuk_perempuan", "Pindah masuk perempuan", "KEPENDUDUKAN", "FLOW", "jiwa", { pub: true, max: 200 }),
  k("pindah_keluar_laki", "Pindah keluar laki-laki", "KEPENDUDUKAN", "FLOW", "jiwa", { pub: true, max: 200 }),
  k("pindah_keluar_perempuan", "Pindah keluar perempuan", "KEPENDUDUKAN", "FLOW", "jiwa", { pub: true, max: 200 }),
  k("kk_bertambah", "Kartu Keluarga bertambah", "KEPENDUDUKAN", "FLOW", "KK", { pub: true, max: 100 }),
  k("kk_berkurang", "Kartu Keluarga berkurang", "KEPENDUDUKAN", "FLOW", "KK", { pub: true, max: 100 }),

  // KESEHATAN
  k("balita_terdata", "Balita terdata (ditimbang/diukur)", "KESEHATAN", "STOCK", "anak", { pub: true, max: 2000 }),
  k("balita_stunting", "Balita stunting", "KESEHATAN", "STOCK", "anak", { pub: true, sensitive: true, max: 1000, desc: "Tidak boleh melebihi jumlah balita terdata." }),
  k("balita_gizi_kurang", "Balita gizi kurang", "KESEHATAN", "STOCK", "anak", { sensitive: true, max: 1000 }),
  k("balita_gizi_buruk", "Balita gizi buruk", "KESEHATAN", "STOCK", "anak", { sensitive: true, max: 1000 }),
  k("ibu_hamil", "Ibu hamil", "KESEHATAN", "STOCK", "orang", { pub: true, max: 500 }),
  k("ibu_hamil_risiko_tinggi", "Ibu hamil risiko tinggi (KEK/anemia/risti)", "KESEHATAN", "STOCK", "orang", { sensitive: true, max: 500, desc: "Tidak boleh melebihi jumlah ibu hamil." }),
  k("kasus_baru_ispa", "Kasus baru ISPA", "KESEHATAN", "FLOW", "kasus", { pub: true, max: 500 }),
  k("kasus_baru_diare", "Kasus baru diare", "KESEHATAN", "FLOW", "kasus", { pub: true, max: 500 }),
  k("kasus_baru_dbd", "Kasus baru DBD", "KESEHATAN", "FLOW", "kasus", { pub: true, max: 200 }),
  k("kasus_baru_lainnya", "Kasus baru penyakit lainnya", "KESEHATAN", "FLOW", "kasus", { pub: true, max: 500 }),
  k("kegiatan_posyandu", "Kegiatan posyandu", "KESEHATAN", "FLOW", "kegiatan", { pub: true, max: 20 }),

  // SOSIAL EKONOMI
  k("kk_penerima_pkh", "KK penerima PKH", "SOSIAL_EKONOMI", "STOCK", "KK", { pub: true, max: 3000 }),
  k("kk_penerima_bpnt", "KK penerima BPNT", "SOSIAL_EKONOMI", "STOCK", "KK", { pub: true, max: 3000 }),
  k("kk_penerima_blt", "KK penerima BLT", "SOSIAL_EKONOMI", "STOCK", "KK", { pub: true, max: 3000 }),
  k("umkm_aktif", "UMKM aktif", "SOSIAL_EKONOMI", "STOCK", "usaha", { pub: true, max: 2000 }),
  k("umkm_baru", "UMKM baru", "SOSIAL_EKONOMI", "FLOW", "usaha", { pub: true, max: 100 }),

  // PENDIDIKAN
  k("anak_tidak_bersekolah", "Anak usia sekolah tidak bersekolah", "PENDIDIKAN", "STOCK", "anak", { sensitive: true, max: 1000 }),

  // LINGKUNGAN & INFRASTRUKTUR
  k("jalan_rusak_titik", "Titik jalan rusak", "LINGKUNGAN_INFRASTRUKTUR", "STOCK", "titik", { pub: true, max: 200 }),
  k("lampu_jalan_mati", "Lampu jalan mati", "LINGKUNGAN_INFRASTRUKTUR", "STOCK", "unit", { pub: true, max: 500 }),
  k("air_bersih_bermasalah_titik", "Titik air bersih bermasalah", "LINGKUNGAN_INFRASTRUKTUR", "STOCK", "titik", { pub: true, max: 200 }),
  k("sampah_liar_titik", "Titik sampah liar", "LINGKUNGAN_INFRASTRUKTUR", "STOCK", "titik", { pub: true, max: 200 }),
  k("kegiatan_gotong_royong", "Kegiatan gotong royong", "LINGKUNGAN_INFRASTRUKTUR", "FLOW", "kegiatan", { pub: true, max: 30 }),

  // KEBENCANAAN & KEAMANAN
  k("kejadian_bencana", "Kejadian bencana", "KEBENCANAAN_KEAMANAN", "FLOW", "kejadian", { pub: true, max: 50 }),
  k("warga_terdampak_bencana", "Warga terdampak bencana", "KEBENCANAAN_KEAMANAN", "FLOW", "jiwa", { pub: true, max: 5000 }),
  k("kejadian_keamanan", "Kejadian gangguan keamanan", "KEBENCANAAN_KEAMANAN", "FLOW", "kejadian", { max: 50 }),
];

/** Batas silang: nilai indikator kiri tidak boleh melebihi nilai indikator kanan. */
export const CROSS_LIMITS: { key: string; max: string }[] = [
  { key: "balita_stunting", max: "balita_terdata" },
  { key: "balita_gizi_kurang", max: "balita_terdata" },
  { key: "balita_gizi_buruk", max: "balita_terdata" },
  { key: "ibu_hamil_risiko_tinggi", max: "ibu_hamil" },
];

/** Kunci indikator yang dipakai rumus statistik (tidak boleh diubah jenis/kuncinya). */
export const POPULATION_KEYS = {
  bornMale: "lahir_laki",
  bornFemale: "lahir_perempuan",
  diedMale: "meninggal_laki",
  diedFemale: "meninggal_perempuan",
  inMale: "pindah_masuk_laki",
  inFemale: "pindah_masuk_perempuan",
  outMale: "pindah_keluar_laki",
  outFemale: "pindah_keluar_perempuan",
  kkUp: "kk_bertambah",
  kkDown: "kk_berkurang",
} as const;

export const DISEASE_KEYS = ["kasus_baru_ispa", "kasus_baru_diare", "kasus_baru_dbd", "kasus_baru_lainnya"];
export const AID_KEYS = ["kk_penerima_pkh", "kk_penerima_bpnt", "kk_penerima_blt"];
