/**
 * Mengisi konten awal Tanaman Obat (beserta foto dan keluhan umum terkait) serta Panduan Evakuasi Bencana.
 *   npx tsx scripts/seed-konten-kesehatan-evakuasi.ts
 *
 * Aturan:
 * - Keluhan umum (kategori) langsung DITERBITKAN karena hanya nama kategori, bukan data warga.
 * - Tanaman obat dan panduan evakuasi masuk sebagai DRAFT. Sesuai aturan website, konten ini baru boleh
 *   diterbitkan setelah ditinjau tenaga kesehatan (tanaman obat) atau perangkat desa/BPBD (evakuasi):
 *   isi "Ditinjau oleh" + tanggal di admin, lalu klik Terbitkan.
 * - Dengan opsi --terbitkan (npx tsx scripts/seed-konten-kesehatan-evakuasi.ts --terbitkan), entri dari skrip ini
 *   langsung DITERBITKAN walau belum ditinjau; halaman publik menandainya "belum diverifikasi" sampai nama peninjau diisi.
 * - Aman dijalankan ulang: entri yang sudah diverifikasi atau sudah diterbitkan TIDAK diubah.
 * - Foto tanaman disimpan di /public/images/tanaman-*.webp (dari Wikimedia Commons, lisensi bebas;
 *   nama pembuat dan lisensi dicantumkan di kolom Sumber).
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/* ───────────── Keluhan / penyakit umum di desa ───────────── */

const ISSUES = [
  {
    slug: "stunting-dan-gizi-balita",
    name: "Stunting & gizi kurang balita",
    description:
      "Pencegahan stunting lewat gizi ibu hamil, ASI, dan makanan pendamping yang bergizi. Pantau tumbuh kembang anak setiap bulan di posyandu.",
  },
  {
    slug: "anemia-ibu-hamil-dan-menyusui",
    name: "Anemia & gizi ibu hamil / menyusui",
    description:
      "Kurang darah dan kebutuhan gizi ibu selama hamil dan menyusui. Tetap minum tablet tambah darah dari bidan/Puskesmas sesuai anjuran.",
  },
  {
    slug: "darah-tinggi-lansia",
    name: "Darah tinggi (hipertensi) pada lansia",
    description:
      "Keluhan yang paling sering pada lansia. Periksa tekanan darah rutin di posbindu/posyandu lansia dan jangan menghentikan obat dari dokter.",
  },
  {
    slug: "asam-urat-dan-nyeri-sendi",
    name: "Asam urat & nyeri sendi (lansia)",
    description: "Pegal, linu, dan nyeri sendi yang sering dialami lansia dan pekerja tani. Periksakan bila sendi bengkak, merah, dan panas.",
  },
  {
    slug: "kencing-manis-diabetes",
    name: "Kencing manis (diabetes)",
    description: "Kadar gula darah tinggi. Pengendalian utama tetap pola makan, aktivitas fisik, dan obat dari tenaga kesehatan.",
  },
  {
    slug: "kolesterol-tinggi",
    name: "Kolesterol tinggi",
    description: "Lemak darah berlebih yang meningkatkan risiko penyakit jantung dan stroke. Cek rutin di posbindu.",
  },
  {
    slug: "batuk-pilek-ispa",
    name: "Batuk, pilek & ISPA",
    description:
      "Infeksi saluran pernapasan yang sering pada anak dan lansia. Segera ke Puskesmas bila sesak napas, demam tinggi, atau batuk lebih dari 2 minggu.",
  },
  {
    slug: "diare",
    name: "Diare",
    description:
      "Buang air besar cair lebih dari 3 kali sehari. Pertolongan pertama adalah oralit dan cairan; bawa ke Puskesmas bila lemas atau ada tanda dehidrasi.",
  },
  {
    slug: "maag-dan-pencernaan",
    name: "Maag & gangguan pencernaan",
    description: "Perut kembung, perih, mual, dan nafsu makan turun.",
  },
  {
    slug: "luka-ringan-dan-kulit",
    name: "Luka ringan & masalah kulit",
    description: "Luka gores, luka bakar ringan, gatal, dan iritasi kulit. Luka dalam, luas, atau bernanah harus ditangani tenaga kesehatan.",
  },
] as const;

type IssueSlug = (typeof ISSUES)[number]["slug"];

/* ───────────── Tanaman obat keluarga (TOGA) ───────────── */

type Photo = { artist: string; license: string; page: string };

