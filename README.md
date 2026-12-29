# Website Desa Setiawaras (Next.js + Prisma + PostgreSQL)

Implementasi PRD v1.1 "Platform Digitalisasi Informasi dan Potensi Desa Setiawaras".
Tampilan dan warna **sama dengan mockup yang sudah disetujui** (hijau); yang berubah hanya mesin di baliknya:
data sekarang berasal dari database dan dikelola lewat dashboard admin.

## Isi

**Situs publik:** beranda, profil & sejarah, adat/budaya, UMKM, wisata, **tanaman obat** (filter per keluhan umum),
**evakuasi bencana** (langkah sebelum/saat/sesudah, jalur, titik kumpul, kontak darurat, lembar cetak/PDF),
galeri (lightbox), berita, kontak, pencarian langsung, sitemap.xml, robots.txt, metadata SEO.

**Situs publik (baru):** **Data Desa** (`/data-desa`, dashboard angka agregat desa yang diperbarui otomatis),
**Struktur Pemerintahan** (`/struktur-pemerintahan`), menu *Profil Desa* berupa dropdown (Tentang Desa, Sejarah,
Struktur Pemerintahan, Data Desa), ringkasan 4 angka data desa di beranda.

**Dashboard admin (`/admin`):** login aman, ringkasan per peran, **laporan mingguan Kepala Dusun** dengan alur
tinjauan/persetujuan, rekap per dusun + ekspor CSV, koreksi penduduk, master Dusun & Indikator, struktur pemerintahan,
CRUD semua modul konten, status Draft/Diterbitkan/Diarsipkan, pratinjau draft, upload foto langsung ke database (foto ≤15 MB diperkecil otomatis di browser), kategori,
akun pengguna (5 peran, hanya Super Admin), ganti password wajib untuk akun baru, riwayat perubahan, ekspor cadangan JSON.

**Login Perangkat Desa:** tombol **"Login sebagai Perangkat Desa"** di tab *Tentang Desa* pada halaman `/profil`.
Satu halaman login (`/admin/login`) untuk semua peran; Kepala Dusun langsung diarahkan ke Laporan Mingguan.

**Tombol login tersembunyi:** di footer website, klik simbol **©** sebanyak **3 kali cepat** (dalam 1,5 detik)
untuk membuka halaman login admin. Alamat langsungnya juga bisa dibuka: `/admin/login`.
Ini hanya menyembunyikan pintu masuknya; keamanan sebenarnya ada pada login, middleware, dan pengecekan hak akses di server.

## Aturan penting (dari PRD) yang sudah diterapkan di kode

| Aturan | Di mana |
|---|---|
| Konten tanaman obat, evakuasi, dan budaya **tidak bisa diterbitkan** sebelum nama peninjau + tanggal verifikasi terisi (T-16) | `src/lib/publish.ts` (dicek di server) |
| Evakuasi baru boleh terbit bila langkah sebelum/saat/sesudah, ≥1 titik kumpul, ≥1 kontak darurat terisi | `src/lib/publish.ts` |
| Tanaman obat wajib: sumber, peringatan, ≥1 keluhan terkait | `src/lib/publish.ts` |
| Foto galeri wajib konfirmasi izin publikasi | `src/lib/publish.ts` |
| Hak akses berbasis kemampuan lewat satu fungsi `can(role, capability)`; dicek di server pada setiap action/route | `src/lib/permissions.ts`, `src/lib/auth.ts` |
| Perangkat Desa hanya menyimpan draft; terbit/arsip oleh Operator, Kepala Desa, Super Admin; hapus permanen oleh Kepala Desa/Super Admin | `src/actions/content.ts` |
| Bila Perangkat Desa mengubah konten terverifikasi yang sudah terbit, konten kembali jadi draft (verifikasi ulang) | `src/actions/content.ts` |
| Hapus permanen hanya untuk konten yang sudah diarsipkan | `src/actions/content.ts` |
| Kepala Dusun hanya bisa membaca/mengubah laporan dusunnya (dusun diambil dari sesi, bukan form) | `src/lib/report-access.ts`, `src/actions/reports.ts` |
| Laporan hanya angka agregat per dusun per minggu; tidak ada data individu warga | skema `WeeklyReport`/`WeeklyReportValue` |
| Dashboard publik hanya agregat desa dari laporan DISETUJUI, indikator publik, angka sensitif 1–4 → "< 5" | `src/lib/stats.ts` |
| Nomor/WhatsApp/nama pemilik UMKM hanya tampil bila pemilik menyetujui | `DetailView.tsx` + field `contactConsent` |
| Tautan Maps hanya HTTPS dan domain Google Maps; admin wajib mengonfirmasi sudah menguji tautan | `src/lib/utils.ts`, `src/lib/form.ts`, `publish.ts` |
| Validasi server untuk semua input (Zod), teks selalu dirender sebagai teks (anti-XSS) | `src/lib/form.ts` |
| Login: bcrypt, pesan galat generik, kunci 15 menit setelah 5 kali salah, cookie HttpOnly + Secure + SameSite | `src/actions/auth.ts`, `src/lib/auth.ts` |
| Upload: cek tipe berkas lewat magic bytes, batas ukuran 4 MB (batas fungsi Vercel), dimensi gambar dibatasi 2000 px | `src/app/api/upload/route.ts` |
| Data survei penyakit hanya kategori agregat (tidak ada data individu warga) | skema `HealthIssue` + catatan di form |
| Riwayat perubahan (audit log) dan ekspor cadangan | `src/lib/audit.ts`, `/admin/export` |

