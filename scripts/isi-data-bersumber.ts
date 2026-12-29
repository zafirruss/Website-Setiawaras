/**
 * Mengisi website dengan data Desa Setiawaras yang BERSUMBER (BPS/Disdukcapil, Kemendagri, Kemenpar/Jadesta,
 * Bawaslu, dan pemberitaan media yang mengutip pemerintah desa). Setiap isian mencantumkan sumbernya.
 *
 *   npx tsx scripts/isi-data-bersumber.ts            → isi kolom yang masih kosong + terbitkan konten bersumber
 *   npx tsx scripts/isi-data-bersumber.ts --timpa    → juga menimpa kolom profil yang sudah terisi
 *   npx tsx scripts/isi-data-bersumber.ts --arsipkan-contoh
 *        → sekaligus mengarsipkan (bukan menghapus) konten CONTOH/DEMO yang tidak bersumber
 *          (wisata, UMKM, budaya, berita dari prisma/demo-data.ts). Bisa diterbitkan ulang dari admin.
 *
 * Prinsip: tidak ada angka atau nama yang dikarang. Yang belum ada sumber resminya (visi-misi, nomor kantor,
 * nama perangkat selain Kepala Desa, nama 13 dusun, jumlah penduduk per dusun) SENGAJA dibiarkan kosong
 * agar diisi pemerintah desa lewat dashboard admin.
 *
 * Aman dijalankan ulang (upsert berdasarkan slug).
 *
 * PERHATIAN (29 Des 2026): atas permintaan desa, data Wisata & UMKM sengaja DIKOSONGKAN agar diisi sendiri lewat admin.
 * Menjalankan skrip ini akan MEMBUAT ULANG 2 wisata dan 4 UMKM. Cadangan data yang dihapus: backups/wisata-umkm-2026-12-29.json
 */
import { PrismaClient, type CategoryType } from "@prisma/client";
import { entries as demoEntries } from "../prisma/demo-data";
import { FEATURED_UMKM } from "../src/lib/umkm-unggulan";
import { FEATURED_TOURISM } from "../src/lib/wisata-unggulan";

/** Nilai ringkas yang sama dengan halaman unggulan, agar admin dan halaman publik selaras. */
function fromFeatured(slug: string) {
  const f = [...FEATURED_TOURISM, ...FEATURED_UMKM].find((x) => x.slug === slug);
  if (!f) return {};
  const pick = (...labels: string[]) => f.info.find((i) => labels.includes(i.label))?.value;
  return {
    name: f.name,
    shortDescription: f.summary,
    operatingHours: pick("Jam buka", "Jam kunjung") ?? null,
    ticketInfo: pick("Tiket masuk", "Paket wisata") ?? null,
    address: pick("Lokasi") ?? null,
  };
}

const prisma = new PrismaClient();
const TIMPA = process.argv.includes("--timpa");
const ARSIPKAN = process.argv.includes("--arsipkan-contoh");

