// Daftar teks & foto tampilan website yang bisa diubah operator dari menu "Tampilan Website".
// Nilai bawaan (default) = teks asli desain. Isian yang dikosongkan kembali ke nilai bawaan.
// Aman diimpor dari komponen klien (tanpa akses database).
import type { FieldDef } from "@/lib/modules";

export type SettingField = FieldDef & {
  /** Nilai bawaan. Untuk foto, "" berarti memakai foto utama Profil Desa. */
  def: string;
  /** Isian berupa tautan tujuan tombol (diawali "/" atau https://). */
  link?: boolean;
  /** Foto yang memakai foto utama Profil Desa bila dikosongkan. */
  photo?: boolean;
};

export type SettingGroup = { key: string; title: string; desc: string; fields: SettingField[] };

const PHOTO_HELP = "Bila dikosongkan, memakai Foto latar utama beranda.";
const LINK_HELP = "Halaman tujuan, misalnya /wisata atau /kontak.";
const BREAK_HELP = "Tekan Enter untuk pindah baris.";

const t = (name: string, label: string, def: string, extra: Partial<SettingField> = {}): SettingField => ({
  name,
  label,
  type: "text",
  max: 200,
  def,
  ...extra,
});
const ta = (name: string, label: string, def: string, extra: Partial<SettingField> = {}): SettingField => ({
  name,
  label,
  type: "textarea",
  max: 600,
  rows: 2,
  def,
  ...extra,
});
const img = (name: string, label: string, help = PHOTO_HELP): SettingField => ({ name, label, type: "image", def: "", help, photo: help === PHOTO_HELP });
const link = (name: string, label: string, def: string): SettingField => ({ name, label, type: "text", max: 300, def, link: true, half: true, help: LINK_HELP });

/** Judul halaman (bagian hijau di atas setiap halaman). */
export const PAGE_KEYS: { key: string; label: string; eyebrow: string; title: string; desc: string }[] = [
  { key: "profil", label: "Profil Desa", eyebrow: "Tentang Desa Kita", title: "Mengenal Desa Setiawaras", desc: "Mengenal identitas, perjalanan, dan semangat kebersamaan yang menghidupkan desa." },
  { key: "sejarah", label: "Sejarah", eyebrow: "Sejarah Desa", title: "Setiap Desa Punya Awal Ceritanya", desc: "Perjalanan desa dari masa ke masa, disusun dari sumber yang dapat dipertanggungjawabkan." },
  { key: "struktur-pemerintahan", label: "Struktur Pemerintahan", eyebrow: "Pemerintah Desa", title: "Struktur Pemerintahan Desa", desc: "Susunan perangkat Pemerintah Desa Setiawaras, dari Kepala Desa hingga Kepala Dusun." },
  { key: "data-desa", label: "Data Desa", eyebrow: "Dashboard Data Desa", title: "Data Desa dalam Angka", desc: "Ringkasan kependudukan, kesehatan, sosial, dan kebencanaan dari laporan mingguan kepala dusun yang telah disetujui." },
  { key: "budaya", label: "Adat & Budaya", eyebrow: "Warisan & Kearifan Lokal", title: "Budaya yang Terus Hidup", desc: "Merawat cerita, menjaga tradisi, dan meneruskan nilai-nilai baik kepada generasi berikutnya." },
  { key: "umkm", label: "UMKM Desa", eyebrow: "UMKM Desa", title: "Karya Lokal, Cerita Besar", desc: "Temukan ragam karya dan cita rasa dari tangan-tangan terampil warga Setiawaras." },
  { key: "wisata", label: "Wisata Desa", eyebrow: "Jelajahi Wisata", title: "Ada Cerita di Setiap Sudutnya", desc: "Menghirup udara segar, menikmati bentang alam, dan menemukan makna perjalanan yang sederhana." },
  { key: "tanaman-obat", label: "Tanaman Obat", eyebrow: "Tanaman Obat", title: "Kebaikan dari Pekarangan", desc: "Ruang pengetahuan lokal untuk mengenal tanaman, dengan informasi yang bertanggung jawab." },
  { key: "evakuasi", label: "Evakuasi Bencana", eyebrow: "Informasi Evakuasi Bencana", title: "Desa Tangguh, Warga Siaga", desc: "Kenali risikonya, siapkan langkahnya. Keselamatan dimulai dari kesiapsiagaan bersama." },
  { key: "berita", label: "Berita & Pengumuman", eyebrow: "Berita & Pengumuman", title: "Kabar dari Desa Kita", desc: "Ikuti cerita, kegiatan, dan informasi terbaru dari Desa Setiawaras." },
  { key: "galeri", label: "Galeri", eyebrow: "Galeri Desa", title: "Sepotong Cerita Setiawaras", desc: "Bentang alam, kehidupan warga, dan momen kebersamaan dalam bingkai." },
  { key: "kontak", label: "Kontak", eyebrow: "Kontak Desa", title: "Mari Terhubung", desc: "Punya pertanyaan, ide, atau ingin mengenal desa lebih dekat? Kami senang mendengar dari Anda." },
];