## Menjalankan di komputer sendiri

Butuh Node.js 20+.

```bash
npm install
cp .env.example .env     # lalu isi nilainya (lihat bagian berikut)
npx prisma db push       # membuat tabel di database
npm run db:seed          # akun Super Admin pertama, indikator bawaan, kerangka struktur (+ contoh bila diminta)
npm run dev              # http://localhost:3000
```

Periksa tipe, tes, dan build sebelum deploy:

```bash
npm run typecheck
npm test                 # tes unit (vitest): minggu ISO, statistik, hak akses, validasi laporan, struktur
npm run build
```

## Menyiapkan layanan pendukung (semua punya paket gratis)

1. **Neon** (neon.tech) → buat project PostgreSQL. Salin dua connection string:
   *pooled* untuk `DATABASE_URL` dan *direct* untuk `DIRECT_URL`.
2. **Foto & PDF** tidak butuh layanan tambahan: berkas disimpan di database Neon dan disajikan lewat `/media/<id>`.
   Foto sampai 15 MB diperkecil otomatis di browser (maks. 2000 px); PDF maksimal 4 MB.
3. **AUTH_SECRET** → buat dengan `openssl rand -base64 48` (minimal 32 karakter).

Isi nilai-nilai itu di `.env` (lokal) dan di Vercel (lihat di bawah). **Jangan commit `.env` ke GitHub.**

## Deploy ke Vercel

1. Siapkan database **sekali saja dari komputer Anda** (mengarah ke database Neon):
   ```bash
   npx prisma db push
   npm run db:seed
   ```
   Isi `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD` (≥12 karakter) di `.env` sebelum seed.
   Isi `SEED_DEMO_CONTENT="true"` bila ingin tampilan tidak kosong saat uji coba (hapus/ganti sebelum peluncuran resmi).