/* ───────────── Daftar sumber ───────────── */
const SRC = {
  wiki: "Wikipedia: Setiawaras, Cibalong, Tasikmalaya (kode wilayah mengacu Kepmendagri 050-145/2022) — https://id.wikipedia.org/wiki/Setiawaras,_Cibalong,_Tasikmalaya",
  disduk:
    "Disdukcapil Kab. Tasikmalaya, Data Agregat Kependudukan Semester I 2025 (SIAK per Juni 2025), Tabel 2.1 & 2.16 — https://disduk.tasikmalayakab.go.id",
  jadesta: "Jadesta Kemenpar, Desa Wisata Setiawaras (#114357) — https://jadesta.kemenpar.go.id/desa/setiawaras_1",
  times:
    "TIMES Indonesia, 18 Desember 2021: “Gua Ranggawulung dan Curug Nini, Jadi Fokus Wisata Alam Desa Setiawaras Tasikmalaya” — https://tasikmalaya.times.co.id/news/wisata/d6ezf4ejqf/gua-ranggawulung-dan-curug-nini-jadi-fokus-wisata-alam-desa-setiawaras-tasikmalaya",
  ruber:
    "ruber.id, Desember 2023: “Goa Ranggawulung Tasikmalaya, Tempat Meditasi yang Memiliki Banyak Sejarah” — https://ruber.id/goa-ranggawulung-tasikmalaya-tempat-meditasi-yang-memiliki-banyak-sejarah/",
  gema: "gemapriangan.com, 18 Juni 2025: “Pemdes Setiawaras Lanjutkan Pembangunan Gedung Serbaguna dan Pengadaan Ternak BUMDes” — https://gemapriangan.com/pemdes-setiawaras-lanjutkan-pembangunan-gedung-serbaguna-dan-pengadaan-ternak-bumdes/",
  bawaslu:
    "Bawaslu Kab. Tasikmalaya, 30 Juli 2026: “Bawaslu Kabupaten Tasikmalaya Awasi Pencocokan dan Penelitian Terbatas PDPB di Desa Setiawaras” — https://tasikmalayakab.bawaslu.go.id/berita/bawaslu-kabupaten-tasikmalaya-awasi-pencocokan-dan-penelitian-terbatas-pdpb-di-desa",
  durian:
    "Pangandaran News, 22 September 2026: “Musim Durian Datang, Rezeki Bagi Warga Kampung Batu Lawang Cibalong” — https://www.pangandarannews.com/2026/09/musim-durian-datang-rezeki-bagi-warga.html",
  umtas:
    "Jurnal Abdimas UMTAS: “Peningkatan Nilai Tambah Tailing Tambang Mangan Menjadi Bata Cetak Tanpa Pembakaran pada UMK Tambang di Desa Setiawaras” — https://journal.umtas.ac.id/index.php/ABDIMAS/article/view/393",
  profilWisata:
    "Profil Desa Wisata Desa Setiawaras – Curug Nini (dokumen profil desa wisata, dipublikasikan di SlideShare) — https://www.slideshare.net/slideshow/profil-desa-wisata-desa-setiawaras_curug-nini/274311702",
};
const sumber = (...keys: (keyof typeof SRC)[]) => "Sumber:\n" + keys.map((k) => `• ${SRC[k]}`).join("\n");

/* ───────────── Profil desa ───────────── */
const PROFILE = {
  subdistrict: "Cibalong",
  regency: "Kabupaten Tasikmalaya",
  province: "Jawa Barat",
  postalCode: "46185",
  latitude: -7.5808,
  longitude: 108.1906,
  address: "Desa Setiawaras, Kecamatan Cibalong, Kabupaten Tasikmalaya, Jawa Barat 46185",
  shortDescription:
    "Desa di Kecamatan Cibalong, Kabupaten Tasikmalaya, seluas 18,29 km² dengan 13 dusun. Tercatat sebagai Desa Wisata (Rintisan) dengan Goa Ranggawulung dan Curug Nini sebagai tujuan wisata alam andalan.",
  fullDescription: [
    "Setiawaras adalah salah satu dari enam desa di Kecamatan Cibalong, Kabupaten Tasikmalaya, Provinsi Jawa Barat, bersama Desa Cibalong, Cisempur, Eureunpalay, Parung, dan Singajaya. Kode wilayah Kemendagri desa ini 32.06.06.2002 dengan kode pos 46185.",
    "Luas wilayah Desa Setiawaras tercatat 18,29 km². Menurut pemerintah desa, wilayahnya terbagi ke dalam 13 dusun dengan karakter dan sejarah yang berbeda-beda. Menurut dokumen profil desa wisata, desa ini berbatasan dengan Desa Parung di utara, Desa Cisempur di timur, Desa Cintawangi (Kecamatan Karangnunggal) di selatan, dan Desa Eureunpalay di barat.",
    "Setiawaras terdaftar di Jaringan Desa Wisata (Jadesta) Kementerian Pariwisata sebagai Desa Wisata kategori Rintisan dengan status terverifikasi, dikelola bersama Kelompok Sadar Wisata (Pokdarwis) Setiawaras. Dua tujuan wisata alam andalannya adalah Goa Ranggawulung, yang diresmikan Bupati Tasikmalaya Ade Sugianto pada 2022, dan Curug Nini, air terjun setinggi sekitar 40 meter. Jalan menuju Curug Nini melintasi kebun kakao dan peternakan warga.",
    "Pemerintah desa juga membangun Gedung Serbaguna Desa dan, melalui program ketahanan pangan Dana Desa 2025, menyalurkan Rp262 juta kepada BUMDes untuk usaha ternak sapi.",
    "Untuk gambaran kependudukan: data agregat Disdukcapil Kabupaten Tasikmalaya per Juni 2025 mencatat Kecamatan Cibalong berpenduduk 35.236 jiwa (17.843 laki-laki dan 17.393 perempuan) dalam 13.835 keluarga. Dokumen tersebut belum merinci angka per desa, sehingga jumlah penduduk Setiawaras di halaman Data Desa mengikuti laporan resmi dari setiap dusun.",
    sumber("wiki", "times", "jadesta", "ruber", "gema", "disduk", "profilWisata"),
  ].join("\n\n"),
  history: [
    "Menurut dokumen profil desa wisata yang disusun desa, Setiawaras telah berdiri sejak sekitar tahun 1900. Desa ini terbagi ke dalam 13 dusun yang masing-masing memiliki karakter dan sejarah sendiri.",
    "Salah satu situs yang lekat dengan cerita masyarakat adalah Goa Ranggawulung di Dusun Sambawa. Goa ini dikenal sebagai tempat ziarah dan meditasi, dan tingkat atasnya dikenal sebagai “Goa Wayang” karena bentuknya menyerupai tokoh wayang. Pada 2022 goa ini diresmikan sebagai objek wisata oleh Bupati Tasikmalaya.",
    "Narasi asal-usul nama desa dan riwayat para kepala desa sedang dihimpun dari tokoh masyarakat dan arsip pemerintah desa.",
  ].join("\n\n"),
  historySource:
    "Profil Desa Wisata Desa Setiawaras; TIMES Indonesia (18 Des 2021); ruber.id (Des 2023). Belum diverifikasi tokoh masyarakat.",
};

