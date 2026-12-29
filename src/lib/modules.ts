// Konfigurasi modul pengelolaan konten (dashboard admin).
// Satu definisi dipakai untuk: form, validasi server, daftar, dan aturan penerbitan.
import type { CategoryType } from "@prisma/client";

export type FieldType =
  | "text"
  | "textarea"
  | "tel"
  | "url"
  | "maps"
  | "image"
  | "media"
  | "date"
  | "number"
  | "checkbox"
  | "select"
  | "multiselect"
  | "lines"
  | "repeater";

export type FieldOption = { value: string; label: string };

export type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  placeholder?: string;
  max?: number;
  min?: number;
  rows?: number;
  half?: boolean; // tampil berdampingan dengan field half berikutnya
  options?: FieldOption[];
  optionsKey?: "categories" | "healthIssues" | "dusuns";
  emptyLabel?: string; // teks pilihan kosong pada select
  accept?: "image" | "doc"; // untuk tipe media
  noFuture?: boolean; // tanggal tidak boleh di masa depan
  int?: boolean; // angka harus bilangan bulat
  fields?: FieldDef[]; // untuk repeater
  maxItems?: number;
  itemLabel?: string;
  suggestions?: string[]; // datalist untuk teks
  virtual?: boolean; // bukan kolom langsung di tabel
};

export type ModelName =
  | "cultureArticle"
  | "umkm"
  | "tourismPlace"
  | "newsArticle"
  | "medicinalPlant"
  | "healthIssue"
  | "disasterGuide"
  | "galleryItem";

export type ModuleConfig = {
  key: string; // segmen URL: /admin/<key>
  model: ModelName;
  label: string; // menu
  singular: string;
  addLabel: string;
  icon: string;
  titleField: string;
  subtitleField?: string;
  slugSource?: string;
  hasSlug: boolean;
  hasPublishedAt?: boolean;
  hasCreator?: boolean;
  categoryType?: CategoryType;
  requiresVerification?: boolean;
  publicPath?: string;
  intro?: string;
  safety?: string;
  priority: "P0" | "P1";
  sortField: string;
  sortDir: "asc" | "desc";
  fields: FieldDef[];
};

const coords: FieldDef[] = [
  { name: "latitude", label: "Latitude (opsional)", type: "number", min: -90, max: 90, half: true, placeholder: "-7.123456", help: "Rentang -90 sampai 90. Untuk pengembangan peta interaktif." },
  { name: "longitude", label: "Longitude (opsional)", type: "number", min: -180, max: 180, half: true, placeholder: "108.123456", help: "Rentang -180 sampai 180." },
];

const GALLERY_CATEGORIES = ["Alam & Wisata", "Budaya", "UMKM", "Kegiatan", "Lingkungan"];

export const HAZARD_SUGGESTIONS = ["Gempa Bumi", "Banjir", "Tanah Longsor", "Tsunami", "Angin Kencang", "Kebakaran"];