2. Unggah proyek ke repositori GitHub (private disarankan).
3. Di [vercel.com](https://vercel.com) → **Add New → Project** → pilih repositori. Framework otomatis terdeteksi Next.js.
4. Buka **Settings → Environment Variables**, tambahkan:
   `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL` (alamat domain Anda, tanpa `/` di akhir).
5. Klik **Deploy**. Setelah selesai, buka website → buka `/admin/login` → login dengan akun seed.
6. Setelah punya domain sendiri, tambahkan di **Settings → Domains** lalu perbarui `NEXT_PUBLIC_SITE_URL`.

> `SEED_*` hanya dipakai saat menjalankan seed di komputer Anda; tidak perlu dimasukkan ke Vercel.

## Peran akun

Semua akun **dibuat dan diberi peran oleh Super Admin** (menu *Akun Pengguna*). Akun baru wajib mengganti password
saat login pertama (`/admin/ganti-password`); hal yang sama berlaku setelah Super Admin mengatur ulang password.

| Peran | Bisa |
|---|---|
| **Super Admin** | Semua, termasuk membuat akun, mengatur peran, reset password, menonaktifkan akun. Super Admin aktif terakhir tidak bisa diturunkan/dinonaktifkan. Persetujuan laporan oleh Super Admin dicatat sebagai *override*. |
| **Kepala Desa** | Menyetujui/menolak/mengembalikan laporan, membuka kembali laporan, koreksi penduduk, rekap + CSV, struktur, terbit & hapus konten. |
| **Operator Desa** | Memeriksa laporan (tandai diperiksa / kembalikan untuk revisi), master Dusun & Indikator, struktur, rekap + CSV, terbit konten. |
| **Perangkat Desa** | Menyusun konten sebagai draft, melihat laporan yang sudah disetujui dan rekap (baca saja). |
| **Kepala Dusun** | Mengisi & mengirim laporan mingguan dusunnya sendiri. Menu: Ringkasan, Laporan Mingguan, Ganti Password. |

Matriks lengkap ada di `src/lib/permissions.ts` dan diuji di `tests/permissions.test.ts`.

## Laporan mingguan Kepala Dusun

- **Minggu** = ISO week Senin–Minggu, zona waktu Asia/Jakarta. **Batas kirim: Senin 23:59 WIB** setelah minggu berakhir.
  Laporan boleh dibuat untuk minggu berjalan hingga 4 minggu ke belakang (ditandai *terlambat*), tidak untuk minggu depan.
  Satu dusun satu laporan per minggu.
- **Alur:** Draft → *Kirim ke Kepala Desa* (Menunggu tinjauan) → Operator boleh *tandai sudah diperiksa* atau *kembalikan
  untuk revisi* (catatan wajib) → Kepala Desa *Setujui & Publikasikan ke Dashboard*, *Kembalikan untuk revisi*, atau *Tolak*.
  Setelah disetujui laporan terkunci; *Buka kembali* (Kepala Desa/Super Admin, alasan wajib) mengembalikannya ke "Perlu revisi",
  menarik datanya dari dashboard sampai disetujui lagi, dan menaikkan nomor versi. Semua transisi tercatat di riwayat.
- **Formulir** dikelompokkan per kelompok indikator, menampilkan "minggu lalu: N" di samping setiap kolom; nilai kondisi
  (STOCK) terisi awal dari laporan disetujui terakhir. Validasi server: bilangan bulat ≥ 0, batas wajar per indikator,
  kolom wajib terisi (0 sah), aturan silang (stunting/gizi ≤ balita terdata, ibu hamil risiko tinggi ≤ ibu hamil).
  Perubahan > 50% dari minggu lalu ditampilkan sebagai **peringatan anomali** untuk pemeriksa (bukan galat).
- **Lencana** jumlah laporan yang menunggu tindakan tampil di menu; Kepala Dusun melihat kartu "Laporan minggu ini".
- **Rekap Dusun** (`/admin/rekap`): status per dusun, ketepatan waktu, kepatuhan 8 minggu, daftar dusun belum melapor dengan
  tombol pengingat WhatsApp (nomor telepon akun Kepala Dusun), dan **Ekspor CSV**.

## Isi Data Desa (isian langsung)

Menu *Isi Data Desa* (`/admin/isi-data`, untuk Super Admin, Kepala Desa, Operator Desa) adalah cara termudah mengisi angka:
pengguna memilih dulu jenis data (Jumlah Penduduk, Bantuan Sosial & UMKM, Kesehatan, Pendidikan, Lingkungan & Jalan,
Bencana & Keamanan), lalu hanya kolom bagian itu yang tampil (mis. "KK penerima PKH" → ketik `312`). Menyimpan satu bagian
tidak mengubah bagian lain.

- Angka disimpan di tabel `VillageDataValue` (satu angka tingkat desa per indikator) dan **menggantikan** hasil laporan
  mingguan dusun untuk indikator itu di dashboard. Kolom dikosongkan = kembali memakai laporan dusun.
- Jumlah penduduk per dusun yang diubah di sini menjadi data awal dusun per hari ini; mutasi dari laporan berikutnya tetap dihitung.
- Setiap penyimpanan tercatat di riwayat (aksi `DATA_INPUT`) dan langsung memperbarui `/data-desa`.

## Indikator laporan

Indikator bawaan (dibuat oleh seed, menu pengaturannya disembunyikan dari panel; halaman teknisnya tetap di `/admin/indikator`): kependudukan (kelahiran, kematian, pindah masuk/keluar
per jenis kelamin, KK bertambah/berkurang), kesehatan (balita terdata, stunting, gizi kurang/buruk, ibu hamil, ibu hamil
risiko tinggi, kasus baru ISPA/diare/DBD/lainnya, kegiatan posyandu), sosial ekonomi (KK penerima PKH/BPNT/BLT, UMKM),
pendidikan, lingkungan & infrastruktur, kebencanaan & keamanan. Daftar lengkap: `src/lib/indicators.ts`.

- **FLOW** = jumlah kejadian selama minggu itu (dijumlahkan antar minggu). **STOCK** = kondisi per akhir minggu (dipakai nilai terbaru).
- **Jumlah penduduk tidak diketik ulang**: data awal dusun (menu *Dusun*) + Σ(lahir + pindah masuk − meninggal − pindah keluar)
  dari laporan disetujui sejak tanggal data awal + **koreksi resmi** Kepala Desa (menu *Koreksi Penduduk*).
- Kunci dan jenis indikator bawaan dikunci karena dipakai rumus dashboard. Indikator yang sudah dipakai laporan hanya bisa
  dinonaktifkan, tidak dihapus. Tanda *sensitif* membuat total 1–4 tampil "< 5" di publik.

## Dashboard Data Desa (real-time)

- Halaman `/data-desa` dan endpoint `GET /api/data-desa` hanya menampilkan **agregat tingkat desa** dari laporan berstatus
  DISETUJUI pada indikator yang ditandai *tampil publik*. Rincian per dusun hanya ada di rekap internal admin.
- Cara kerja tanpa koneksi permanen (cocok untuk Vercel): `getVillageStats()` di-cache dengan tag `village-stats`.
  Setiap persetujuan, pembukaan kembali, koreksi penduduk, atau perubahan master data memanggil `revalidateTag("village-stats")`
  dan `revalidatePath("/data-desa")`/`("/")`. Endpoint memakai `Cache-Control: s-maxage=15, stale-while-revalidate=30`.
  Komponen `LiveDashboard` memeriksa endpoint **setiap 30 detik hanya saat tab terlihat** dan memperbarui angka bila `version`
  berubah (penanda "Langsung"; bila offline tetap menampilkan data terakhir). Hasilnya, angka baru tampil di tab yang terbuka
  dalam waktu kurang dari satu menit tanpa deploy.
- Penyamaran: indikator sensitif bernilai 1–4 tampil "< 5"; bila jumlah stunting disamarkan, prevalensinya juga hanya
  ditampilkan sebagai batas atas agar tidak bisa dihitung balik.

## Struktur Pemerintahan

Dikelola di `/admin/struktur` (Super Admin, Kepala Desa, Operator): pilih atasan lewat dropdown (siklus ditolak, maksimal 6
tingkat), urutan, status Draft/Terbit/Arsip, foto (tampil hanya bila ada persetujuan), kontak (tampil hanya bila ada
persetujuan), dusun dan akun (opsional) untuk Kepala Dusun. Seed membuat **kerangka jabatan sebagai DRAFT dengan nama
"(belum diisi)"**: Kepala Desa; Sekretaris Desa; Kaur Tata Usaha dan Umum; Kaur Keuangan; Kaur Perencanaan; Kasi
Pemerintahan; Kasi Kesejahteraan; Kasi Pelayanan; Kepala Dusun (satu per dusun).
**Susunan akhir harus disesuaikan dengan Peraturan Desa/SOTK Desa Setiawaras** sebelum diterbitkan.

## Memperbarui database yang sudah berjalan (fitur laporan dusun)

Peran lama (`ADMIN`, `EDITOR`) dipindahkan dengan aman dalam dua tahap. **Buat cabang (branch) Neon sebagai cadangan dulu.**

1. **Tahap A** — skema saat ini berisi peran lama dan baru sekaligus, plus semua tabel baru:
   `npx prisma db push` (tanpa `--accept-data-loss`).
2. `npm run migrate:roles` — `ADMIN → OPERATOR_DESA`, `EDITOR → PERANGKAT_DESA`, akun lama tidak wajib ganti password.
   Aman dijalankan ulang.
3. `npm run db:seed` — indikator bawaan dan kerangka struktur pemerintahan (akun yang sudah ada tidak diubah).
4. **Tahap B** — hapus baris `ADMIN` dan `EDITOR` dari `enum Role` di `prisma/schema.prisma`, lalu `npx prisma db push`
   dan deploy ulang.

## Memasukkan data awal (setelah fitur laporan aktif)

1. Super Admin login → menu **Dusun** → tambah setiap dusun, isi **data awal penduduk** (laki-laki, perempuan, KK) dan tanggalnya.
2. Menu **Akun Pengguna** → buat akun **Kepala Desa**, **Operator Desa**, dan **Kepala Dusun** (pilih dusunnya, isi nomor
   WhatsApp). Tekan *Buat password sementara*, catat, dan sampaikan langsung ke yang bersangkutan.
3. Jalankan `npm run db:seed` sekali lagi agar jabatan Kepala Dusun per dusun ditambahkan ke kerangka struktur, lalu isi
   nama-nama di **Struktur Pemerintahan** dan terbitkan.
4. Periksa daftar **Indikator** (tampil publik, sensitif, batas wajar) bersama Kepala Desa.
5. Kepala Dusun mulai mengirim laporan mingguan; Kepala Desa menyetujui → angka tampil di `/data-desa`.

## DATA CONTOH laporan

Dengan `SEED_DEMO_REPORTS="true"`, seed membuat **3 dusun bernama "Dusun Contoh … (DATA CONTOH)"** dan 8 minggu laporan
berstatus DISETUJUI agar dashboard tampak hidup saat uji/demo. Angkanya rekaan. Hapus sebelum peluncuran:

```bash
npx tsx scripts/clear-demo-reports.ts
```

## Alur kerja konten yang disarankan

1. Super Admin/Operator Desa login → isi **Profil Desa** (hanya data yang sudah dikonfirmasi desa) → atur **Kategori**.
2. Super Admin membuat akun **Perangkat Desa** untuk anggota tim lewat **Akun Pengguna**.
3. Setelah survei: isi **Keluhan Umum** (kategori agregat), lalu **Tanaman Obat** yang dikaitkan ke keluhan tersebut.
4. Isi **Evakuasi Bencana** bersama perangkat desa/BPBD: langkah, titik kumpul (uji tautan Maps), kontak resmi.
5. Peninjau (tenaga kesehatan / BPBD / tokoh) memeriksa → Operator/Kepala Desa mengisi nama peninjau + tanggal → baru boleh **Diterbitkan**.
6. Unduh **cadangan data** berkala dari *Pengaturan & Riwayat*.

## Penyimpangan dari PRD (disengaja, agar Anda tahu)

- **Hosting: Vercel** (permintaan Anda), bukan Railway. Arsitektur tetap satu aplikasi Next.js + PostgreSQL.
- **Autentikasi buatan sendiri** (cookie sesi JWT bertanda tangan lewat `jose` + `bcryptjs`), bukan Auth.js/Better Auth.
  Fiturnya setara untuk kebutuhan ini dan lebih sedikit ketergantungan; bisa diganti nanti bila perlu.
- **`prisma db push`** dipakai untuk membuat tabel awal. Bila ingin riwayat migrasi, jalankan sekali
  `npx prisma migrate dev --name init` di komputer lokal, lalu pakai `prisma migrate deploy` untuk perubahan berikutnya.
- Satu foto utama per konten wisata/UMKM (galeri multi-foto per entri belum ada; galeri umum tersedia).
- Fitur P2 (statistik kunjungan, multi-bahasa, peta interaktif, formulir usulan koreksi) belum dibuat;
  halaman Kontak mengarahkan masukan ke kanal resmi desa.
- Halaman evakuasi menyediakan **lembar cetak** (Simpan sebagai PDF dari peramban) dan, opsional, berkas PDF/gambar unggahan admin.

## Pengujian

`npm run typecheck`, `npm test` (48 tes unit), dan `npm run build` lolos. Pemeriksaan tipe saat build **aktif**
(tidak ada lagi `ignoreBuildErrors`). Skenario T-19 sampai T-33 sebagian besar dicakup tes unit pada aturan murni
(`report-access`, `permissions`, `stats`, `week`, `officials`); uji manual di browser tetap disarankan setelah database
diperbarui (lihat `PROGRESS_FITUR_LAPORAN.md`).

## Struktur singkat

```
prisma/            schema.prisma, seed.ts, seed-reports.ts, demo-data.ts
scripts/           migrate-roles.ts, clear-demo-reports.ts, check-users.ts (baca saja)
tests/             tes unit vitest
src/app/(public)/  halaman publik       src/app/admin/   dashboard admin
src/app/api/       upload, pencarian    src/actions/     server actions (simpan, login, akun)
src/lib/           modules.ts (konfigurasi modul), form.ts (validasi), publish.ts (aturan terbit),
                   auth.ts/jwt.ts, permissions.ts (can()), queries.ts, audit.ts,
                   week.ts, stats.ts, village-stats.ts, report-access.ts, report-validation.ts, indicators.ts, officials.ts
src/components/    komponen publik & admin
```