/* ───────────── Wisata ───────────── */
const TOURISM = [
  {
    slug: "goa-ranggawulung",
    name: "Goa Ranggawulung",
    category: "Wisata Alam",
    shortDescription:
      "Goa alam dua tingkat di Dusun Sambawa dengan stalaktit menyerupai tokoh wayang, dikenal sebagai tempat ziarah dan meditasi. Diresmikan sebagai objek wisata pada 2022.",
    description: [
      "Goa Ranggawulung berada di Dusun Sambawa, Desa Setiawaras (pemberitaan ruber.id menyebutnya Kampung Samawa, Dusun Nagaracina), sekitar 124 meter dari jalan desa dan kurang lebih 1,5 km dari Jalan Karangnunggal. Goa ini diresmikan sebagai objek wisata oleh Bupati Tasikmalaya Ade Sugianto pada 2022.",
      "Pengembangannya dibiayai Dana Desa. Pada 2021 pemerintah desa mengalokasikan Rp100 juta untuk penataan goa, dan kegiatan usahanya diserahkan kepada BUMDes yang bekerja sama dengan kelompok wisata setempat.",
      "Pengunjungnya beragam: peziarah (ramai menjelang Mulud dan Ramadan), pelaku meditasi, pelajar, hingga peneliti. Pemerintah desa menjaga goa dengan ketat karena goa ini merupakan hasil karya alam, bukan buatan manusia.",
      sumber("ruber", "times", "profilWisata"),
    ].join("\n\n"),
    attraction: [
      "Goa memiliki dua tingkat. Tingkat atas, yang disebut “Goa Wayang”, seluas sekitar 75 m² dan dipenuhi stalaktit yang bentuknya menyerupai tokoh wayang. Tingkat bawah seluas sekitar 210 m² berupa aliran air.",
      "Aturan berkunjung: dilarang berkata kasar, dilarang menyentuh stalaktit tanpa izin, dan dilarang merokok di dalam goa.",
    ].join("\n\n"),
    facilities: "Fasilitas Desa Wisata Setiawaras yang tercatat di Jadesta: area parkir, kamar mandi umum, dan musala.",
    operatingHours: "Setiap hari, 07.00–16.00 WIB (menurut ruber.id, Desember 2023)",
    ticketInfo: "Sekitar Rp5.000 per orang (menurut ruber.id, Desember 2023)",
    contact: "Instagram @wisata_goaranggawulung · Pokdarwis Setiawaras 0822-1886-0283",
    address: "Dusun Sambawa, Desa Setiawaras, Kec. Cibalong, Kab. Tasikmalaya",
  },
  {
    slug: "curug-nini",
    name: "Curug Nini",
    category: "Wisata Alam",
    shortDescription:
      "Air terjun setinggi sekitar 40 meter dengan undakan tiga tingkat yang unik, dikelilingi sawah tepi sungai. Jalan menujunya melewati kebun kakao dan peternakan warga.",
    description: [
      "Curug Nini adalah air terjun setinggi sekitar 40 meter yang menjadi salah satu fokus pengembangan wisata alam Desa Setiawaras. Ciri khasnya adalah undakan (undak-undak) tiga tingkat yang tidak biasa. Di sekitar sungainya terhampar sawah seluas kurang lebih 5 hektare.",
      "Perjalanan menuju curug melintasi kebun kakao dan peternakan warga. Pemerintah desa berencana memadukan wisata alam dengan wisata edukasi dan menyiapkan paket wisata.",
      "Sungai yang mengalirkan Curug Nini panjangnya tidak lebih dari sekitar 6 km. Debitnya cepat naik saat hujan dan bisa surut dalam kurang lebih sepekan saat kemarau, sehingga pada 2021 desa merencanakan bendungan buka-tutup untuk menjaga aliran air. Pada 2021 penataan Curug Nini masih mengandalkan swadaya masyarakat.",
      sumber("times", "jadesta", "profilWisata"),
    ].join("\n\n"),
    attraction: "Air terjun sekitar 40 meter dengan undakan tiga tingkat, sawah tepi sungai, serta panorama kebun kakao dan peternakan di sepanjang jalan.",
    facilities: "Fasilitas Desa Wisata Setiawaras yang tercatat di Jadesta: area parkir, kamar mandi umum, dan musala.",
    operatingHours: null,
    ticketInfo: "Paket “Produk Wisata Curug Nini” Rp5.000 (tercantum di Jadesta Kemenpar)",
    contact: "Pokdarwis Setiawaras 0822-1886-0283 (kontak di Jadesta Kemenpar)",
    address: "Dusun Cipigan, Desa Setiawaras, Kec. Cibalong, Kab. Tasikmalaya",
  },
];