export const MODULES: ModuleConfig[] = [
  {
    key: "budaya",
    model: "cultureArticle",
    label: "Sejarah & Budaya",
    singular: "entri budaya",
    addLabel: "Tambah Entri Budaya",
    icon: "culture",
    titleField: "title",
    subtitleField: "categoryName",
    slugSource: "title",
    hasSlug: true,
    hasPublishedAt: true,
    hasCreator: true,
    categoryType: "BUDAYA",
    requiresVerification: true,
    publicPath: "/budaya",
    intro: "Narasi sejarah dan budaya wajib memiliki sumber/narasumber dan ditinjau tokoh masyarakat sebelum diterbitkan.",
    priority: "P0",
    sortField: "updatedAt",
    sortDir: "desc",
    fields: [
      { name: "title", label: "Judul", type: "text", required: true, max: 150 },
      { name: "slug", label: "Slug URL", type: "text", max: 80, half: true, help: "Dikosongkan = dibuat otomatis dari judul." },
      { name: "categoryId", label: "Kategori", type: "select", optionsKey: "categories", half: true },
      { name: "excerpt", label: "Ringkasan", type: "textarea", required: true, max: 300, rows: 3 },
      { name: "body", label: "Isi / narasi", type: "textarea", required: true, max: 20000, rows: 10, help: "Pisahkan paragraf dengan satu baris kosong. Teks polos (tanpa HTML)." },
      { name: "eventTime", label: "Waktu pelaksanaan (jika relevan)", type: "text", max: 120, half: true },
      { name: "preservationNote", label: "Catatan pelestarian", type: "text", max: 300, half: true },
      { name: "coverImage", label: "Foto utama", type: "image", help: "Pastikan izin publikasi foto sudah diperoleh." },
      { name: "coverAlt", label: "Teks alternatif foto", type: "text", max: 200, help: "Deskripsi singkat foto untuk pembaca layar." },
      { name: "sourceNote", label: "Sumber / narasumber", type: "textarea", max: 1000, rows: 3, help: "Wajib diisi sebelum diterbitkan." },
      { name: "verifiedBy", label: "Diverifikasi oleh", type: "text", max: 120, half: true, placeholder: "Nama tokoh/perangkat desa" },
      { name: "verifiedAt", label: "Tanggal verifikasi", type: "date", noFuture: true, half: true },
    ],
  },
  {
    key: "umkm",
    model: "umkm",
    label: "Data UMKM",
    singular: "UMKM",
    addLabel: "Tambah UMKM",
    icon: "shop",
    titleField: "name",
    subtitleField: "categoryName",
    slugSource: "name",
    hasSlug: true,
    hasPublishedAt: true,
    categoryType: "UMKM",
    publicPath: "/umkm",
    intro: "Nomor telepon, WhatsApp, dan nama pemilik hanya tampil di website jika pemilik menyetujuinya (centang persetujuan).",
    priority: "P0",
    sortField: "updatedAt",
    sortDir: "desc",
    fields: [
      { name: "name", label: "Nama usaha", type: "text", required: true, max: 150 },
      { name: "slug", label: "Slug URL", type: "text", max: 80, half: true, help: "Dikosongkan = dibuat otomatis." },
      { name: "categoryId", label: "Kategori", type: "select", optionsKey: "categories", half: true },
      { name: "description", label: "Deskripsi usaha", type: "textarea", required: true, max: 5000, rows: 5 },
      { name: "products", label: "Produk / layanan", type: "textarea", max: 1500, rows: 3 },
      { name: "contactConsent", label: "Pemilik menyetujui nama pemilik, telepon, dan WhatsApp ditampilkan di website", type: "checkbox" },
      { name: "ownerName", label: "Nama pemilik (opsional)", type: "text", max: 120, half: true },
      { name: "phone", label: "Telepon", type: "tel", half: true },
      { name: "whatsapp", label: "WhatsApp", type: "tel", half: true },
      { name: "instagramUrl", label: "Tautan Instagram (opsional)", type: "url", half: true },
      { name: "address", label: "Alamat usaha", type: "text", max: 300, help: "Jangan menampilkan alamat rumah tanpa persetujuan pemilik." },
      { name: "mapsUrl", label: "Tautan Google Maps", type: "maps", help: "Hanya tautan HTTPS dari Google Maps (mis. maps.app.goo.gl atau google.com/maps)." },
      { name: "mapsChecked", label: "Saya sudah menguji tautan Maps dan lokasinya benar", type: "checkbox" },
      ...coords,
      { name: "coverImage", label: "Foto utama", type: "image" },
      { name: "coverAlt", label: "Teks alternatif foto", type: "text", max: 200 },
    ],
  },
  {
    key: "wisata",
    model: "tourismPlace",
    label: "Data Wisata",
    singular: "destinasi wisata",
    addLabel: "Tambah Destinasi",
    icon: "mountain",
    titleField: "name",
    subtitleField: "categoryName",
    slugSource: "name",
    hasSlug: true,
    hasPublishedAt: true,
    categoryType: "WISATA",
    publicPath: "/wisata",
    intro: "Jangan mengarang jam buka, tarif, atau fasilitas. Isi hanya yang sudah dikonfirmasi pengelola; yang kosong akan tampil sebagai \"belum tersedia\".",
    priority: "P0",
    sortField: "updatedAt",
    sortDir: "desc",
    fields: [
      { name: "name", label: "Nama destinasi", type: "text", required: true, max: 150 },
      { name: "slug", label: "Slug URL", type: "text", max: 80, half: true, help: "Dikosongkan = dibuat otomatis." },
      { name: "categoryId", label: "Kategori", type: "select", optionsKey: "categories", half: true },
      { name: "shortDescription", label: "Ringkasan singkat", type: "textarea", required: true, max: 300, rows: 3 },
      { name: "description", label: "Deskripsi lengkap", type: "textarea", required: true, max: 10000, rows: 7 },
      { name: "attraction", label: "Daya tarik", type: "textarea", max: 1500, rows: 3 },
      { name: "facilities", label: "Fasilitas (satu per baris tidak wajib)", type: "textarea", max: 1500, rows: 3 },
      { name: "operatingHours", label: "Jam operasional (jika terverifikasi)", type: "text", max: 200, half: true },
      { name: "ticketInfo", label: "Harga / tiket (jika resmi)", type: "text", max: 200, half: true },
      { name: "contact", label: "Kontak pengelola", type: "text", max: 200 },
      { name: "address", label: "Alamat", type: "text", max: 300 },
      { name: "mapsUrl", label: "Tautan Google Maps", type: "maps", help: "Hanya tautan HTTPS dari Google Maps." },
      { name: "mapsChecked", label: "Saya sudah menguji tautan Maps dan lokasinya benar", type: "checkbox" },
      ...coords,
      { name: "coverImage", label: "Foto utama", type: "image" },
      { name: "coverAlt", label: "Teks alternatif foto", type: "text", max: 200 },
    ],
  },
  {
    key: "tanaman-obat",
    model: "medicinalPlant",
    label: "Tanaman Obat",
    singular: "tanaman obat",
    addLabel: "Tambah Tanaman Obat",
    icon: "leaf",
    titleField: "localName",
    subtitleField: "latinName",
    slugSource: "localName",
    hasSlug: true,
    hasCreator: true,
    requiresVerification: true,
    publicPath: "/tanaman-obat",
    intro: "Informasi bersifat edukatif. Jangan menulis klaim kesembuhan, dosis pasti, atau janji khasiat tanpa sumber jelas — kosongkan bagian yang belum terverifikasi.",
    safety: "Konten wajib ditinjau tenaga kesehatan atau pihak berwenang. Penerbitan ditolak sebelum nama peninjau dan tanggal verifikasi terisi.",
    priority: "P0",
    sortField: "updatedAt",
    sortDir: "desc",
    fields: [
      { name: "localName", label: "Nama lokal", type: "text", required: true, max: 120 },
      { name: "slug", label: "Slug URL", type: "text", max: 80, half: true, help: "Dikosongkan = dibuat otomatis." },
      { name: "commonName", label: "Nama umum", type: "text", max: 120, half: true },
      { name: "latinName", label: "Nama Latin (jika terverifikasi)", type: "text", max: 150 },
      { name: "healthIssueIds", label: "Keluhan / penyakit umum terkait (hasil survei desa)", type: "multiselect", optionsKey: "healthIssues", virtual: true, help: "Pilih minimal satu keluhan agar tanaman muncul pada filter. Kelola daftar keluhan di menu Keluhan Umum." },
      { name: "shortDescription", label: "Ringkasan", type: "textarea", required: true, max: 400, rows: 3 },
      { name: "partsUsed", label: "Bagian tanaman yang dipakai", type: "text", max: 200 },
      { name: "preparation", label: "Cara pengolahan", type: "textarea", max: 3000, rows: 4, help: "Kosongkan bila belum ada rujukan terverifikasi." },
      { name: "usageNotes", label: "Catatan penggunaan", type: "textarea", max: 3000, rows: 3 },
      { name: "warnings", label: "Peringatan / kontraindikasi", type: "textarea", max: 3000, rows: 3, help: "Wajib diisi sebelum diterbitkan." },
      { name: "sourceNote", label: "Sumber informasi / narasumber", type: "textarea", max: 1000, rows: 3, help: "Wajib diisi sebelum diterbitkan." },
      { name: "verifiedBy", label: "Ditinjau oleh (tenaga kesehatan / pihak berwenang)", type: "text", max: 150, half: true },
      { name: "verifiedAt", label: "Tanggal peninjauan", type: "date", noFuture: true, half: true },
      { name: "coverImage", label: "Foto tanaman", type: "image" },
      { name: "coverAlt", label: "Teks alternatif foto", type: "text", max: 200 },
    ],
  },
  {
    key: "keluhan",
    model: "healthIssue",
    label: "Keluhan Umum",
    singular: "keluhan umum",
    addLabel: "Tambah Keluhan Umum",
    icon: "info",
    titleField: "name",
    subtitleField: "surveyYear",
    slugSource: "name",
    hasSlug: true,
    priority: "P0",
    sortField: "name",
    sortDir: "asc",
    intro: "Isi dengan kategori agregat dari hasil survei (mis. dari bidan desa/Puskesmas).",
    safety: "Jangan menyimpan atau menampilkan nama, alamat, maupun kondisi kesehatan individu warga.",
    fields: [
      { name: "name", label: "Nama keluhan / penyakit umum", type: "text", required: true, max: 100 },
      { name: "slug", label: "Slug URL", type: "text", max: 80, half: true, help: "Dikosongkan = dibuat otomatis." },
      { name: "surveyYear", label: "Tahun survei (opsional)", type: "number", int: true, min: 1990, max: 2100, half: true },
      { name: "description", label: "Deskripsi singkat (umum, bukan data individu)", type: "textarea", max: 500, rows: 3 },
    ],
  },
  {
    key: "evakuasi",
    model: "disasterGuide",
    label: "Evakuasi Bencana",
    singular: "panduan evakuasi",
    addLabel: "Tambah Panduan Evakuasi",
    icon: "shield",
    titleField: "title",
    subtitleField: "hazardType",
    slugSource: "hazardType",
    hasSlug: true,
    hasCreator: true,
    requiresVerification: true,
    publicPath: "/evakuasi",
    intro: "Jenis bencana ditentukan bersama perangkat desa dan BPBD/pihak kebencanaan setempat. Tulis langkah dengan kalimat pendek, satu langkah per baris.",
    safety: "Panduan baru boleh diterbitkan bila langkah sebelum/saat/sesudah, titik kumpul, kontak darurat resmi, serta nama dan tanggal verifikasi sudah lengkap.",
    priority: "P0",
    sortField: "displayOrder",
    sortDir: "asc",
    fields: [
      { name: "hazardType", label: "Jenis bencana", type: "text", required: true, max: 80, half: true, suggestions: HAZARD_SUGGESTIONS, placeholder: "mis. Gempa Bumi" },
      { name: "displayOrder", label: "Urutan tampil", type: "number", int: true, min: 0, max: 999, half: true },
      { name: "title", label: "Judul panduan", type: "text", required: true, max: 150 },
      { name: "slug", label: "Slug URL", type: "text", max: 80, help: "Dikosongkan = dibuat otomatis dari jenis bencana." },
      { name: "summary", label: "Ringkasan", type: "textarea", required: true, max: 500, rows: 3 },
      { name: "beforeSteps", label: "Langkah SEBELUM bencana (satu per baris)", type: "lines", rows: 5 },
      { name: "duringSteps", label: "Langkah SAAT bencana (satu per baris)", type: "lines", rows: 5 },
      { name: "afterSteps", label: "Langkah SESUDAH bencana (satu per baris)", type: "lines", rows: 5 },
      { name: "routeDescription", label: "Deskripsi jalur evakuasi", type: "textarea", max: 3000, rows: 4, help: "Gunakan nama tempat yang dikenal warga." },
      { name: "routeImage", label: "Gambar / peta jalur evakuasi", type: "image" },
      { name: "routeImageAlt", label: "Teks alternatif gambar jalur", type: "text", max: 300, help: "Jelaskan isi peta dengan kata-kata untuk pembaca layar." },
      {
        name: "assemblyPoints",
        label: "Titik kumpul",
        type: "repeater",
        virtual: true,
        itemLabel: "Titik kumpul",
        maxItems: 15,
        fields: [
          { name: "name", label: "Nama titik kumpul", type: "text", required: true, max: 150 },
          { name: "description", label: "Keterangan", type: "text", max: 300 },
          { name: "address", label: "Alamat / patokan", type: "text", max: 300 },
          { name: "mapsUrl", label: "Tautan Google Maps (sudah diuji di lapangan)", type: "maps" },
          { name: "latitude", label: "Latitude", type: "number", min: -90, max: 90 },
          { name: "longitude", label: "Longitude", type: "number", min: -180, max: 180 },
          { name: "capacityNote", label: "Catatan kapasitas", type: "text", max: 200 },
          { name: "verifiedAt", label: "Terakhir diverifikasi", type: "date", noFuture: true },
        ],
      },
      {
        name: "emergencyContacts",
        label: "Kontak darurat resmi",
        type: "repeater",
        itemLabel: "Kontak",
        maxItems: 12,
        fields: [
          { name: "name", label: "Nama instansi / pejabat", type: "text", required: true, max: 150 },
          { name: "phone", label: "Nomor telepon", type: "tel", required: true },
          { name: "note", label: "Keterangan", type: "text", max: 200 },
        ],
      },
      { name: "downloadMediaId", label: "Lembar evakuasi untuk diunduh (PDF / gambar, opsional)", type: "media", accept: "doc", help: "Halaman cetak otomatis tetap tersedia tanpa berkas ini." },
      { name: "verifiedBy", label: "Diverifikasi oleh (perangkat desa / BPBD)", type: "text", max: 150, half: true },
      { name: "verifiedAt", label: "Tanggal verifikasi", type: "date", noFuture: true, half: true },
    ],
  },
  {
    key: "galeri",
    model: "galleryItem",
    label: "Galeri",
    singular: "foto galeri",
    addLabel: "Tambah Foto",
    icon: "image",
    titleField: "title",
    subtitleField: "category",
    hasSlug: false,
    publicPath: "/galeri",
    intro: "Hanya unggah foto yang sudah mendapat izin publikasi. Untuk foto anak-anak, kegiatan adat, atau lokasi sensitif, minta izin wali/perangkat desa.",
    priority: "P0",
    sortField: "displayOrder",
    sortDir: "asc",
    fields: [
      { name: "title", label: "Judul foto", type: "text", required: true, max: 120 },
      { name: "category", label: "Kategori", type: "select", required: true, half: true, options: GALLERY_CATEGORIES.map((c) => ({ value: c, label: c })) },
      { name: "displayOrder", label: "Urutan tampil", type: "number", int: true, min: 0, max: 9999, half: true },
      { name: "mediaId", label: "Foto", type: "media", required: true, accept: "image", help: "JPG, PNG, atau WebP." },
      { name: "altText", label: "Teks alternatif", type: "text", required: true, max: 200, virtual: true, help: "Jelaskan isi foto untuk pembaca layar." },
      { name: "description", label: "Keterangan (tanggal/lokasi bila diketahui)", type: "textarea", max: 500, rows: 3 },
      { name: "featured", label: "Jadikan foto unggulan (tampil di beranda)", type: "checkbox" },
      { name: "consentConfirmed", label: "Izin publikasi foto sudah dikonfirmasi", type: "checkbox", help: "Wajib dicentang sebelum diterbitkan." },
    ],
  },
  {
    key: "berita",
    model: "newsArticle",
    label: "Berita",
    singular: "berita",
    addLabel: "Tambah Berita",
    icon: "file",
    titleField: "title",
    subtitleField: "dusunName",
    slugSource: "title",
    hasSlug: true,
    hasPublishedAt: true,
    hasCreator: true,
    publicPath: "/berita",
    intro: "Pilih dusun asal berita agar pengunjung bisa menyaring berita per dusun. Kosongkan pilihan dusun untuk berita tingkat desa.",
    priority: "P1",
    sortField: "updatedAt",
    sortDir: "desc",
    fields: [
      { name: "title", label: "Judul", type: "text", required: true, max: 150 },
      {
        name: "dusunId",
        label: "Berita dari dusun",
        type: "select",
        optionsKey: "dusuns",
        emptyLabel: "— Tingkat desa / umum —",
        half: true,
        help: "Pilih dusun tempat kejadian/kegiatan. Pengunjung dapat menyaring berita per dusun.",
      },
      { name: "author", label: "Penulis / penerbit", type: "text", max: 120, half: true },
      { name: "slug", label: "Slug URL", type: "text", max: 80, help: "Dikosongkan = dibuat otomatis." },
      { name: "excerpt", label: "Ringkasan", type: "textarea", required: true, max: 300, rows: 3 },
      { name: "body", label: "Isi berita", type: "textarea", required: true, max: 20000, rows: 10, help: "Pisahkan paragraf dengan satu baris kosong." },
      { name: "publishedAt", label: "Tanggal publikasi", type: "date", help: "Kosong = tanggal saat diterbitkan." },
      { name: "coverImage", label: "Foto utama (thumbnail)", type: "image" },
      { name: "coverAlt", label: "Teks alternatif foto", type: "text", max: 200 },
    ],
  },
];

