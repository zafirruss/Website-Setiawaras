export type Entry = {
  id: string;
  type: string;
  title: string;
  category: string;
  image: string;
  description: string;
  meta: string;
  latin?: string;
};
export const landscape = "/images/setiawaras-landscape.webp";
const photo = (id: string, width = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;
export const entries: Entry[] = [
  {
    id: "hamparan-sawah",
    type: "wisata",
    title: "Hamparan Sawah Setiawaras",
    category: "Wisata Alam",
    image: landscape,
    description:
      "Menikmati suasana pedesaan, hamparan padi yang menghijau, dan udara pagi yang menyegarkan. Sebuah gambaran perjalanan sederhana untuk kembali dekat dengan alam.",
    meta: "Alam & suasana desa",
  },
  {
    id: "curug-hijau",
    type: "wisata",
    title: "Pesona Curug di Kaki Bukit",
    category: "Wisata Alam",
    image: photo("photo-1432405972618-c60b0225b8f9"),
    description:
      "Gemercik air dan pepohonan rindang menyambut perjalanan menyusuri alam. Destinasi ilustratif untuk memperlihatkan potensi wisata air desa.",
    meta: "Air terjun & petualangan",
  },
  {
    id: "kebun-desa",
    type: "wisata",
    title: "Menjelajahi Kebun Warga",
    category: "Agrowisata",
    image: "/images/kebun.webp",
    description:
      "Mengenal aktivitas berkebun dan menikmati waktu yang berjalan lebih pelan bersama alam. Konsep kunjungan ini menunggu pendataan lapangan.",
    meta: "Kebun & edukasi",
  },
  {
    id: "kerajinan-bambu",
    type: "umkm",
    title: "Anyaman Bambu Warga",
    category: "Kerajinan",
    image: "/images/anyaman.webp",
    description:
      "Dari tangan terampil menjadi karya yang bermanfaat. Ragam kerajinan anyaman yang membawa cerita ketekunan dan kreativitas warga desa.",
    meta: "Produk kerajinan lokal",
  },
  {
    id: "olahan-desa",
    type: "umkm",
    title: "Dapur Rasa Setiawaras",
    category: "Kuliner",
    image: photo("photo-1512058564366-18510be2db19"),
    description:
      "Cita rasa rumahan yang dekat dengan keseharian. Contoh profil usaha kuliner untuk memperkenalkan produk olahan warga kepada pengunjung.",
    meta: "Makanan & olahan rumahan",
  },
  {
    id: "kopi-warga",
    type: "umkm",
    title: "Kopi dari Kebun Kita",
    category: "Hasil Bumi",
    image: photo("photo-1447933601403-0c6688de566e"),
    description:
      "Secangkir cerita dari kebun hingga ke meja. Contoh etalase hasil bumi dan produk lokal yang dapat dikelola langsung oleh pemilik usaha.",
    meta: "Hasil bumi & minuman",
  },
  {
    id: "gotong-royong",
    type: "budaya",
    title: "Gotong Royong, Jantung Kehidupan Desa",
    category: "Tradisi",
    image: "/images/gotong-royong.webp",
    description:
      "Kebersamaan tumbuh dari hal-hal sederhana: saling membantu, merawat lingkungan, dan menjaga hubungan baik antartetangga. Ruang dokumentasi ini akan memuat cerita yang disetujui tokoh masyarakat.",
    meta: "Kearifan lokal",
  },
  {
    id: "seni-tradisi",
    type: "budaya",
    title: "Merawat Seni dan Warisan Leluhur",
    category: "Kesenian",
    image: "/images/angklung.webp",
    description:
      "Mengenal ragam ekspresi seni dan warisan budaya yang hidup di tengah masyarakat. Nama kesenian, narasumber, dan jadwal kegiatan akan diisi setelah pendataan.",
    meta: "Seni & warisan budaya",
  },
  {
    id: "jahe",
    type: "tanaman-obat",
    title: "Jahe",
    latin: "Zingiber officinale",
    category: "Mual",
    image: photo("photo-1615485500704-8e990f9900f7"),
    description:
      "Tanaman rimpang yang dikenal luas dalam tradisi kuliner dan pengetahuan lokal. Hubungan dengan keluhan pada mockup ini hanya contoh pengelompokan, bukan rekomendasi pengobatan.",
    meta: "Bagian yang dikenal: rimpang",
  },
  {
    id: "kunyit",
    type: "tanaman-obat",
    title: "Kunyit",
    latin: "Curcuma longa",
    category: "Pencernaan",
    image: photo("photo-1615485290382-441e4d049cb5"),
    description:
      "Rimpang berwarna kuning yang banyak dijumpai sebagai bumbu dapur. Dokumentasi pemanfaatan lokal perlu ditinjau tenaga kesehatan sebelum diterbitkan.",
    meta: "Bagian yang dikenal: rimpang",
  },
  {
    id: "lidah-buaya",
    type: "tanaman-obat",
    title: "Lidah Buaya",
    latin: "Aloe vera",
    category: "Kulit",
    image: photo("photo-1509423350716-97f9360b4e09"),
    description:
      "Tanaman berdaun tebal yang sering ditanam di pekarangan. Informasi ini bersifat pengenalan tanaman, bukan anjuran pemakaian langsung pada kulit.",
    meta: "Bagian yang dikenal: daun",
  },
  {
    id: "digitalisasi-desa",
    type: "berita",
    title: "Langkah Bersama Menuju Desa yang Terhubung",
    category: "Kabar Desa",
    image: landscape,
    description:
      "Ruang informasi digital hadir untuk mendekatkan potensi desa dengan masyarakat. Melalui kolaborasi warga, perangkat desa, dan mahasiswa KKN, cerita lokal akan terdokumentasi dengan lebih baik.",
    meta: "26 November 2026 · Tim KKN",
  },
  {
    id: "pendataan-umkm",
    type: "berita",
    title: "Mengenal Lebih Dekat Pelaku UMKM Desa",
    category: "Kegiatan",
    image: photo("photo-1455390582262-044cdead277a"),
    description:
      "Pendataan menjadi langkah awal untuk memperkenalkan usaha lokal. Kegiatan ini dirancang dengan memperhatikan persetujuan pemilik usaha dan ketepatan informasi.",
    meta: "24 November 2026 · Tim KKN",
  },
  {
    id: "lingkungan-hijau",
    type: "berita",
    title: "Dari Pekarangan, Tumbuh Kepedulian Lingkungan",
    category: "Lingkungan",
    image: photo("photo-1416879595882-3373a0480b5b"),
    description:
      "Pekarangan hijau dapat menjadi ruang belajar bersama tentang lingkungan dan keragaman tanaman. Contoh artikel ini akan digantikan dengan kegiatan desa yang terverifikasi.",
    meta: "22 November 2026 · Tim KKN",
  },
];