/* ───────────── UMKM & usaha desa ───────────── */
const UMKM = [
  {
    slug: "homestay-purnama",
    name: "Homestay Purnama",
    category: "Penginapan",
    description: [
      "Homestay yang terdaftar dalam profil Desa Wisata Setiawaras di Jadesta Kementerian Pariwisata, cocok untuk wisatawan yang ingin bermalam sambil menjelajahi Goa Ranggawulung dan Curug Nini.",
      sumber("jadesta"),
    ].join("\n\n"),
    products: "Penginapan — tarif tercantum Rp100.000",
    address: "Desa Setiawaras, Kec. Cibalong, Kab. Tasikmalaya",
  },
  {
    slug: "ternak-sapi-bumdes-setiawaras",
    name: "Usaha Ternak Sapi BUMDes Setiawaras",
    category: "Peternakan",
    description: [
      "Usaha peternakan sapi yang dikelola Badan Usaha Milik Desa (BUMDes) Setiawaras dari program ketahanan pangan Dana Desa. Pada 2025, Rp262 juta disalurkan kepada BUMDes untuk pengadaan sapi dengan target 16 ekor. Per pertengahan Juni 2025, 14 ekor sudah dibeli.",
      "Kepala Desa Asep Gunawan mengingatkan pengurus BUMDes agar berhati-hati memilih ternak karena merebaknya penyakit mulut dan kuku (PMK).",
      sumber("gema"),
    ].join("\n\n"),
    products: "Ternak sapi (program ketahanan pangan Dana Desa 2025)",
    address: "Desa Setiawaras, Kec. Cibalong, Kab. Tasikmalaya",
  },
  {
    slug: "durian-batu-lawang",
    name: "Durian Kampung Batu Lawang",
    category: "Hasil Kebun",
    description: [
      "Kampung Batu Lawang di Desa Setiawaras dikenal dengan durian dari kebun milik warga. Musimnya hanya datang satu hingga dua tahun sekali, dan saat tiba menjadi rezeki bagi keluarga di kampung ini. Durian dijual langsung oleh warga pemilik kebun.",
      "“Kami rawat dengan keringat sendiri, menjadi rezeki dari tanah kelahiran,” tutur salah seorang penjual durian di kampung ini.",
      sumber("durian"),
    ].join("\n\n"),
    products: "Durian musiman dari kebun warga (musim 1–2 tahun sekali)",
    address: "Kampung Batu Lawang, Desa Setiawaras, Kec. Cibalong, Kab. Tasikmalaya",
  },
  {
    slug: "bata-cetak-tailing-mangan",
    name: "Bata Cetak dari Tailing Mangan",
    category: "Industri Kecil",
    description: [
      "Desa Setiawaras memiliki usaha mikro dan kecil (UMK) tambang mangan. Sisa olahannya (tailing), sekitar 5.040 ton per tahun, diolah menjadi bata cetak tanpa pembakaran melalui program pengabdian masyarakat Universitas Muhammadiyah Tasikmalaya.",
      "Informasi ini berasal dari publikasi program pengabdian masyarakat; ketersediaan produk untuk dijual belum terkonfirmasi.",
      sumber("umtas"),
    ].join("\n\n"),
    products: "Bata cetak tanpa pembakaran (hasil pelatihan)",
    address: "Desa Setiawaras, Kec. Cibalong, Kab. Tasikmalaya",
  },
];