export const SETTING_GROUPS: SettingGroup[] = [
  {
    key: "identitas",
    title: "Logo & Nama Website",
    desc: "Tampil di kiri atas setiap halaman, di footer, dan di tab browser. Nama dan slogan di samping logo diambil dari menu Profil Desa (Nama resmi desa & Tagline).",
    fields: [
      img("logoImage", "Logo desa (opsional)", "Bila dikosongkan, memakai ikon daun bawaan. Sebaiknya gambar persegi berlatar polos."),
      img("faviconImage", "Ikon kecil di tab browser / favicon (opsional)", "Bila dikosongkan, memakai ikon bawaan. Gunakan gambar persegi, misalnya 512×512 piksel."),
    ],
  },
  {
    key: "header",
    title: "Header (Bagian Atas)",
    desc: "Bar tipis paling atas dan tombol di kanan menu.",
    fields: [
      t("topbarText", "Teks sambutan di bar paling atas", "Selamat datang di ruang digital Desa Setiawaras", { max: 120 }),
      t("headerButtonText", "Tulisan tombol header", "Jelajahi Desa", { max: 30, half: true }),
      link("headerButtonLink", "Tujuan tombol header", "/wisata"),
    ],
  },
  {
    key: "hero",
    title: "Beranda: Foto Utama & Judul",
    desc: "Bagian besar pertama yang dilihat pengunjung di halaman Beranda.",
    fields: [
      { ...img("heroImage", "Foto latar utama beranda", "Foto ini juga dipakai untuk foto lain di halaman ini yang dikosongkan, dan sebagai gambar pratinjau saat tautan website dibagikan di WhatsApp."), photo: true },
      t("heroPill", "Label kecil di atas judul", "SELAMAT DATANG DI DESA SETIAWARAS", { max: 80 }),
      ta("heroTitle", "Judul besar", "Desa yang Asri.\nCerita yang", { help: BREAK_HELP, max: 120 }),
      t("heroHighlight", "Lanjutan judul (warna hijau muda)", "Menginspirasi.", { max: 60 }),
      ta("heroText", "Kalimat di bawah judul", "Jelajahi keindahan alam, hangatnya budaya, dan potensi lokal yang tumbuh bersama masyarakat Desa Setiawaras.", { rows: 3 }),
      t("heroButtonText", "Tulisan tombol utama", "Jelajahi Potensi Desa", { max: 40, half: true }),
      link("heroButtonLink", "Tujuan tombol utama", "/wisata"),
      t("heroSecondaryText", "Tulisan tombol kedua", "Kenali Desa Kami", { max: 40, half: true }),
      link("heroSecondaryLink", "Tujuan tombol kedua", "/profil"),
      t("heroCaption", "Keterangan kecil di bawah tombol", "Sebuah cerita dari tanah yang kita cintai", { max: 100 }),
      t("heroSideLabel", "Tulisan tegak di sisi kanan", "ALAM TERJAGA · BUDAYA BERDAYA", { max: 60 }),
      ta("quickTitle", "Judul menu cepat (di bawah foto utama)", "Lebih dekat\ndengan desa.", { help: "Baris kedua ditebalkan. " + BREAK_HELP, max: 80 }),
    ],
  },
  {
    key: "about",
    title: "Beranda: Sekilas Tentang Desa",
    desc: "Bagian dengan dua foto dan perkenalan singkat desa. Paragraf pertama diambil dari Deskripsi singkat di menu Profil Desa.",
    fields: [
      img("aboutImage", "Foto besar"),
      img("aboutSmallImage", "Foto kecil"),
      t("aboutEyebrow", "Label kecil", "SEKILAS TENTANG DESA", { max: 60 }),
      ta("aboutTitle", "Judul", "Tempat Alam dan\nKebersamaan Bertemu.", { help: BREAK_HELP, max: 120 }),
      ta("aboutText", "Paragraf kedua", "Melalui ruang digital ini, kami mengajak Anda mengenal lebih dekat cerita desa, mendukung karya warga, dan merasakan hangatnya kebersamaan.", { rows: 3 }),
      ta("aboutValues", "Poin-poin nilai desa (satu poin per baris)", "Alam yang lestari\nBudaya yang terjaga\nWarga yang berdaya\nDesa yang tangguh", { rows: 4, max: 400 }),
      ta("aboutBadge", "Tulisan pada kotak di atas foto", "Berakar pada tradisi,\ntumbuh dengan harmoni.", { help: "Baris kedua ditebalkan. " + BREAK_HELP, max: 120 }),
      t("aboutButton", "Tulisan tombol", "Lebih Dekat dengan Desa", { max: 40 }),
    ],
  },
  {
    key: "sections",
    title: "Beranda: Judul Bagian Wisata, UMKM, Berita & Galeri",
    desc: "Bagian ini hanya tampil bila sudah ada konten yang diterbitkan.",
    fields: [
      t("wisataEyebrow", "Wisata: label kecil", "TEMUKAN POTENSINYA", { max: 60 }),
      ta("wisataTitle", "Wisata: judul", "Hal Sederhana,\nPesona yang Luar Biasa.", { max: 120 }),
      t("wisataText", "Wisata: kalimat pendek", "Ada banyak cara untuk jatuh cinta pada Desa Setiawaras.", { max: 200 }),
      t("umkmEyebrow", "UMKM: label kecil", "DARI TANGAN WARGA", { max: 60 }),
      ta("umkmTitle", "UMKM: judul", "Lokal Karyanya, Istimewa Rasanya.", { max: 120 }),
      t("umkmText", "UMKM: kalimat pendek", "Kenali pelaku usaha dan dukung potensi ekonomi desa kita.", { max: 200 }),
      t("newsEyebrow", "Berita: label kecil", "CERITA TERBARU", { max: 60 }),
      ta("newsTitle", "Berita: judul", "Kabar dari Desa Kita.", { max: 120 }),
      t("newsText", "Berita: kalimat pendek", "Informasi, kegiatan, dan cerita baik dari Setiawaras.", { max: 200 }),
      t("galleryEyebrow", "Galeri: label kecil", "DALAM BINGKAI", { max: 60 }),
      ta("galleryTitle", "Galeri: judul", "Setiap Sudut Punya Cerita.", { max: 120 }),
    ],
  },
  {
    key: "culture",
    title: "Beranda: Spanduk Budaya",
    desc: "Spanduk lebar bergambar yang mengajak pengunjung ke halaman Adat & Budaya.",
    fields: [
      img("cultureImage", "Foto spanduk budaya"),
      t("cultureEyebrow", "Label kecil", "WARISAN YANG KITA JAGA", { max: 60 }),
      ta("cultureTitle", "Judul", "Budaya Bukan Sekadar Cerita.\nIa Hidup Bersama Kita.", { help: BREAK_HELP, max: 150 }),
      ta("cultureText", "Kalimat", "Kenali tradisi dan kearifan lokal yang menyatukan generasi, dari dahulu hingga hari ini.", { rows: 3 }),
      t("cultureButton", "Tulisan tombol", "Temukan Cerita Budaya", { max: 40 }),
    ],
  },
  {
    key: "care",
    title: "Beranda: Kartu Tanaman Obat & Evakuasi",
    desc: "Dua kartu berdampingan di beranda.",
    fields: [
      t("herbalTag", "Tanaman obat: label", "PENGETAHUAN LOKAL", { max: 40 }),
      ta("herbalTitle", "Tanaman obat: judul", "Kenali Tanaman,\nRawat Pengetahuan.", { help: BREAK_HELP, max: 120 }),
      ta("herbalText", "Tanaman obat: kalimat", "Jelajahi tanaman obat di sekitar kita beserta pengetahuan lokal dan informasi edukatifnya.", { rows: 3 }),
      t("herbalLink", "Tanaman obat: tulisan tautan", "Jelajahi tanaman obat", { max: 60 }),
      t("safetyTag", "Evakuasi: label", "BERSAMA LEBIH SIAGA", { max: 40 }),
      ta("safetyTitle", "Evakuasi: judul", "Kenali Risiko.\nSiapkan Langkah.", { help: BREAK_HELP, max: 120 }),
      ta("safetyText", "Evakuasi: kalimat", "Pelajari kesiapsiagaan bencana, alur informasi evakuasi, dan pentingnya titik kumpul yang aman.", { rows: 3 }),
      t("safetyLink", "Evakuasi: tulisan tautan", "Informasi evakuasi bencana", { max: 60 }),
    ],
  },
  {
    key: "cta",
    title: "Beranda: Ajakan di Bagian Bawah",
    desc: "Pita hijau sebelum footer.",
    fields: [
      t("ctaEyebrow", "Label kecil", "RUANG UNTUK TERHUBUNG", { max: 60 }),
      ta("ctaTitle", "Judul", "Cerita Desa Ini Lebih Indah Bersama Anda.", { max: 150 }),
      t("ctaText", "Kalimat", "Mari mengenal, mendukung, dan tumbuh bersama Desa Setiawaras.", { max: 200 }),
      t("ctaButton", "Tulisan tombol", "Hubungi Kami", { max: 40, half: true }),
      link("ctaLink", "Tujuan tombol", "/kontak"),
    ],
  },
  {
    key: "footer",
    title: "Footer (Bagian Paling Bawah)",
    desc: "Alamat, kontak, dan media sosial di footer diatur dari menu Profil Desa.",
    fields: [
      ta("footerText", "Kalimat di bawah logo", "Ruang digital untuk mengenal desa,\nmerawat cerita, dan mengangkat potensi\nyang tumbuh bersama warga.", { help: BREAK_HELP, rows: 3, max: 300 }),
      t("footerStatus", "Keterangan pengelola", "Dikelola Pemerintah Desa Setiawaras", { max: 100 }),
      t("footerCopyright", "Teks hak cipta (setelah © dan tahun)", "Desa Setiawaras. Dibuat dengan semangat kebersamaan.", { max: 150 }),
      t("footerCredit", "Teks tengah baris paling bawah", "Program KKN · Informasi dikelola pemerintah desa", { max: 150 }),
    ],
  },
  {
    key: "halaman",
    title: "Foto Halaman Profil & Judul Setiap Halaman",
    desc: "Judul dan kalimat di bagian hijau paling atas setiap halaman.",
    fields: [
      img("profileImage", "Foto di halaman Profil Desa"),
      ...PAGE_KEYS.flatMap((p) => [
        t(`page.${p.key}.eyebrow`, `${p.label}: label kecil`, p.eyebrow, { max: 60, half: true }),
        t(`page.${p.key}.title`, `${p.label}: judul`, p.title, { max: 100, half: true }),
        ta(`page.${p.key}.desc`, `${p.label}: kalimat`, p.desc, { max: 300 }),
      ]),
    ],
  },
];

export const SETTING_FIELDS: SettingField[] = SETTING_GROUPS.flatMap((g) => g.fields);

export type SiteSettings = Record<string, string>;

export const SETTING_DEFAULTS: SiteSettings = Object.fromEntries(SETTING_FIELDS.map((f) => [f.name, f.def]));

/** Tautan tombol yang diizinkan: halaman di website ini atau tautan HTTPS. */
export function isAllowedLink(v: string): boolean {
  return (/^\/(?!\/)[^\s\\]*$/.test(v)) || /^https:\/\/[^\s]+$/.test(v);
}

export type PageText = { eyebrow: string; title: string; desc: string };

export function pageText(s: SiteSettings, key: string): PageText {
  return {
    eyebrow: s[`page.${key}.eyebrow`] ?? "",
    title: s[`page.${key}.title`] ?? "",
    desc: s[`page.${key}.desc`] ?? "",
  };
}