const PLANTS: {
  slug: string;
  localName: string;
  commonName?: string;
  latinName: string;
  issues: IssueSlug[];
  shortDescription: string;
  partsUsed: string;
  preparation: string;
  usageNotes: string;
  warnings: string;
  photo: Photo;
}[] = [
  {
    slug: "kelor",
    localName: "Kelor",
    commonName: "Daun kelor",
    latinName: "Moringa oleifera",
    issues: ["stunting-dan-gizi-balita", "anemia-ibu-hamil-dan-menyusui"],
    shortDescription:
      "Pohon pekarangan yang daunnya kaya protein, zat besi, kalsium, dan vitamin A. Dimanfaatkan sebagai sayuran bergizi untuk mendukung pencegahan stunting dan gizi ibu.",
    partsUsed: "Daun muda",
    preparation:
      "Daun dipetik dari tangkainya dan dicuci bersih.\nDimasak sebagai sayur bening, campuran bubur, atau telur dadar.\nDaun dapat dikeringkan di tempat teduh lalu dihaluskan menjadi bubuk untuk ditaburkan pada makanan.",
    usageNotes:
      "Kelor adalah bahan makanan pendukung, bukan pengganti ASI eksklusif, makanan pendamping ASI yang lengkap, atau pemantauan tumbuh kembang di posyandu.",
    warnings:
      "Ibu hamil tidak dianjurkan mengonsumsi akar dan kulit batang kelor. Untuk bayi di bawah 6 bulan hanya ASI. Konsultasikan dengan bidan atau ahli gizi Puskesmas untuk takaran pada balita.",
    photo: { artist: "Venkatx5", license: "CC BY-SA 3.0", page: "https://commons.wikimedia.org/wiki/File:DrumstickFlower.jpg" },
  },
  {
    slug: "katuk",
    localName: "Katuk",
    commonName: "Daun katuk",
    latinName: "Sauropus androgynus",
    issues: ["anemia-ibu-hamil-dan-menyusui", "stunting-dan-gizi-balita"],
    shortDescription:
      "Perdu pagar yang daunnya dikenal turun-temurun sebagai sayur untuk ibu menyusui agar ASI lancar. ASI yang cukup adalah salah satu kunci pencegahan stunting.",
    partsUsed: "Daun",
    preparation: "Daun dicuci bersih lalu dimasak sebagai sayur bening atau sayur santan.\nSelalu dimasak matang.",
    usageNotes: "Dikonsumsi sebagai sayuran harian dalam jumlah wajar bersama menu bergizi seimbang.",
    warnings:
      "Jangan dikonsumsi mentah atau dibuat jus dalam jumlah banyak dan terus-menerus; konsumsi berlebihan dikaitkan dengan gangguan paru. Bila ASI tetap tidak lancar, konsultasikan dengan bidan atau konselor laktasi.",
    photo: { artist: "Jeevan Jose, Kerala, India", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Sauropus_androgynus_at_Kadavoor.jpg" },
  },
  {
    slug: "temulawak",
    localName: "Temulawak",
    latinName: "Curcuma zanthorrhiza",
    issues: ["stunting-dan-gizi-balita", "maag-dan-pencernaan"],
    shortDescription:
      "Rimpang khas Jawa yang secara tradisional dipakai sebagai jamu penambah nafsu makan anak dan untuk menjaga kesehatan pencernaan.",
    partsUsed: "Rimpang",
    preparation: "Rimpang dicuci, dikupas, dan diiris tipis.\nDirebus dengan air hingga mendidih, lalu disaring.\nDiminum hangat; boleh ditambah sedikit gula aren atau madu (bukan untuk bayi).",
    usageNotes: "Nafsu makan anak yang turun lama juga perlu diperiksakan ke posyandu atau Puskesmas untuk mencari penyebabnya.",
    warnings:
      "Penderita batu empedu, gangguan hati, atau ibu hamil sebaiknya berkonsultasi dulu dengan tenaga kesehatan. Madu tidak boleh diberikan pada bayi di bawah 1 tahun.",
    photo: { artist: "Herusutimbul", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Temulawak.jpg" },
  },
  {
    slug: "seledri",
    localName: "Seledri",
    latinName: "Apium graveolens",
    issues: ["darah-tinggi-lansia"],
    shortDescription: "Sayuran daun beraroma yang mudah ditanam di pot. Dikenal dalam pengetahuan masyarakat untuk membantu menjaga tekanan darah.",
    partsUsed: "Batang dan daun",
    preparation: "Seledri dicuci bersih.\nDimakan sebagai lalapan, campuran sup, atau direbus lalu air rebusannya diminum.",
    usageNotes: "Dipakai sebagai pendamping pola hidup sehat: kurangi garam, rutin bergerak, dan periksa tekanan darah di posbindu.",
    warnings:
      "Jangan menghentikan atau mengganti obat darah tinggi dari dokter. Konsumsi bersamaan dengan obat dapat menurunkan tekanan darah berlebihan; konsultasikan dulu. Hindari bila alergi seledri.",
    photo: { artist: "Lombroso", license: "Public domain", page: "https://commons.wikimedia.org/wiki/File:Celery_1.jpg" },
  },
  {
    slug: "mentimun",
    localName: "Mentimun",
    commonName: "Timun",
    latinName: "Cucumis sativus",
    issues: ["darah-tinggi-lansia"],
    shortDescription: "Buah berair yang biasa jadi lalapan. Kandungan air dan kaliumnya cocok sebagai bagian menu rendah garam bagi penderita darah tinggi.",
    partsUsed: "Buah",
    preparation: "Buah dicuci bersih.\nDimakan langsung sebagai lalapan atau diparut lalu diperas airnya untuk diminum.",
    usageNotes: "Paling baik dikonsumsi sebagai lalapan tanpa sambal asin atau garam tambahan.",
    warnings: "Bukan pengganti obat darah tinggi. Penderita gangguan ginjal perlu memperhatikan asupan kalium; konsultasikan dengan tenaga kesehatan.",
    photo: { artist: "Stephen Ausmus, USDA ARS", license: "Public domain", page: "https://commons.wikimedia.org/wiki/File:ARS_cucumber.jpg" },
  },
  {
    slug: "daun-salam",
    localName: "Daun Salam",
    latinName: "Syzygium polyanthum",
    issues: ["asam-urat-dan-nyeri-sendi", "kolesterol-tinggi"],
    shortDescription: "Pohon yang daunnya biasa dipakai sebagai bumbu dapur. Air rebusannya dikenal masyarakat untuk keluhan asam urat dan kolesterol.",
    partsUsed: "Daun",
    preparation: "Daun segar dicuci bersih.\nDirebus dengan air hingga air berkurang, lalu disaring.\nDiminum setelah hangat.",
    usageNotes: "Kendalikan juga makanan pemicu asam urat (jeroan, emping, makanan bersantan berlebihan) dan perbanyak minum air putih.",
    warnings: "Tidak menggantikan obat dari dokter. Penderita diabetes yang memakai obat perlu berhati-hati karena dapat memengaruhi gula darah.",
    photo: { artist: "W.A. Djatmiko (Wie146)", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Syzy_polyan_070404-3396_sbrg.jpg" },
  },
  {
    slug: "serai",
    localName: "Serai",
    commonName: "Sereh",
    latinName: "Cymbopogon citratus",
    issues: ["asam-urat-dan-nyeri-sendi", "batuk-pilek-ispa"],
    shortDescription: "Rumpun beraroma segar yang tumbuh di hampir setiap pekarangan. Dibuat wedang hangat untuk menghangatkan badan saat pegal-linu atau masuk angin.",
    partsUsed: "Batang",
    preparation: "Batang serai dicuci lalu dimemarkan.\nDirebus bersama jahe bila suka, lalu diminum hangat.",
    usageNotes: "Cocok sebagai minuman hangat lansia di musim hujan.",
    warnings: "Ibu hamil sebaiknya membatasi dan berkonsultasi dulu dengan bidan. Nyeri sendi yang disertai bengkak dan panas perlu diperiksakan.",
    photo: { artist: "Raffi Kojian", license: "CC BY-SA 3.0", page: "https://commons.wikimedia.org/wiki/File:Gardenology.org-IMG_2892_rbgs11jan.jpg" },
  },
  {
    slug: "jahe",
    localName: "Jahe",
    latinName: "Zingiber officinale",
    issues: ["batuk-pilek-ispa", "maag-dan-pencernaan"],
    shortDescription: "Rimpang hangat yang paling dikenal di dapur. Wedang jahe dipakai turun-temurun untuk meredakan masuk angin, batuk ringan, dan mual.",
    partsUsed: "Rimpang",
    preparation: "Rimpang dicuci dan dimemarkan atau diiris.\nDirebus dengan air, lalu diminum hangat; boleh ditambah gula aren atau madu (bukan untuk bayi).",
    usageNotes: "Batuk pada anak yang disertai napas cepat atau sesak harus segera dibawa ke Puskesmas.",
    warnings:
      "Penderita maag berat sebaiknya tidak minum saat perut kosong. Orang yang memakai obat pengencer darah perlu berkonsultasi dulu. Madu tidak untuk bayi di bawah 1 tahun.",
    photo: { artist: "Ris00l may00", license: "CC BY 4.0", page: "https://commons.wikimedia.org/wiki/File:Jahe_(Rempah).jpg" },
  },
  {
    slug: "kencur",
    localName: "Kencur",
    latinName: "Kaempferia galanga",
    issues: ["batuk-pilek-ispa", "asam-urat-dan-nyeri-sendi"],
    shortDescription: "Rimpang kecil beraroma khas, bahan utama jamu beras kencur yang diminum untuk pegal-pegal dan batuk ringan.",
    partsUsed: "Rimpang",
    preparation: "Kencur dicuci bersih dan diparut, atau ditumbuk bersama beras yang sudah direndam.\nDiberi air matang, diperas, dan disaring.",
    usageNotes: "Jamu beras kencur sebaiknya dibuat segar dan habis di hari yang sama.",
    warnings: "Gunakan air matang dan peralatan bersih. Hentikan bila muncul keluhan perut. Konsultasikan pemberian untuk anak kecil dan ibu hamil.",
    photo: { artist: "Candramawa99", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Kencur_(Rempah).jpg" },
  },
  {
    slug: "jeruk-nipis",
    localName: "Jeruk Nipis",
    latinName: "Citrus × aurantiifolia",
    issues: ["batuk-pilek-ispa"],
    shortDescription: "Buah asam kaya vitamin C. Perasannya dicampur kecap manis atau madu sebagai ramuan rumahan untuk batuk ringan.",
    partsUsed: "Buah (air perasan)",
    preparation: "Buah dicuci lalu diperas.\nAir perasan dicampur madu atau kecap manis, atau diseduh air hangat.",
    usageNotes: "Perbanyak minum air putih dan istirahat saat batuk-pilek.",
    warnings:
      "Madu tidak boleh diberikan pada bayi di bawah 1 tahun. Penderita maag sebaiknya tidak meminumnya saat perut kosong. Batuk lebih dari 2 minggu harus diperiksakan (kemungkinan TBC).",
    photo: { artist: "Dinesh Valke", license: "CC BY-SA 2.0", page: "https://commons.wikimedia.org/wiki/File:Citrus_%C3%97_aurantiifolia_(Christm.)_Swingle_(51906868474).jpg" },
  },
  {
    slug: "jambu-biji",
    localName: "Jambu Biji",
    commonName: "Daun jambu biji",
    latinName: "Psidium guajava",
    issues: ["diare"],
    shortDescription: "Pohon buah pekarangan. Pucuk daunnya dikenal turun-temurun sebagai ramuan pendamping saat diare ringan, sedangkan buahnya kaya vitamin C.",
    partsUsed: "Pucuk daun, buah",
    preparation: "Pucuk daun muda dicuci bersih.\nDirebus dengan air, disaring, lalu diminum hangat.",
    usageNotes: "Pertolongan utama diare adalah oralit dan cairan yang cukup; untuk anak ditambah zinc dari Puskesmas dan ASI tetap diberikan.",
    warnings:
      "Segera ke Puskesmas bila diare disertai darah, demam tinggi, muntah terus, anak lemas atau malas minum, mata cekung, atau tidak kencing. Jangan diberikan pada bayi tanpa saran tenaga kesehatan.",
    photo: { artist: "tidak dicantumkan", license: "CC BY-SA 3.0", page: "https://commons.wikimedia.org/wiki/File:Psidium_guajava_fruit.jpg" },
  },
  {
    slug: "kunyit",
    localName: "Kunyit",
    latinName: "Curcuma longa",
    issues: ["maag-dan-pencernaan", "luka-ringan-dan-kulit"],
    shortDescription: "Rimpang kuning bumbu dapur, bahan jamu kunyit asam yang diminum untuk menjaga pencernaan dan kebugaran.",
    partsUsed: "Rimpang",
    preparation: "Rimpang dicuci, diparut atau diiris.\nDirebus dengan air dan sedikit asam jawa, lalu disaring dan diminum.",
    usageNotes: "Diminum setelah makan bagi yang lambungnya sensitif.",
    warnings: "Penderita batu empedu, ibu hamil, dan orang yang memakai obat pengencer darah perlu berkonsultasi dulu. Maag yang disertai muntah darah atau BAB hitam harus segera ke Puskesmas.",
    photo: { artist: "Simon A. Eugster", license: "CC BY-SA 3.0", page: "https://commons.wikimedia.org/wiki/File:Curcuma_longa_roots.jpg" },
  },
  {
    slug: "lidah-buaya",
    localName: "Lidah Buaya",
    latinName: "Aloe vera",
    issues: ["luka-ringan-dan-kulit"],
    shortDescription: "Tanaman berdaun tebal berlendir yang mudah tumbuh di pot. Gelnya dipakai di luar tubuh untuk menyejukkan kulit dan luka bakar ringan.",
    partsUsed: "Gel daun (untuk pemakaian luar)",
    preparation: "Daun dicuci, dibelah, dan diambil gel beningnya.\nDioleskan tipis pada kulit setelah luka didinginkan dengan air mengalir.",
    usageNotes: "Hanya untuk luka bakar ringan (kulit merah tanpa lepuh luas).",
    warnings:
      "Jangan dioleskan pada luka terbuka yang dalam atau luka bakar luas. Getah kuning di bawah kulit daun dapat mengiritasi dan tidak untuk diminum. Hentikan bila kulit gatal atau kemerahan.",
    photo: { artist: "MidgleyDJ (kolase)", license: "CC BY-SA 3.0", page: "https://commons.wikimedia.org/wiki/File:Aloe_vera_flower_inset.png" },
  },
  {
    slug: "sirih",
    localName: "Sirih",
    commonName: "Daun sirih",
    latinName: "Piper betle",
    issues: ["luka-ringan-dan-kulit"],
    shortDescription: "Tanaman merambat yang daunnya dipakai sebagai air rebusan untuk membersihkan kulit dan berkumur menjaga kebersihan mulut.",
    partsUsed: "Daun",
    preparation: "Daun dicuci bersih lalu direbus.\nSetelah dingin, air rebusan dipakai untuk membasuh kulit atau berkumur (tidak ditelan).",
    usageNotes: "Untuk pemakaian luar dan berkumur.",
    warnings: "Jangan diminum. Hentikan bila kulit iritasi. Luka yang bernanah, bengkak, atau tidak kunjung sembuh harus diperiksakan.",
    photo: { artist: "tidak dicantumkan", license: "Public domain", page: "https://commons.wikimedia.org/wiki/File:Piper_betle_plant.jpg" },
  },
  {
    slug: "pare",
    localName: "Pare",
    latinName: "Momordica charantia",
    issues: ["kencing-manis-diabetes"],
    shortDescription: "Sayuran buah pahit yang dikenal masyarakat sebagai bagian menu penderita kencing manis.",
    partsUsed: "Buah",
    preparation: "Buah dibelah, dibuang bijinya, lalu diiris.\nDirebus sebentar untuk mengurangi pahit, kemudian ditumis atau dimasak sayur.",
    usageNotes: "Dikonsumsi sebagai lauk sayur dalam menu rendah gula.",
    warnings:
      "Bila sedang memakai obat diabetes, gula darah bisa turun terlalu rendah (lemas, gemetar, keringat dingin); konsultasikan dulu. Tidak dianjurkan untuk ibu hamil.",
    photo: { artist: "amantedarmanin", license: "CC BY 4.0", page: "https://commons.wikimedia.org/wiki/File:Momordica_charantia_charantia_-_amantedarmanin_-_133139850.jpeg" },
  },
  {
    slug: "bawang-putih",
    localName: "Bawang Putih",
    latinName: "Allium sativum",
    issues: ["kolesterol-tinggi", "darah-tinggi-lansia"],
    shortDescription: "Bumbu dapur yang dikenal dalam pengetahuan masyarakat untuk membantu menjaga kolesterol dan tekanan darah.",
    partsUsed: "Umbi (siung)",
    preparation: "Siung dikupas.\nDimakan bersama makanan atau dimasak sebagai bumbu.",
    usageNotes: "Tetap batasi gorengan dan makanan berlemak serta rutin berolahraga.",
    warnings:
      "Dapat memperkuat efek obat pengencer darah. Hentikan konsumsi berlebihan beberapa hari sebelum operasi atau cabut gigi. Dapat mengiritasi lambung bila dimakan mentah saat perut kosong.",
    photo: { artist: "Donovan Govan", license: "CC BY-SA 3.0", page: "https://commons.wikimedia.org/wiki/File:Garlic.jpg" },
  },
];

const PLANT_SOURCE =
  "Pengetahuan umum tanaman obat keluarga (TOGA) yang dirangkum tim KKN; rujukan pembanding: Formularium Ramuan Obat Tradisional Indonesia (Kemenkes RI). " +
  "Perlu dikonfirmasi tenaga kesehatan Puskesmas/bidan desa sebelum diterbitkan.";

/* ───────────── Panduan evakuasi bencana ───────────── */

const CONTACTS = [
  { name: "Nomor Darurat Nasional", phone: "112", note: "Gratis, untuk semua keadaan darurat" },
  { name: "Ambulans / Gawat Darurat (PSC)", phone: "119", note: "Pertolongan medis darurat" },
  { name: "Pemadam Kebakaran", phone: "113", note: "Kebakaran dan penyelamatan" },
  { name: "Polisi", phone: "110", note: "Keamanan dan ketertiban" },
  { name: "Basarnas (Pencarian dan Pertolongan)", phone: "115", note: "Korban hilang, terjebak, atau tertimbun" },
];

const POINTS = [
  {
    name: "Halaman Kantor Desa Setiawaras",
    description: "Titik kumpul utama dan posko informasi desa.",
    address: "Kantor Desa Setiawaras",
    capacityNote: "Kapasitas perlu dipastikan perangkat desa",
  },
  {
    name: "Lapangan terbuka di tiap dusun",
    description: "Titik kumpul sementara terdekat; pilih tanah lapang yang jauh dari tebing, sungai, tiang listrik, dan bangunan tinggi.",
    address: "Ditetapkan oleh kepala dusun masing-masing",
    capacityNote: null,
  },
];

const GUIDES: {
  slug: string;
  hazardType: string;
  title: string;
  summary: string;
  before: string[];
  during: string[];
  after: string[];
  route: string;
}[] = [
  {
    slug: "gempa-bumi",
    hazardType: "Gempa Bumi",
    title: "Kesiapsiagaan Gempa Bumi",
    summary: "Langkah melindungi diri dan keluarga sebelum, saat, dan sesudah gempa bumi, serta arah menuju titik kumpul.",
    before: [
      "Kenali tempat berlindung yang kokoh di rumah, seperti kolong meja yang kuat.",
      "Ikat lemari dan rak tinggi ke dinding; jangan menaruh benda berat di atas tempat tidur.",
      "Siapkan tas siaga: air minum, makanan kering, senter, obat pribadi, peluit, dan salinan dokumen penting.",
      "Sepakati titik kumpul dan cara saling menghubungi dengan seluruh anggota keluarga.",
    ],
    during: [
      "Merunduk, berlindung di bawah meja yang kokoh, dan berpegangan sampai guncangan berhenti.",
      "Lindungi kepala dan leher dengan tangan atau bantal.",
      "Jauhi kaca, jendela, lemari, dan benda yang bisa jatuh.",
      "Jika di luar rumah, menuju tanah lapang dan jauhi bangunan, pohon, tiang listrik, serta tebing.",
      "Jangan berlari keluar saat guncangan masih kuat.",
    ],
    after: [
      "Keluar dengan tenang menuju titik kumpul; gunakan alas kaki.",
      "Waspadai gempa susulan dan jangan masuk ke bangunan yang retak.",
      "Periksa anggota keluarga dan tetangga, utamakan lansia, anak, dan penyandang disabilitas.",
      "Matikan aliran listrik dan gas bila aman dilakukan.",
      "Ikuti informasi resmi dari BMKG, BPBD, dan perangkat desa; jangan menyebarkan kabar bohong.",
    ],
    route:
      "Dari rumah, menuju tanah lapang terdekat yang jauh dari bangunan bertingkat, tebing, dan tiang listrik, lalu berkumpul di halaman Kantor Desa untuk pendataan. Jalur rinci per dusun ditetapkan bersama kepala dusun.",
  },
  {
    slug: "tanah-longsor",
    hazardType: "Tanah Longsor",
    title: "Kesiapsiagaan Tanah Longsor",
    summary: "Mengenali tanda-tanda longsor di lereng dan tebing, serta langkah menyelamatkan diri terutama saat hujan deras berhari-hari.",
    before: [
      "Kenali tanda bahaya: retakan baru di tanah atau dinding, pohon dan tiang miring, mata air baru keruh, atau suara gemuruh dari lereng.",
      "Jangan menebang pohon di lereng dan jangan membuat kolam di atas tebing.",
      "Buat saluran air agar air hujan tidak meresap ke lereng.",
      "Saat hujan deras lebih dari 2 jam, bersiap mengungsi bila rumah dekat tebing.",
    ],
    during: [
      "Segera menjauh dari arah luncuran tanah, bergerak ke samping, bukan ke bawah lereng.",
      "Beri tanda bahaya kepada tetangga dengan kentongan atau peluit.",
      "Jangan kembali untuk mengambil barang.",
    ],
    after: [
      "Jauhi lokasi longsor karena longsor susulan bisa terjadi.",
      "Laporkan warga yang hilang atau tertimbun kepada petugas; jangan menggali sendiri tanpa arahan.",
      "Kembali ke rumah hanya setelah dinyatakan aman oleh petugas.",
    ],
    route:
      "Menjauh dari tebing dan alur sungai ke arah tanah datar yang stabil, lalu menuju titik kumpul dusun. Hindari jalan di kaki tebing selama dan sesudah hujan deras.",
  },
  {
    slug: "banjir",
    hazardType: "Banjir",
    title: "Kesiapsiagaan Banjir",
    summary: "Langkah menghadapi banjir dan banjir bandang dari sungai, termasuk kapan harus mengungsi.",
    before: [
      "Bersihkan selokan dan jangan membuang sampah ke sungai.",
      "Simpan dokumen penting di wadah kedap air dan di tempat tinggi.",
      "Pantau hujan di daerah hulu; air sungai yang tiba-tiba keruh dan naik cepat adalah tanda bahaya.",
      "Siapkan tas siaga dan ketahui jalan ke tempat yang lebih tinggi.",
    ],
    during: [
      "Matikan listrik dari meteran bila air mulai masuk rumah.",
      "Segera mengungsi ke tempat tinggi; dahulukan lansia, anak, ibu hamil, dan penyandang disabilitas.",
      "Jangan berjalan atau berkendara menerobos arus; air setinggi lutut pun bisa menghanyutkan.",
      "Jauhi sungai, jembatan, dan kabel listrik yang terendam.",
    ],
    after: [
      "Kembali ke rumah setelah dinyatakan aman.",
      "Bersihkan rumah dengan sarung tangan dan sepatu bot; waspadai hewan berbisa.",
      "Rebus air minum hingga mendidih dan waspadai diare, demam, dan penyakit kulit.",
      "Periksa instalasi listrik sebelum dinyalakan kembali.",
    ],
    route: "Bergerak menjauhi sungai menuju tempat yang lebih tinggi, lalu ke titik kumpul. Jangan menyeberang jembatan saat arus deras.",
  },
  {
    slug: "angin-kencang",
    hazardType: "Angin Kencang",
    title: "Kesiapsiagaan Angin Kencang & Cuaca Ekstrem",
    summary: "Langkah aman menghadapi angin kencang, puting beliung, dan hujan badai yang sering terjadi di peralihan musim.",
    before: [
      "Pangkas dahan pohon yang menjulur ke atap rumah atau kabel listrik.",
      "Periksa dan perkuat atap, genteng, dan seng yang longgar.",
      "Pantau peringatan cuaca dari BMKG.",
    ],
    during: [
      "Tetap di dalam bangunan yang kokoh dan jauhi jendela.",
      "Bila di luar, jauhi pohon besar, baliho, dan tiang listrik.",
      "Jangan berteduh di bawah pohon saat petir.",
    ],
    after: [
      "Waspadai pohon tumbang dan kabel listrik putus; laporkan ke petugas dan PLN.",
      "Bantu tetangga yang rumahnya rusak bersama perangkat desa.",
      "Dokumentasikan kerusakan untuk pendataan desa.",
    ],
    route: "Berlindung di bangunan permanen terdekat. Setelah angin reda, laporkan kerusakan ke ketua RT atau kepala dusun.",
  },
  {
    slug: "kebakaran",
    hazardType: "Kebakaran",
    title: "Kesiapsiagaan Kebakaran Rumah & Lahan",
    summary: "Mencegah dan menghadapi kebakaran rumah, dapur, dan lahan, termasuk kebocoran gas elpiji.",
    before: [
      "Periksa selang dan regulator gas elpiji secara berkala.",
      "Jangan menumpuk colokan listrik dan ganti kabel yang terkelupas.",
      "Jangan membakar sampah atau lahan saat kemarau dan angin kencang.",
      "Siapkan karung basah, ember berisi air, atau APAR di dapur.",
    ],
    during: [
      "Teriakkan peringatan dan keluarkan semua penghuni rumah.",
      "Bila gas bocor: jangan menyalakan api atau saklar listrik, buka pintu dan jendela, cabut regulator.",
      "Tutup api kecil di kompor dengan karung basah; jangan menyiram minyak panas dengan air.",
      "Bila asap tebal, merangkak rendah sambil menutup hidung dengan kain basah.",
      "Segera hubungi Pemadam Kebakaran 113.",
    ],
    after: [
      "Jangan masuk kembali ke bangunan yang terbakar sebelum dinyatakan aman.",
      "Bawa korban luka bakar atau sesak napas ke Puskesmas.",
      "Laporkan kejadian ke perangkat desa untuk bantuan dan pendataan.",
    ],
    route: "Keluar melalui pintu terdekat yang tidak berasap, menuju halaman atau jalan yang lapang, lalu berkumpul di titik kumpul dusun.",
  },
];

/* ───────────── Eksekusi ───────────── */

async function main() {
  const admin = await prisma.adminUser.findFirst({ where: { role: "SUPERADMIN" }, orderBy: { createdAt: "asc" }, select: { id: true } });

  // 1. Keluhan umum
  const issueIds = new Map<string, string>();
  for (const i of ISSUES) {
    const row = await prisma.healthIssue.upsert({
      where: { slug: i.slug },
      update: {},
      create: { slug: i.slug, name: i.name, description: i.description, status: "PUBLISHED" },
    });
    issueIds.set(i.slug, row.id);
  }
  console.log(`✓ ${ISSUES.length} keluhan umum siap.`);

  // 2. Tanaman obat
  let plantsDone = 0;
  let plantsSkipped = 0;
  for (const p of PLANTS) {
    const existing = await prisma.medicinalPlant.findUnique({ where: { slug: p.slug }, select: { id: true, status: true, verifiedBy: true } });
    if (existing && (existing.status !== "DRAFT" || existing.verifiedBy)) {
      plantsSkipped++;
      continue;
    }
    const data = {
      localName: p.localName,
      commonName: p.commonName ?? null,
      latinName: p.latinName,
      shortDescription: p.shortDescription,
      partsUsed: p.partsUsed,
      preparation: p.preparation,
      usageNotes: p.usageNotes,
      warnings: p.warnings,
      sourceNote: `${PLANT_SOURCE}\nFoto: ${p.photo.artist}, ${p.photo.license}, via Wikimedia Commons (${p.photo.page}).`,
      coverImage: `/images/tanaman-${p.slug}.webp`,
      coverAlt: `Foto ${p.localName} (${p.latinName})`,
    };
    const plant = existing
      ? await prisma.medicinalPlant.update({ where: { id: existing.id }, data })
      : await prisma.medicinalPlant.create({ data: { ...data, slug: p.slug, status: "DRAFT", createdById: admin?.id ?? null } });
    await prisma.medicinalPlantHealthIssue.deleteMany({ where: { plantId: plant.id } });
    await prisma.medicinalPlantHealthIssue.createMany({
      data: p.issues.map((slug) => ({ plantId: plant.id, healthIssueId: issueIds.get(slug)! })),
    });
    plantsDone++;
  }
  console.log(`✓ ${plantsDone} tanaman obat diisi sebagai DRAFT${plantsSkipped ? `, ${plantsSkipped} dilewati (sudah diverifikasi/terbit)` : ""}.`);

  // 3. Panduan evakuasi
  let guidesDone = 0;
  let guidesSkipped = 0;
  for (const [order, g] of GUIDES.entries()) {
    const existing = await prisma.disasterGuide.findUnique({ where: { slug: g.slug }, select: { id: true, status: true, verifiedBy: true } });
    if (existing && (existing.status !== "DRAFT" || existing.verifiedBy)) {
      guidesSkipped++;
      continue;
    }
    const data = {
      hazardType: g.hazardType,
      title: g.title,
      summary: g.summary,
      beforeSteps: g.before,
      duringSteps: g.during,
      afterSteps: g.after,
      routeDescription: g.route,
      emergencyContacts: CONTACTS,
      displayOrder: order,
    };
    const guide = existing
      ? await prisma.disasterGuide.update({ where: { id: existing.id }, data })
      : await prisma.disasterGuide.create({ data: { ...data, slug: g.slug, status: "DRAFT", createdById: admin?.id ?? null } });
    await prisma.assemblyPoint.deleteMany({ where: { guideId: guide.id } });
    await prisma.assemblyPoint.createMany({
      data: POINTS.map((pt, i) => ({ ...pt, guideId: guide.id, displayOrder: i })),
    });
    guidesDone++;
  }
  console.log(`✓ ${guidesDone} panduan evakuasi diisi sebagai DRAFT${guidesSkipped ? `, ${guidesSkipped} dilewati (sudah diverifikasi/terbit)` : ""}.`);
  if (process.argv.includes("--terbitkan")) {
    const plants = await prisma.medicinalPlant.updateMany({ where: { slug: { in: PLANTS.map((p) => p.slug) }, status: "DRAFT" }, data: { status: "PUBLISHED" } });
    const guides = await prisma.disasterGuide.updateMany({ where: { slug: { in: GUIDES.map((g) => g.slug) }, status: "DRAFT" }, data: { status: "PUBLISHED" } });
    console.log(`✓ Diterbitkan: ${plants.count} tanaman obat, ${guides.count} panduan evakuasi (berlabel "belum diverifikasi").`);
    console.log("  Halaman publik diperbarui dalam ±5 menit (cache halaman).");
  }
  console.log(
    "\nLangkah berikutnya di admin: buka tiap entri, isi nama peninjau + tanggal (tanaman obat: tenaga kesehatan; evakuasi: perangkat desa/BPBD),\n" +
      "lengkapi nomor BPBD kabupaten, kepala desa, dan tautan Google Maps titik kumpul, lalu klik Terbitkan.",
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