/* ───────────── Adat & budaya ───────────── */
const CULTURE = [
  {
    slug: "tradisi-ziarah-goa-ranggawulung",
    title: "Tradisi Ziarah dan Meditasi di Goa Ranggawulung",
    category: "Tradisi",
    excerpt:
      "Goa Ranggawulung sejak lama didatangi peziarah dan pelaku meditasi, terutama menjelang Mulud dan Ramadan. Ada pantangan yang dijaga bersama.",
    body: [
      "Bagi masyarakat, Goa Ranggawulung di Dusun Sambawa bukan sekadar objek wisata. Goa ini dikenal menyimpan banyak cerita sejarah dan sejak lama didatangi peziarah serta orang-orang yang bermeditasi. Kunjungan peziarah biasanya meningkat menjelang bulan Mulud dan Ramadan.",
      "Stalaktit di tingkat atas goa bentuknya menyerupai tokoh-tokoh wayang, sehingga bagian itu dikenal sebagai “Goa Wayang”.",
      "Ada pantangan yang dijaga bersama dan juga berlaku bagi wisatawan: tidak berkata kasar dan tidak menyentuh stalaktit tanpa izin. Pemerintah desa juga melarang merokok di dalam goa demi menjaga kelestariannya.",
      sumber("ruber", "times"),
    ].join("\n\n"),
    eventTime: "Ramai menjelang bulan Mulud dan Ramadan",
    preservationNote: "Jaga kebersihan, jangan menyentuh stalaktit, dan hormati peziarah yang sedang beribadah atau bermeditasi.",
    sourceNote: "ruber.id (Desember 2023); TIMES Indonesia (18 Desember 2021)",
  },
];

