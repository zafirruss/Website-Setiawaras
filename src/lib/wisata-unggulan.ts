/**
 * Destinasi wisata unggulan Desa Setiawaras. Disimpan di kode (bukan hanya di database) agar halaman Wisata
 * selalu tampil lengkap, termasuk saat database kosong atau sedang tidak terjangkau.
 * Foto sampul dari admin (TourismPlace.coverImage dengan slug yang sama) otomatis menggantikan ilustrasi.
 *
 * Semua isi bersumber; lihat `sources` pada tiap destinasi. Jangan menambah angka tanpa sumber.
 */

import type { FeaturedItem, Source } from "@/lib/featured";

const S = {
  ruber: {
    label: "ruber.id — Goa Ranggawulung Tasikmalaya, Tempat Meditasi yang Memiliki Banyak Sejarah (Des 2023)",
    url: "https://ruber.id/goa-ranggawulung-tasikmalaya-tempat-meditasi-yang-memiliki-banyak-sejarah/",
  },
  times: {
    label: "TIMES Indonesia — Gua Ranggawulung dan Curug Nini, Jadi Fokus Wisata Alam Desa Setiawaras (18 Des 2021)",
    url: "https://tasikmalaya.times.co.id/news/wisata/d6ezf4ejqf/gua-ranggawulung-dan-curug-nini-jadi-fokus-wisata-alam-desa-setiawaras-tasikmalaya",
  },
  jadesta: {
    label: "Jadesta Kementerian Pariwisata — Desa Wisata Setiawaras",
    url: "https://jadesta.kemenpar.go.id/desa/setiawaras_1",
  },
  profil: {
    label: "Profil Desa Wisata Desa Setiawaras – Curug Nini (dokumen profil desa wisata)",
    url: "https://www.slideshare.net/slideshow/profil-desa-wisata-desa-setiawaras_curug-nini/274311702",
  },
} satisfies Record<string, Source>;

const POKDARWIS = { kind: "phone" as const, label: "Pokdarwis Setiawaras", value: "0822-1886-0283", href: "tel:+6282218860283" };
const FACILITIES = ["Area parkir", "Kamar mandi umum", "Musala"];
const STAY_NOTE = "Ingin menginap? Homestay Purnama tercatat di profil Desa Wisata Setiawaras (Jadesta) dengan tarif Rp100.000.";

