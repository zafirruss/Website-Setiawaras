/**
 * UMKM & usaha desa unggulan Desa Setiawaras. Semua isi bersumber (lihat `sources`).
 * Nama warga perorangan sengaja tidak ditampilkan tanpa persetujuan; kontak memakai kanal kelompok resmi.
 */
import type { FeaturedItem, Source } from "@/lib/featured";

const S = {
  durian: {
    label: "Pangandaran News — Musim Durian Datang, Rezeki Bagi Warga Kampung Batu Lawang Cibalong (22 Sep 2026)",
    url: "https://www.pangandarannews.com/2026/09/musim-durian-datang-rezeki-bagi-warga.html",
  },
  gema: {
    label: "gemapriangan.com — Pemdes Setiawaras Lanjutkan Pembangunan Gedung Serbaguna dan Pengadaan Ternak BUMDes (18 Jun 2025)",
    url: "https://gemapriangan.com/pemdes-setiawaras-lanjutkan-pembangunan-gedung-serbaguna-dan-pengadaan-ternak-bumdes/",
  },
  jadesta: {
    label: "Jadesta Kementerian Pariwisata — Desa Wisata Setiawaras",
    url: "https://jadesta.kemenpar.go.id/desa/setiawaras_1",
  },
  jadesta2: {
    label: "Jadesta Kementerian Pariwisata — DESA WISATA SETIAWARAS (#135400)",
    url: "https://jadesta.kemenpar.go.id/desa/desa_wisata_setiawaras",
  },
  umtas: {
    label: "Jurnal Abdimas UMTAS — Peningkatan Nilai Tambah Tailing Tambang Mangan Menjadi Bata Cetak Tanpa Pembakaran pada UMK Tambang di Desa Setiawaras",
    url: "https://journal.umtas.ac.id/index.php/ABDIMAS/article/view/393",
  },
} satisfies Record<string, Source>;

const POKDARWIS_PHONE = { kind: "phone" as const, label: "Pokdarwis Desa Setiawaras", value: "0822-1886-0283", href: "tel:+6282218860283" };
const POKDARWIS_MAIL = {
  kind: "mail" as const,
  label: "Email Pokdarwis",
  value: "pokdarwisdesasetiawaras@gmail.com",
  href: "mailto:pokdarwisdesasetiawaras@gmail.com",
};