/* ───────────── Berita (ringkasan dari pemberitaan resmi/media) ───────────── */
const NEWS = [
  {
    slug: "bawaslu-awasi-coklit-pdpb-setiawaras-2026",
    title: "Bawaslu Awasi Pencocokan dan Penelitian Data Pemilih di Desa Setiawaras",
    publishedAt: "2026-07-30T12:37:00.000Z",
    excerpt:
      "Pada Rabu, 29 Juli 2026, Bawaslu Kabupaten Tasikmalaya bersama KPU mengawasi pencocokan dan penelitian terbatas (coklit) data pemilih berkelanjutan di Desa Setiawaras.",
    body: [
      "Bawaslu Kabupaten Tasikmalaya melakukan pengawasan pencocokan dan penelitian terbatas (coklit) Pemutakhiran Data Pemilih Berkelanjutan (PDPB) di Desa Setiawaras, Kecamatan Cibalong, pada Rabu, 29 Juli 2026. Kegiatan ini dihadiri unsur Bawaslu dan KPU Kabupaten Tasikmalaya.",
      "Dalam siaran tersebut, Kepala Desa Setiawaras disebut bernama Asep Gunawan, S.IP. Kegiatan ini juga dikaitkan dengan program NGARAKSA (Nganjang Silaturahmi ka Desa).",
      sumber("bawaslu"),
    ].join("\n\n"),
    author: "Ringkasan dari siaran Bawaslu Kabupaten Tasikmalaya",
  },
  {
    slug: "gedung-serbaguna-dan-ternak-bumdes-2025",
    title: "Pemdes Setiawaras Lanjutkan Pembangunan Gedung Serbaguna dan Pengadaan Ternak BUMDes",
    publishedAt: "2025-06-18T03:00:00.000Z",
    excerpt:
      "Pemerintah desa melanjutkan pembangunan Gedung Serbaguna dengan anggaran Rp317 juta dan menyalurkan Rp262 juta kepada BUMDes untuk usaha ternak sapi.",
    body: [
      "Pemerintah Desa Setiawaras melanjutkan pembangunan Gedung Serbaguna Desa pada 2025 dengan pagu anggaran Rp317 juta. Pekerjaan dimenangkan penyedia dengan nilai Rp316 juta, dan selisih anggarannya direncanakan untuk pekerjaan tahun berikutnya.",
      "Mengacu pada ketentuan alokasi 25% Dana Desa untuk penyertaan modal BUMDes, dana program ketahanan pangan sebesar Rp262 juta disalurkan kepada BUMDes untuk usaha ternak sapi dengan target 16 ekor. Per pertengahan Juni 2025, 14 ekor sudah dibeli.",
      "Kepala Desa Asep Gunawan meminta pengurus BUMDes berhati-hati dalam membeli ternak karena merebaknya penyakit mulut dan kuku (PMK).",
      sumber("gema"),
    ].join("\n\n"),
    author: "Ringkasan dari pemberitaan gemapriangan.com",
  },
  {
    slug: "goa-ranggawulung-diresmikan-2022",
    title: "Goa Ranggawulung Diresmikan sebagai Objek Wisata Desa",
    publishedAt: "2023-12-01T03:00:00.000Z",
    excerpt:
      "Goa Ranggawulung di Dusun Sambawa diresmikan Bupati Tasikmalaya Ade Sugianto sebagai objek wisata pada 2022 dan kini buka setiap hari pukul 07.00–16.00.",
    body: [
      "Goa Ranggawulung di Dusun Sambawa, Desa Setiawaras, diresmikan sebagai objek wisata oleh Bupati Tasikmalaya Ade Sugianto pada 2022. Penataannya dimulai sejak 2021 dengan alokasi Dana Desa Rp100 juta, dan pengelolaan usahanya diserahkan kepada BUMDes bersama kelompok wisata setempat.",
      "Goa ini memiliki dua tingkat: “Goa Wayang” di atas, dengan stalaktit menyerupai tokoh wayang, dan aliran air di bawah. Menurut pemberitaan Desember 2023, goa buka pukul 07.00–16.00 dengan tiket masuk sekitar Rp5.000.",
      "Bersama Curug Nini, Goa Ranggawulung menjadi andalan Desa Wisata Setiawaras yang tercatat di Jadesta Kementerian Pariwisata.",
      sumber("ruber", "times", "jadesta"),
    ].join("\n\n"),
    author: "Ringkasan dari pemberitaan TIMES Indonesia dan ruber.id",
  },
];

/* ───────────── Pelaksana ───────────── */
function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " dan ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

async function category(type: CategoryType, name: string): Promise<string> {
  const slug = slugify(name);
  const c = await prisma.contentCategory.upsert({
    where: { type_slug: { type, slug } },
    update: {},
    create: { type, slug, name },
  });
  return c.id;
}