export const FEATURED_TOURISM: FeaturedItem[] = [
  {
    slug: "goa-ranggawulung",
    name: "Goa Ranggawulung",
    kind: "Wisata Alam · Goa",
    tagline: "Goa dua tingkat dengan stalaktit berbentuk tokoh wayang",
    badge: "Diresmikan Bupati Tasikmalaya, 2022",
    summary:
      "Goa alam di Dusun Sambawa, Desa Setiawaras. Tingkat atasnya dikenal sebagai “Goa Wayang” karena stalaktitnya menyerupai tokoh wayang, sedangkan tingkat bawahnya berupa aliran air. Sejak lama goa ini didatangi peziarah dan orang yang bermeditasi.",
    art: "cave",
    stats: [
      { value: "2", label: "Tingkat goa" },
      { value: "±75 m²", label: "Goa Wayang (atas)" },
      { value: "±210 m²", label: "Aliran air (bawah)" },
      { value: "±124 m", label: "Dari jalan desa" },
    ],
    info: [
      { icon: "clock", label: "Jam buka", value: "07.00–16.00 WIB", note: "Menurut ruber.id, Des 2023" },
      { icon: "tag", label: "Tiket masuk", value: "± Rp5.000 / orang", note: "Menurut ruber.id, Des 2023" },
      {
        icon: "pin",
        label: "Lokasi",
        value: "Dusun Sambawa, Desa Setiawaras",
        note: "Menurut profil desa wisata; ruber.id menyebut Kampung Samawa, Dusun Nagaracina",
      },
      { icon: "arrow", label: "Akses", value: "± 1,5 km dari Jalan Karangnunggal, ± 124 m dari jalan desa" },
      { icon: "users", label: "Pengelola", value: "BUMDes bersama kelompok wisata setempat" },
    ],
    story: [
      "Goa Ranggawulung dikenal masyarakat menyimpan banyak cerita sejarah. Sebelum dibuka sebagai objek wisata, goa ini sudah lebih dulu didatangi peziarah dan orang yang bermeditasi, terutama menjelang bulan Mulud dan Ramadan.",
      "Pada 2021 Pemerintah Desa Setiawaras mengalokasikan Dana Desa Rp100 juta untuk penataan goa, dan kegiatan usahanya diserahkan kepada BUMDes yang bekerja sama dengan kelompok wisata setempat. Pada 2022 Bupati Tasikmalaya Ade Sugianto meresmikannya sebagai objek wisata.",
      "Pemerintah desa menjaga goa ini dengan ketat karena goa adalah hasil karya alam, bukan buatan manusia.",
    ],
    highlights: [
      { icon: "culture", title: "Goa Wayang", text: "Tingkat atas seluas ±75 m² dengan stalaktit yang bentuknya menyerupai tokoh-tokoh wayang." },
      { icon: "wave", title: "Aliran air bawah tanah", text: "Tingkat bawah seluas ±210 m² berupa saluran air di dalam goa." },
      { icon: "leaf", title: "Ziarah & meditasi", text: "Tempat tirakat dan meditasi yang ramai menjelang bulan Mulud dan Ramadan." },
      { icon: "file", title: "Wisata edukasi", text: "Selain peziarah, goa ini juga dikunjungi pelajar dan peneliti." },
    ],
    rules: {
      title: "Pantangan & aturan berkunjung",
      items: [
        "Tidak berkata kasar selama berada di area goa.",
        "Tidak menyentuh stalaktit kecuali diizinkan pengelola.",
        "Dilarang merokok di dalam goa.",
        "Hormati peziarah dan pengunjung yang sedang bermeditasi.",
      ],
    },
    facilities: FACILITIES,
    sidebarNote: STAY_NOTE,
    audience: ["Peziarah", "Meditasi", "Pelajar", "Peneliti"],
    timeline: [
      { when: "2021", text: "Dana Desa Rp100 juta dialokasikan untuk penataan goa; usaha wisata diserahkan ke BUMDes." },
      { when: "2022", text: "Diresmikan sebagai objek wisata oleh Bupati Tasikmalaya Ade Sugianto." },
      { when: "2023", text: "Buka setiap hari pukul 07.00–16.00 dengan tiket sekitar Rp5.000." },
    ],
    contacts: [
      { kind: "instagram", label: "Instagram", value: "@wisata_goaranggawulung", href: "https://www.instagram.com/wisata_goaranggawulung/" },
      POKDARWIS,
    ],
    mapsQuery: "Goa Ranggawulung, Setiawaras, Cibalong, Tasikmalaya",
    sources: [S.ruber, S.times, S.jadesta, S.profil],
  },
  {
    slug: "curug-nini",
    name: "Curug Nini",
    kind: "Wisata Alam · Air Terjun",
    tagline: "Air terjun ±40 meter dengan undakan tiga tingkat yang unik",
    badge: "Paket wisata terdaftar di Jadesta Kemenpar",
    summary:
      "Air terjun setinggi sekitar 40 meter dengan undak-undak tiga tingkat yang tidak biasa, dikelilingi sawah tepi sungai seluas ±5 hektare. Perjalanan menujunya melintasi kebun kakao dan peternakan warga.",
    art: "waterfall",
    stats: [
      { value: "±40 m", label: "Tinggi air terjun" },
      { value: "3", label: "Tingkat undakan" },
      { value: "±5 ha", label: "Sawah tepi sungai" },
      { value: "≤6 km", label: "Panjang aliran sungai" },
    ],
    info: [
      { icon: "tag", label: "Paket wisata", value: "Rp5.000", note: "“Produk Wisata Curug Nini” di Jadesta" },
      { icon: "clock", label: "Jam kunjung", value: "Belum ada jadwal resmi", note: "Hubungi Pokdarwis sebelum datang" },
      { icon: "pin", label: "Lokasi", value: "Dusun Cipigan, Desa Setiawaras", note: "Menurut profil desa wisata" },
      { icon: "arrow", label: "Akses", value: "Melintasi kebun kakao dan peternakan warga" },
      { icon: "users", label: "Pengelola", value: "Pokdarwis Setiawaras & swadaya masyarakat" },
    ],
    story: [
      "Curug Nini menjadi salah satu fokus pengembangan wisata alam Desa Setiawaras bersama Goa Ranggawulung. Ciri khasnya adalah undakan tiga tingkat yang tidak biasa pada air terjun setinggi sekitar 40 meter.",
      "Sungai yang mengalirkan Curug Nini panjangnya tidak lebih dari sekitar 6 km. Debit airnya cepat naik saat hujan dan bisa surut dalam kurang lebih sepekan ketika kemarau. Karena itu pada 2021 desa merencanakan bendungan buka-tutup untuk menjaga aliran.",
      "Pemerintah desa berencana memadukan wisata alam dengan wisata edukasi dan menyiapkan paket wisata. Pada 2021 penataan Curug Nini masih mengandalkan swadaya masyarakat.",
    ],
    highlights: [
      { icon: "wave", title: "Undakan tiga tingkat", text: "Aliran air jatuh bertingkat dari ketinggian sekitar 40 meter." },
      { icon: "leaf", title: "Sawah tepi sungai", text: "Hamparan sawah sekitar 5 hektare di sepanjang aliran sungai." },
      { icon: "tree", title: "Kebun kakao", text: "Jalan menuju curug melintasi kebun kakao milik warga." },
      { icon: "home", title: "Peternakan warga", text: "Peternakan warga juga dilewati di sepanjang jalan menuju curug." },
    ],
    rules: {
      title: "Keselamatan di air terjun",
      items: [
        "Debit air cepat naik saat hujan. Segera menjauh dari aliran bila air mulai keruh atau deras.",
        "Ikuti arahan Pokdarwis atau pemandu setempat.",
        "Bawa kembali sampah Anda dan jaga kebersihan sungai.",
        "Hormati lahan pertanian dan ternak warga di sepanjang jalan.",
      ],
    },
    facilities: FACILITIES,
    sidebarNote: STAY_NOTE,
    timeline: [
      { when: "2021", text: "Penataan dengan swadaya masyarakat; desa merencanakan bendungan buka-tutup dan paket wisata edukasi." },
      { when: "Kini", text: "Terdaftar sebagai “Produk Wisata Curug Nini” (Rp5.000) di Jadesta Kementerian Pariwisata." },
    ],
    contacts: [POKDARWIS],
    mapsQuery: "Curug Nini, Setiawaras, Cibalong, Tasikmalaya",
    sources: [S.times, S.jadesta, S.profil],
  },
];