export const FEATURED_UMKM: FeaturedItem[] = [
  {
    slug: "durian-batu-lawang",
    name: "Durian Kampung Batu Lawang",
    kind: "Hasil Kebun · Buah Musiman",
    tagline: "Durian dari kebun warga, dirawat dengan keringat sendiri",
    badge: "Diberitakan Pangandaran News, Sep 2026",
    summary:
      "Kampung Batu Lawang di Desa Setiawaras dikenal dengan durian dari kebun milik warga. Musimnya hanya datang satu hingga dua tahun sekali, dan setiap kali tiba menjadi rezeki bagi keluarga di kampung ini.",
    art: "durian",
    stats: [
      { value: "1–2 thn", label: "Sekali musim berbuah" },
      { value: "Kebun", label: "Milik warga sendiri" },
    ],
    info: [
      { icon: "pin", label: "Lokasi", value: "Kampung Batu Lawang, Desa Setiawaras, Kec. Cibalong" },
      { icon: "calendar", label: "Musim", value: "Datang 1–2 tahun sekali", note: "Waktu panen tidak tetap" },
      { icon: "shop", label: "Penjualan", value: "Dijual langsung oleh warga pemilik kebun di kampung" },
      { icon: "tag", label: "Harga", value: "Belum ada data harga", note: "Tanyakan langsung ke penjual" },
    ],
    story: [
      "Saat musim durian tiba, warga Kampung Batu Lawang menjual durian dari kebunnya sendiri. Musim ini tidak datang setiap tahun, hanya sekali dalam satu hingga dua tahun, sehingga panennya selalu dinanti.",
      "“Kami rawat dengan keringat sendiri, menjadi rezeki dari tanah kelahiran,” tutur salah seorang penjual durian di kampung ini kepada Pangandaran News (22 September 2026). Para penjual berharap panen musim ini makin melimpah.",
    ],
    highlights: [
      { icon: "leaf", title: "Dari kebun sendiri", text: "Pohon durian ditanam dan dirawat warga di kebun mereka." },
      { icon: "heart", title: "Rezeki musiman", text: "Musim durian menjadi tambahan penghasilan bagi keluarga di kampung." },
      { icon: "home", title: "Hasil tanah kelahiran", text: "“Rezeki dari tanah kelahiran”, begitu warga menyebut panen durian mereka." },
    ],
    rules: {
      title: "Sebelum datang membeli",
      items: [
        "Pastikan sedang musim durian, karena musimnya hanya datang 1–2 tahun sekali.",
        "Belilah langsung dari warga pemilik kebun untuk mendukung penghasilan mereka.",
        "Tanyakan harga dan ketersediaan langsung kepada penjual.",
      ],
    },
    timeline: [{ when: "Sep 2026", text: "Musim durian tiba dan diberitakan sebagai rezeki bagi warga Kampung Batu Lawang." }],
    contacts: [],
    sources: [S.durian],
  },
  {
    slug: "ternak-sapi-bumdes-setiawaras",
    name: "Usaha Ternak Sapi BUMDes",
    kind: "Usaha Milik Desa · Peternakan",
    tagline: "Program ketahanan pangan desa melalui ternak sapi",
    badge: "Dana Desa 2025",
    summary:
      "Usaha peternakan sapi yang dikelola Badan Usaha Milik Desa (BUMDes) Setiawaras dari program ketahanan pangan Dana Desa 2025. Modalnya Rp262 juta, dengan target 16 ekor sapi.",
    art: "cattle",
    stats: [
      { value: "Rp262 jt", label: "Modal ketahanan pangan" },
      { value: "16 ekor", label: "Target pengadaan sapi" },
      { value: "14 ekor", label: "Sudah dibeli (Juni 2025)" },
      { value: "25%", label: "Dana Desa untuk modal BUMDes" },
    ],
    info: [
      { icon: "users", label: "Pengelola", value: "BUMDes Setiawaras" },
      { icon: "calendar", label: "Program", value: "Ketahanan pangan Dana Desa 2025" },
      { icon: "chart", label: "Perkembangan", value: "14 dari 16 ekor sapi dibeli", note: "Per pertengahan Juni 2025" },
      { icon: "pin", label: "Lokasi", value: "Desa Setiawaras, Kec. Cibalong" },
    ],
    story: [
      "Mengacu pada ketentuan alokasi 25% Dana Desa untuk penyertaan modal BUMDes, Pemerintah Desa Setiawaras menyalurkan dana program ketahanan pangan sebesar Rp262 juta kepada BUMDes untuk usaha ternak sapi.",
      "Targetnya 16 ekor sapi. Per pertengahan Juni 2025, 14 ekor sudah dibeli.",
      "Kepala Desa Asep Gunawan meminta pengurus BUMDes berhati-hati dalam membeli ternak karena merebaknya penyakit mulut dan kuku (PMK).",
    ],
    highlights: [
      { icon: "home", title: "Usaha milik desa", text: "Dikelola BUMDes Setiawaras dengan modal dari Dana Desa." },
      { icon: "leaf", title: "Ketahanan pangan", text: "Bagian dari program ketahanan pangan yang didanai Dana Desa." },
      { icon: "shield", title: "Waspada PMK", text: "Pembelian ternak dilakukan hati-hati karena merebaknya penyakit mulut dan kuku." },
    ],
    rules: {
      title: "Catatan",
      items: [
        "Angka modal dan jumlah ternak mengikuti pemberitaan Juni 2025.",
        "Perkembangan terbaru dan laporan penggunaan dana dapat ditanyakan ke Pemerintah Desa atau BUMDes.",
      ],
    },
    timeline: [
      { when: "2025", text: "Rp262 juta dana ketahanan pangan disalurkan ke BUMDes untuk pengadaan 16 ekor sapi." },
      { when: "Jun 2025", text: "14 ekor sapi sudah dibeli; Kepala Desa mengingatkan kewaspadaan terhadap PMK." },
    ],
    contacts: [],
    sources: [S.gema],
  },
  {
    slug: "homestay-purnama",
    name: "Homestay Purnama",
    kind: "Penginapan · Desa Wisata",
    tagline: "Bermalam di Desa Wisata Setiawaras",
    badge: "Terdaftar di Jadesta Kemenpar",
    summary:
      "Homestay yang terdaftar dalam profil Desa Wisata Setiawaras di Jaringan Desa Wisata (Jadesta) Kementerian Pariwisata, dengan tarif tercantum Rp100.000.",
    art: "homestay",
    stats: [
      { value: "Rp100rb", label: "Tarif tercantum" },
      { value: "Rintisan", label: "Kategori desa wisata" },
    ],
    info: [
      { icon: "tag", label: "Tarif", value: "Rp100.000", note: "Sesuai yang tercantum di Jadesta" },
      { icon: "pin", label: "Lokasi", value: "Desa Setiawaras, Kec. Cibalong, Kab. Tasikmalaya" },
      { icon: "phone", label: "Pemesanan", value: "Melalui kontak Pokdarwis yang tercantum di Jadesta" },
    ],
    story: [
      "Homestay Purnama tercatat sebagai pilihan penginapan pada profil Desa Wisata Setiawaras di Jadesta Kementerian Pariwisata, dengan tarif tercantum Rp100.000.",
      "Desa yang sama menjadi lokasi dua destinasi wisata alam andalan, Goa Ranggawulung dan Curug Nini.",
    ],
    highlights: [
      { icon: "home", title: "Menginap di desa", text: "Pilihan bermalam bagi pengunjung Desa Wisata Setiawaras." },
      { icon: "mountain", title: "Di desa wisata", text: "Satu desa dengan Goa Ranggawulung dan Curug Nini." },
      { icon: "check", title: "Fasilitas desa wisata", text: "Area parkir, kamar mandi umum, dan musala tercatat di Jadesta." },
    ],
    rules: {
      title: "Sebelum memesan",
      items: [
        "Tarif dapat berubah. Konfirmasi harga dan ketersediaan kamar sebelum datang.",
        "Hubungi Pokdarwis Desa Setiawaras untuk informasi pemesanan.",
      ],
    },
    facilities: ["Area parkir", "Kamar mandi umum", "Musala"],
    timeline: [],
    contacts: [POKDARWIS_PHONE, POKDARWIS_MAIL],
    sources: [S.jadesta, S.jadesta2],
  },
  {
    slug: "bata-cetak-tailing-mangan",
    name: "Bata Cetak dari Tailing Mangan",
    kind: "Industri Kecil · Bahan Bangunan",
    tagline: "Mengolah limbah tambang mangan menjadi bata cetak tanpa pembakaran",
    badge: "Program pengabdian Universitas Muhammadiyah Tasikmalaya",
    summary:
      "Desa Setiawaras memiliki usaha mikro dan kecil (UMK) tambang mangan. Sisa olahannya (tailing), sekitar 5.040 ton per tahun, diolah menjadi bata cetak tanpa pembakaran melalui program pengabdian masyarakat Universitas Muhammadiyah Tasikmalaya.",
    art: "bricks",
    stats: [
      { value: "±5.040 t", label: "Tailing mangan per tahun" },
      { value: "Tanpa bakar", label: "Proses pembuatan bata" },
    ],
    info: [
      { icon: "users", label: "Pelaku", value: "UMK tambang mangan di Desa Setiawaras" },
      { icon: "file", label: "Pendamping", value: "Program pengabdian masyarakat UMTAS" },
      { icon: "home", label: "Produk", value: "Bata cetak tanpa pembakaran" },
      { icon: "info", label: "Status", value: "Hasil pelatihan", note: "Ketersediaan produk untuk dijual belum terkonfirmasi" },
    ],
    story: [
      "Kegiatan tambang mangan skala kecil di Desa Setiawaras menghasilkan sisa olahan atau tailing dalam jumlah besar, sekitar 5.040 ton per tahun.",
      "Melalui program pengabdian masyarakat Universitas Muhammadiyah Tasikmalaya, pelaku usaha tambang dilatih mengolah tailing tersebut menjadi bata cetak tanpa pembakaran, sehingga limbah memiliki nilai tambah sebagai bahan bangunan.",
    ],
    highlights: [
      { icon: "refresh", title: "Limbah jadi produk", text: "Tailing tambang mangan dimanfaatkan sebagai bahan baku bata." },
      { icon: "leaf", title: "Tanpa pembakaran", text: "Bata dicetak tanpa proses pembakaran." },
      { icon: "chart", title: "Nilai tambah", text: "Sisa olahan tambang yang semula limbah menjadi bahan bangunan." },
    ],
    rules: {
      title: "Catatan",
      items: [
        "Informasi ini berasal dari publikasi program pengabdian masyarakat, bukan katalog produk.",
        "Untuk mengetahui apakah bata sudah diproduksi dan dijual, hubungi Pemerintah Desa Setiawaras.",
      ],
    },
    timeline: [],
    contacts: [],
    sources: [S.umtas],
  },
];