async function main() {
  const now = new Date();

  // Profil: isi kolom kosong (atau timpa dengan --timpa). Kontak, visi-misi, dsb. TIDAK disentuh.
  const current = await prisma.villageProfile.findFirst();
  const patch: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(PROFILE)) {
    const old = current?.[k as keyof typeof current];
    if (TIMPA || old === null || old === undefined || old === "") patch[k] = v;
  }
  if (current) await prisma.villageProfile.update({ where: { id: current.id }, data: { ...patch, status: "PUBLISHED" } });
  else await prisma.villageProfile.create({ data: { villageName: "Setiawaras", ...PROFILE, status: "PUBLISHED" } });
  console.log(`✓ Profil desa: ${Object.keys(patch).length} kolom diisi${TIMPA ? " (mode timpa)" : ""}.`);

  // Kepala Desa (Bawaslu 30 Juli 2026; gemapriangan 18 Juni 2025).
  const head = await prisma.villageOfficial.findFirst({ where: { position: "Kepala Desa", parentId: null } });
  const headData = {
    name: "Asep Gunawan, S.IP.",
    bio: "Disebut sebagai Kepala Desa Setiawaras dalam siaran Bawaslu Kabupaten Tasikmalaya (30 Juli 2026) dan pemberitaan gemapriangan.com (18 Juni 2025).",
    status: "PUBLISHED" as const,
  };
  if (!head) await prisma.villageOfficial.create({ data: { ...headData, position: "Kepala Desa", displayOrder: 0 } });
  else if (head.name === "(belum diisi)" || TIMPA) await prisma.villageOfficial.update({ where: { id: head.id }, data: headData });
  console.log("✓ Struktur: Kepala Desa diisi. Perangkat lain tetap DRAFT sampai namanya dikonfirmasi desa.");

  for (const t of TOURISM) {
    const { category: cat, ...base } = t;
    const data = { ...base, ...fromFeatured(t.slug) };
    const categoryId = await category("WISATA", cat);
    await prisma.tourismPlace.upsert({
      where: { slug: t.slug },
      update: { ...data, categoryId, status: "PUBLISHED" },
      create: { ...data, categoryId, status: "PUBLISHED", publishedAt: now },
    });
  }
  console.log(`✓ Wisata: ${TOURISM.map((t) => t.name).join(", ")}.`);

  for (const u of UMKM) {
    const { category: cat, ...base } = u;
    const f = fromFeatured(u.slug);
    const data = { ...base, ...(f.name ? { name: f.name } : {}), ...(f.address ? { address: f.address } : {}) };
    const categoryId = await category("UMKM", cat);
    await prisma.umkm.upsert({
      where: { slug: u.slug },
      update: { ...data, categoryId, status: "PUBLISHED" },
      create: { ...data, categoryId, status: "PUBLISHED", publishedAt: now },
    });
  }
  console.log(`✓ UMKM/usaha desa: ${UMKM.map((u) => u.name).join(", ")}.`);

  for (const c of CULTURE) {
    const { category: cat, ...data } = c;
    const categoryId = await category("BUDAYA", cat);
    // verifiedBy sengaja kosong: halaman publik menandainya "Belum diverifikasi" sampai tokoh masyarakat meninjau.
    await prisma.cultureArticle.upsert({
      where: { slug: c.slug },
      update: { ...data, categoryId, status: "PUBLISHED" },
      create: { ...data, categoryId, status: "PUBLISHED", publishedAt: now },
    });
  }
  console.log(`✓ Adat & budaya: ${CULTURE.map((c) => c.title).join(", ")}.`);

  for (const n of NEWS) {
    const data = { ...n, publishedAt: new Date(n.publishedAt), status: "PUBLISHED" as const };
    await prisma.newsArticle.upsert({ where: { slug: n.slug }, update: data, create: data });
  }
  console.log(`✓ Berita: ${NEWS.length} kabar bersumber.`);

  if (ARSIPKAN) {
    const slugs = (type: string) => demoEntries.filter((e) => e.type === type).map((e) => e.id);
    const [w, u, b, n] = await prisma.$transaction([
      prisma.tourismPlace.updateMany({ where: { slug: { in: slugs("wisata") } }, data: { status: "ARCHIVED" } }),
      prisma.umkm.updateMany({ where: { slug: { in: slugs("umkm") } }, data: { status: "ARCHIVED" } }),
      prisma.cultureArticle.updateMany({ where: { slug: { in: slugs("budaya") } }, data: { status: "ARCHIVED" } }),
      prisma.newsArticle.updateMany({ where: { slug: { in: slugs("berita") } }, data: { status: "ARCHIVED" } }),
    ]);
    console.log(`✓ Konten contoh diarsipkan: ${w.count} wisata, ${u.count} UMKM, ${b.count} budaya, ${n.count} berita.`);
  } else {
    console.log("ℹ Konten contoh/demo tidak diubah. Tambahkan --arsipkan-contoh untuk menyembunyikannya dari publik.");
  }

  console.log(
    "\nBelum ada sumber resmi (biarkan kosong, isi lewat admin setelah dikonfirmasi desa): visi & misi, nomor/email kantor,\n" +
      "jam pelayanan, nama perangkat selain Kepala Desa, nama ke-13 dusun beserta RT/RW, dan jumlah penduduk per dusun.",
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