export function getModule(key: string): ModuleConfig | undefined {
  return MODULES.find((m) => m.key === key);
}

export const PROFILE_FIELDS: FieldDef[] = [
  { name: "villageName", label: "Nama resmi desa", type: "text", required: true, max: 100, half: true },
  { name: "tagline", label: "Tagline", type: "text", max: 150, half: true },
  { name: "subdistrict", label: "Kecamatan", type: "text", max: 100, half: true },
  { name: "regency", label: "Kabupaten / kota", type: "text", max: 100, half: true },
  { name: "province", label: "Provinsi", type: "text", max: 100, half: true },
  { name: "postalCode", label: "Kode pos (jika disetujui)", type: "text", max: 10, half: true },
  { name: "shortDescription", label: "Deskripsi singkat (beranda)", type: "textarea", max: 600, rows: 3 },
  { name: "fullDescription", label: "Deskripsi lengkap / tentang desa", type: "textarea", max: 10000, rows: 7 },
  { name: "history", label: "Sejarah desa", type: "textarea", max: 20000, rows: 8, help: "Pisahkan paragraf dengan satu baris kosong." },
  { name: "historySource", label: "Sumber / narasumber sejarah", type: "textarea", max: 1000, rows: 3 },
  { name: "historyVerifiedBy", label: "Sejarah diverifikasi oleh", type: "text", max: 150, half: true },
  { name: "historyVerifiedAt", label: "Tanggal verifikasi sejarah", type: "date", noFuture: true, half: true },
  { name: "vision", label: "Visi", type: "textarea", max: 1000, rows: 3 },
  { name: "mission", label: "Misi (satu poin per baris)", type: "textarea", max: 3000, rows: 5 },
  { name: "address", label: "Alamat kantor desa", type: "text", max: 300 },
  { name: "officialContact", label: "Telepon resmi", type: "tel", half: true },
  { name: "officialWhatsapp", label: "WhatsApp resmi", type: "tel", half: true },
  { name: "officialEmail", label: "Email resmi", type: "text", max: 150, half: true },
  { name: "officeHours", label: "Jam pelayanan", type: "text", max: 200, half: true },
  { name: "mapsUrl", label: "Tautan Google Maps kantor desa", type: "maps" },
  ...coords,
  { name: "instagramUrl", label: "Instagram", type: "url", half: true },
  { name: "facebookUrl", label: "Facebook", type: "url", half: true },
  { name: "youtubeUrl", label: "YouTube", type: "url", half: true },
  {
    name: "tiktokAccount",
    label: "Akun TikTok",
    type: "text",
    max: 100,
    half: true,
    placeholder: "@desasetiawaras",
    help: "Tulis nama akunnya saja (mis. @desasetiawaras) atau tempel tautan profil TikTok. Tampil di halaman Profil, Kontak, dan bagian bawah website.",
  },
];
