# PROMPT UNTUK CLAUDE CODE: Laporan Mingguan Kepala Dusun, Peran Baru, Struktur Pemerintahan, Dashboard Data Desa

Kamu bekerja di proyek **website Desa Setiawaras** (Next.js 15 App Router + TypeScript + Prisma + PostgreSQL/Neon, dideploy di Vercel). Kerjakan SEMUA instruksi di bawah ini secara bertahap sampai selesai. Gunakan Bahasa Indonesia untuk seluruh teks yang tampil ke pengguna.

---

## 0. Aturan main (wajib)

1. **Jangan mengubah warna/tema hijau** yang sudah disetujui klien. Pakai ulang class CSS yang sudah ada di `src/app/globals.css` (button, content-card, admin-panel, status-badge, dst). Tambahkan CSS baru hanya bila perlu, dengan palet yang sama.
2. **Baca dulu sebelum menulis kode.** Pelajari: `README.md`, `prisma/schema.prisma`, `prisma/seed.ts`, `src/lib/modules.ts`, `src/lib/permissions.ts`, `src/lib/auth.ts`, `src/lib/jwt.ts`, `src/middleware.ts`, `src/actions/*.ts`, `src/lib/queries.ts`, `src/lib/site.ts`, `src/components/public/SiteHeader.tsx`, `Footer.tsx`, `ProfilePage.tsx`, `ProfileTabs.tsx`, `src/components/admin/*`, `src/app/admin/(panel)/**`. Ikuti konvensi yang sudah ada: server action selalu `requireUser`, validasi Zod di server, catat `audit()`, panggil `revalidatePath`/`revalidateTag` setelah perubahan.
3. **Kerjakan per fase** (bagian 12). Setelah tiap fase: jalankan `npm run typecheck` dan `npm run build`, perbaiki semua galat, lalu `git commit` dengan pesan jelas (jika folder ini belum repo git, jalankan `git init` terlebih dulu).
4. **Catat progres** di file `PROGRESS_FITUR_LAPORAN.md` (fase selesai, yang tersisa, keputusan desain) supaya pekerjaan bisa dilanjutkan bila sesi terputus.
5. **Berhenti dan minta konfirmasi saya hanya di dua titik:** (a) sebelum menjalankan `prisma db push` ke database nyata, tampilkan ringkasan perubahan skema dan ingatkan saya membuat backup (cabang Neon); (b) sebelum mengubah/menghapus data pengguna yang sudah ada. Jangan pernah memakai `--accept-data-loss` tanpa izin saya. Di luar itu, langsung kerjakan tanpa bertanya.
6. Jangan menyimpan data pribadi individu warga (nama, NIK, alamat, kondisi kesehatan per orang). **Semua data laporan hanya angka agregat per dusun per minggu.**
7. Pemeriksaan tipe saat build saat ini dimatikan (`typescript.ignoreBuildErrors` di `next.config.mjs`). Setelah `npm run typecheck` bersih, **hapus pengecualian itu** agar kesalahan tipe ke depan terdeteksi.

---

## 1. Ringkasan permintaan klien

1. Setiap **Kepala Dusun** mengirim **laporan mingguan** lewat website.
2. Laporan **dikelola/disetujui oleh Kepala Desa** (dibantu Operator Desa untuk pemeriksaan).
3. Begitu disetujui, data terbaru **otomatis tampil (real-time)** di halaman **dashboard data desa** pada website profil: stunting, jumlah warga, dan indikator lain.
4. **Peran akun:** Super Admin, Kepala Desa, Operator Desa, Perangkat Desa, Kepala Dusun. **Semua akun dibuat dan diberi peran oleh Super Admin.**
5. Menu **Profil Desa** mendapat halaman baru **Struktur Pemerintahan Desa** (bagan dari Kepala Desa sampai ke bawahnya).
6. Tambahkan tombol **"Login sebagai Perangkat Desa"** di bagian **Tentang Desa** (tab "Tentang Desa" pada halaman `/profil`).

---

## 2. Peran dan hak akses

Ganti enum `Role` menjadi: `SUPERADMIN`, `KEPALA_DESA`, `OPERATOR_DESA`, `PERANGKAT_DESA`, `KEPALA_DUSUN`.
Hierarki angka lama (`hasRole(role, min)`) tidak lagi cocok. **Refactor `src/lib/permissions.ts` menjadi berbasis kemampuan (capability)**: `can(role, capability)`, lalu perbarui SEMUA pemanggil lama (`requireUser("ADMIN")`, `hasRole`, `canPublish`, `canDelete`, `canManageUsers`, `canExport`, dst). Cari dengan `grep`.

Pemetaan akun lama: `ADMIN` → `OPERATOR_DESA`, `EDITOR` → `PERANGKAT_DESA` (lihat bagian 11 untuk migrasi aman).

| Kemampuan | SUPERADMIN | KEPALA_DESA | OPERATOR_DESA | PERANGKAT_DESA | KEPALA_DUSUN |
|---|---|---|---|---|---|
| Membuat akun, mengatur peran, reset password, nonaktifkan akun | ✔ | – | – | – | – |
| Kelola master Dusun dan Indikator | ✔ | – | ✔ | – | – |
| Kelola struktur pemerintahan | ✔ | ✔ | ✔ | – | – |
| Kelola konten website sebagai draft | ✔ | ✔ | ✔ | ✔ | – |
| Menerbitkan / mengarsipkan konten | ✔ | ✔ | ✔ | – | – |
| Hapus permanen (konten yang sudah diarsipkan) | ✔ | ✔ | – | – | – |
| Isi dan kirim laporan mingguan **dusunnya sendiri** | – | – | – | – | ✔ |
| Lihat laporan semua dusun | ✔ | ✔ | ✔ | hanya yang berstatus DISETUJUI (baca saja) | hanya dusunnya sendiri |
| Memeriksa laporan, mengembalikan untuk revisi | ✔ | ✔ | ✔ | – | – |
| **Menyetujui / menolak laporan (publikasi ke dashboard)** | ✔ (override, tercatat) | ✔ | – | – | – |
| Membuka kembali laporan yang sudah disetujui | ✔ | ✔ | – | – | – |
| Rekap internal per dusun dan ekspor CSV | ✔ | ✔ | ✔ | baca saja | – |
| Ekspor cadangan, riwayat perubahan (audit log) | ✔ | ✔ | ✔ | – | – |

Aturan tambahan:
- Akun **hanya** dibuat oleh Super Admin. Hapus kemampuan lama "Admin membuat Editor".
- Akun `KEPALA_DUSUN` **wajib terhubung ke satu Dusun** (`dusunId`). Semua query dan action laporan untuk peran ini WAJIB dibatasi ke `dusunId` miliknya di sisi server (cegah IDOR). Uji eksplisit.
- Tambahkan di `AdminUser`: `dusunId String?`, `phone String?`, `mustChangePassword Boolean @default(true)`. Akun baru **wajib ganti password saat login pertama** (halaman `/admin/ganti-password`, semua halaman admin lain mengalihkan ke sana selama flag aktif).
- Super Admin tidak boleh menurunkan atau menonaktifkan Super Admin aktif terakhir.
- Menu sidebar admin disaring menurut peran. Kepala Dusun hanya melihat: Ringkasan, Laporan Mingguan, Ganti Password.

---

## 3. Model data (Prisma)

Tambahkan model berikut (sesuaikan gaya penamaan dengan skema yang ada, tambahkan `@@index` seperlunya):

- **Dusun**: `id, name, slug (unique), displayOrder, isActive, rtCount?, rwCount?, baselineMale, baselinePerempuan(=baselineFemale), baselineHouseholds, baselineDate` (data awal jumlah penduduk/KK, diisi sekali oleh Operator/Super Admin), relasi ke user Kepala Dusun dan laporan.
- **Indicator**: `id, key (unique), label, description?, group (enum IndicatorGroup), kind (enum FLOW | STOCK), unit, publicVisible, sensitive, required, minValue, maxValue, sortOrder, isActive, isSystem`.
  - `FLOW` = jumlah kejadian selama minggu itu (lahir, kasus baru, dll). Dijumlahkan antar minggu.
  - `STOCK` = kondisi per akhir minggu (balita stunting saat ini, ibu hamil, dll). Dipakai nilai terbaru yang disetujui.
  - `IndicatorGroup`: `KEPENDUDUKAN, KESEHATAN, SOSIAL_EKONOMI, LINGKUNGAN_INFRASTRUKTUR, KEBENCANAAN_KEAMANAN, PENDIDIKAN`.
- **WeeklyReport**: `id, dusunId, year, week (ISO), weekStart, weekEnd, status (enum ReportStatus: DRAFT, SUBMITTED, NEEDS_REVISION, APPROVED, REJECTED), notes (catatan kendala/usulan, internal), submittedAt, submittedById, reviewedAt, reviewedById, reviewNote, approvedAt, approvedById, decisionNote, version, createdById, createdAt, updatedAt`, dengan **`@@unique([dusunId, year, week])`**.
- **WeeklyReportValue**: `id, reportId, indicatorId, value Int`, `@@unique([reportId, indicatorId])`, `onDelete: Cascade`.
- **PopulationAdjustment** (koreksi resmi oleh Kepala Desa): `id, dusunId, effectiveDate, maleDelta, femaleDelta, householdDelta, reason, createdById, createdAt`.
- **VillageOfficial** (struktur pemerintahan, bagian 7): `id, name, position, parentId (self-relation, onDelete SetNull), displayOrder, photoUrl?, photoAlt?, photoConsent (bool), termStart?, termEnd?, phone?, email?, contactConsent (bool), bio?, dusunId?, userId? (unique), status (Status: DRAFT/PUBLISHED/ARCHIVED), createdAt, updatedAt`.

Perbarui `prisma/seed.ts`: seed **Indicator bawaan** (bagian 4), seed kerangka jabatan struktur pemerintahan sebagai **DRAFT tanpa nama asli** (bagian 7), dan opsi `SEED_DEMO_REPORTS=true` yang membuat 3 dusun contoh + 8 minggu laporan berstatus DISETUJUI agar dashboard tampak hidup saat uji/demo (beri penanda jelas "DATA CONTOH" di seed dan README). Jangan membuat data contoh bila opsi itu tidak aktif.

---

## 4. Indikator laporan (bawaan; bisa diubah Operator/Super Admin lewat halaman Indikator)

Semua nilai bilangan bulat ≥ 0. Kelompokkan form berdasarkan `group`.

**KEPENDUDUKAN (FLOW)**: `lahir_laki`, `lahir_perempuan`, `meninggal_laki`, `meninggal_perempuan`, `pindah_masuk_laki`, `pindah_masuk_perempuan`, `pindah_keluar_laki`, `pindah_keluar_perempuan`, `kk_bertambah`, `kk_berkurang`.
→ **Jumlah penduduk dihitung, bukan diketik ulang tiap minggu:** `baseline dusun + Σ(lahir + pindah_masuk − meninggal − pindah_keluar) dari semua laporan DISETUJUI sejak baselineDate + PopulationAdjustment`. Hal yang sama untuk laki-laki, perempuan, dan KK.

**KESEHATAN**
- STOCK: `balita_terdata`, `balita_stunting`, `balita_gizi_kurang`, `balita_gizi_buruk`, `ibu_hamil`, `ibu_hamil_risiko_tinggi` (KEK/anemia/risti).
- FLOW: `kasus_baru_ispa`, `kasus_baru_diare`, `kasus_baru_dbd`, `kasus_baru_lainnya`, `kegiatan_posyandu`.
- Tandai `sensitive = true` pada `balita_stunting`, `balita_gizi_kurang`, `balita_gizi_buruk`, `ibu_hamil_risiko_tinggi`.

**SOSIAL_EKONOMI**: STOCK `kk_penerima_pkh`, `kk_penerima_bpnt`, `kk_penerima_blt`, `umkm_aktif`; FLOW `umkm_baru`.
**PENDIDIKAN**: STOCK `anak_tidak_bersekolah`.
**LINGKUNGAN_INFRASTRUKTUR**: STOCK `jalan_rusak_titik`, `lampu_jalan_mati`, `air_bersih_bermasalah_titik`, `sampah_liar_titik`; FLOW `kegiatan_gotong_royong`.
**KEBENCANAAN_KEAMANAN**: FLOW `kejadian_bencana`, `warga_terdampak_bencana`, `kejadian_keamanan`.

Aturan validasi silang di server (tampilkan pesan jelas dan tandai field):
- `balita_stunting`, `balita_gizi_kurang`, `balita_gizi_buruk` masing-masing ≤ `balita_terdata`.
- `ibu_hamil_risiko_tinggi` ≤ `ibu_hamil`.
- Batas atas wajar per indikator (`maxValue`) dan peringatan **anomali** (bukan error) bila berubah > 50% dari minggu lalu atau meledak tidak wajar. Anomali ditampilkan sebagai peringatan kepada pemeriksa.
- Laporan hanya boleh dikirim bila semua indikator `required` terisi (angka 0 itu sah; kosong tidak sah).

---

## 5. Alur laporan mingguan

Definisi minggu: **ISO week, Senin–Minggu, zona waktu Asia/Jakarta**. Buat util murni `src/lib/week.ts` (+ tes unit): minggu berjalan, `weekStart/weekEnd`, batas waktu kirim (**Senin 23:59 WIB setelah minggu itu berakhir**), penanda "terlambat".

1. **Kepala Dusun** membuat laporan untuk minggu berjalan atau hingga 4 minggu ke belakang (ditandai terlambat); tidak boleh minggu depan. Satu dusun satu laporan per minggu (tangani balapan lewat constraint unik, tampilkan pesan ramah).
2. Form dikelompokkan per kelompok indikator, input angka, teks bantu, **nilai STOCK terisi awal dari laporan disetujui terakhir** (bisa diubah), dan tampilkan **"minggu lalu: N"** di samping tiap kolom. Tombol **Simpan Draft** dan **Kirim ke Kepala Desa** (dialog konfirmasi). Kolom catatan kendala/usulan (internal, tidak tampil di publik).
3. Status: `DRAFT → SUBMITTED`. Setelah dikirim, Kepala Dusun tidak bisa mengubah, kecuali dikembalikan (`NEEDS_REVISION`).
4. **Operator Desa** memeriksa: boleh **mengembalikan untuk revisi** (catatan wajib) atau menandai sudah diperiksa dan meneruskan. Pemeriksaan Operator bersifat opsional; Kepala Desa boleh langsung memutuskan.
5. **Kepala Desa** memutuskan: **Setujui & Publikasikan ke Dashboard**, **Kembalikan untuk revisi**, atau **Tolak** (catatan wajib untuk dua yang terakhir). Halaman tinjauan menampilkan nilai dibanding minggu lalu, selisih, dan peringatan validasi/anomali.
6. Setelah `APPROVED` laporan terkunci. **Buka kembali** hanya oleh Kepala Desa/Super Admin dengan alasan wajib: status menjadi `NEEDS_REVISION`, dan karena itu otomatis **keluar dari perhitungan dashboard** sampai disetujui lagi. Naikkan `version`.
7. Setiap transisi dicatat di audit log (`REPORT_CREATE/UPDATE/SUBMIT/REVIEW/APPROVE/REJECT/REOPEN`).
8. Notifikasi **dalam aplikasi** (tanpa email): lencana jumlah "menunggu tinjauan/persetujuan" di sidebar dan dashboard admin; untuk Kepala Dusun tampilkan kartu "Laporan minggu ini: belum dibuat/draft/menunggu/perlu revisi" dengan tombol aksi dan sisa waktu.

---

## 6. Dashboard Data Desa publik (real-time)

Halaman baru **`/data-desa`** (menu: Profil Desa → "Data Desa"). Ringkasan singkat 4 angka juga tampil di beranda (hanya bila sudah ada data disetujui) dengan tautan ke `/data-desa`.

Isi (hanya agregat tingkat **desa**, hanya dari laporan `APPROVED` pada indikator `publicVisible`):
- Kartu: jumlah penduduk (laki-laki/perempuan), jumlah KK, **prevalensi stunting** (Σ `balita_stunting` ÷ Σ `balita_terdata`, dalam %), balita terdata, ibu hamil, kasus penyakit 4 minggu terakhir, KK penerima bantuan, kejadian bencana.
- Grafik tren 12 minggu terakhir (stunting, kasus penyakit, penduduk) dengan **SVG ringan buatan sendiri** (hindari pustaka grafik berat, kecuali benar-benar perlu).
- Lencana **"Terakhir diperbarui: [tanggal-jam WIB] · Data minggu ke-X (tanggal–tanggal)"** dan **"Data dari N dari M dusun"** (cakupan).
- Catatan: *"Data agregat dari laporan kepala dusun yang telah disetujui Kepala Desa. Bukan data individu."*
- **Per-dusun TIDAK ditampilkan di publik.** Rincian per dusun hanya di rekap internal admin.
- **Penyamaran angka kecil:** untuk indikator `sensitive`, nilai total 1–4 ditampilkan sebagai "< 5" di publik.

Mekanisme real-time (cocok untuk Vercel serverless, tanpa koneksi permanen):
- Fungsi `getVillageStats()` di `src/lib/stats.ts` (murni, mudah diuji) dibungkus `unstable_cache` dengan tag `village-stats`.
- Saat laporan disetujui/dibuka kembali/koreksi penduduk disimpan: panggil `revalidateTag('village-stats')` dan `revalidatePath('/data-desa')`, `revalidatePath('/')`.
- Endpoint publik `GET /api/data-desa` mengembalikan JSON statistik + `version` (stempel waktu persetujuan terakhir) dengan header `Cache-Control: public, s-maxage=15, stale-while-revalidate=30`.
- Komponen klien `LiveDashboard` menerima data awal dari server, lalu **polling tiap 30 detik hanya saat tab terlihat**, memperbarui angka bila `version` berubah, dengan animasi halus dan penanda "Langsung/Live". Fallback bila offline: tampilkan data terakhir.
- Bila belum ada data disetujui: tampilkan empty state yang ramah.

Aturan hitung (tulis sebagai fungsi murni + tes unit): STOCK = nilai dari laporan APPROVED terbaru per dusun, lalu dijumlahkan antar dusun; FLOW = dijumlahkan pada jendela waktu yang diminta; penduduk = rumus bagian 4. Dusun tanpa laporan disetujui dihitung ke cakupan, bukan dianggap nol.

---

## 7. Struktur Pemerintahan Desa (menu baru di Profil Desa)

- **Publik:** halaman `/struktur-pemerintahan`. Bagan hierarki dari **Kepala Desa** ke bawah (Sekretaris Desa → Kaur/Kasi → Kepala Dusun, dst.) dari tabel `VillageOfficial` (hanya `PUBLISHED`). Kartu: foto (jika `photoConsent`; kalau tidak, avatar inisial), nama, jabatan, periode jabatan; telepon/email hanya bila `contactConsent`. Untuk Kepala Dusun tampilkan nama dusunnya. Node akar lain (mis. BPD) tampil di bawah bagan utama sebagai "Lembaga lain". Desktop: bagan pohon (CSS murni, tanpa pustaka berat); ponsel: daftar bertingkat yang bisa dilipat. Ramah cetak dan teks alternatif foto.
- **Admin:** modul baru `/admin/struktur` (ikuti pola `modules.ts` yang ada bila cocok, atau halaman khusus bila perlu): CRUD, pilih atasan lewat dropdown, **cegah siklus** (atasan tidak boleh keturunan sendiri) dan batasi kedalaman maksimal 6, urutan tampil, status Draft/Terbit/Arsip, unggah foto (pakai komponen upload yang sudah ada). Tampilkan pratinjau pohon bertingkat di daftar admin.
- **Seed kerangka jabatan (DRAFT, nama "(belum diisi)")** mengacu struktur umum pemerintah desa: Kepala Desa; Sekretaris Desa; Kaur Tata Usaha dan Umum; Kaur Keuangan; Kaur Perencanaan; Kasi Pemerintahan; Kasi Kesejahteraan; Kasi Pelayanan; Kepala Dusun (satu per dusun). Beri catatan di README bahwa susunan akhir harus disesuaikan dengan Peraturan Desa/SOTK desa. **Jangan mengarang nama orang.**
- Kepala Dusun pada struktur dapat dihubungkan ke `Dusun` dan (opsional) ke akun pengguna.

---

## 8. Tombol "Login sebagai Perangkat Desa"

- Tambahkan di tab **"Tentang Desa"** pada `/profil` (komponen `ProfileTabs.tsx`), di bawah daftar info, dalam blok kecil bertuliskan misalnya "Perangkat desa atau kepala dusun?" dengan **tombol berlabel persis `Login sebagai Perangkat Desa`** menuju `/admin/login` (gaya `button` yang sudah ada, ikon yang sesuai).
- Halaman login `/admin/login` dipakai untuk **semua peran**. Ubah judul menjadi "Login Perangkat Desa" dan tetap pertahankan alamat langsung serta **pemicu © tersembunyi di footer** yang sudah ada.
- Setelah login, arahkan menurut peran: `KEPALA_DUSUN` → `/admin/laporan`; lainnya → `/admin`. Hormati `next` yang aman seperti sebelumnya, dan paksa ke `/admin/ganti-password` bila `mustChangePassword`.

---

## 9. Halaman dan navigasi baru

**Publik:** `/struktur-pemerintahan`, `/data-desa`, `GET /api/data-desa`. Ubah menu "Profil Desa" di `SiteHeader.tsx` menjadi dropdown berisi: Tentang Desa (`/profil`), Sejarah (`/sejarah`), Struktur Pemerintahan, Data Desa. Perbarui `Footer.tsx`, `sitemap.ts`, dan `src/lib/site.ts` (pageInfo untuk halaman baru).

**Admin (`src/app/admin/(panel)/`):**
- `/admin` dashboard adaptif per peran (Kepala Dusun: kartu laporan minggu ini; Kepala Desa: "menunggu persetujuan (N)"; Operator: "menunggu pemeriksaan (N)" dan dusun yang belum melapor).
- `/admin/laporan` (daftar + filter status/dusun/minggu), `/admin/laporan/baru`, `/admin/laporan/[id]` (isi/lihat/tinjau sesuai peran dan status).
- `/admin/rekap`: tabel per dusun untuk minggu terpilih (status, nilai kunci, ketepatan waktu, kepatuhan), daftar **dusun belum melapor** dengan tombol pengingat `wa.me` (memakai nomor telepon akun Kepala Dusun bila ada), serta **Ekspor CSV**.
- `/admin/dusun`, `/admin/indikator`, `/admin/struktur`, `/admin/users` (diperluas sesuai bagian 2), `/admin/ganti-password`, koreksi penduduk (form `PopulationAdjustment`) untuk Kepala Desa.
- Halaman Akun Pengguna: buat akun (nama, email, peran dari 5 pilihan, dusun wajib untuk Kepala Dusun, telepon, tombol "buat password sementara"), ubah peran, nonaktifkan, reset password; semuanya hanya Super Admin dan tercatat di audit log.

---

## 10. Keamanan dan privasi (periksa satu per satu)

- Otorisasi di server untuk **setiap** server action dan route handler lewat satu fungsi pusat `can()`; middleware hanya lapisan pertama.
- Kepala Dusun: filter `dusunId` dipaksa dari sesi, **bukan** dari input form. Tidak boleh membaca/mengubah laporan dusun lain, mengubah status ke `APPROVED`, atau mengubah laporan yang sudah dikirim.
- Validasi Zod di server untuk semua angka (bilangan bulat, rentang), minggu, dan teks (batasi panjang). Teks dirender sebagai teks biasa.
- Tidak ada data individu. Tampilkan peringatan di form: *"Isi hanya angka total. Jangan menulis nama atau identitas warga di kolom catatan."*
- Audit log untuk semua transisi laporan, perubahan peran, dan koreksi penduduk. Password sementara tidak pernah dicatat di log.
- Endpoint publik `/api/data-desa` hanya mengembalikan agregat desa yang `publicVisible` dan sudah disamarkan.

---

## 11. Migrasi aman (urutan wajib)

Peran lama dipakai oleh akun yang sudah ada. Jangan langsung menghapus nilai enum lama.
1. Periksa dulu isi tabel `AdminUser` (lewat skrip baca saja) dan laporkan ke saya.
2. **Tahap A:** ubah skema agar enum berisi nilai lama DAN baru, tambahkan semua model/kolom baru → minta konfirmasi saya → `prisma db push`.
3. Jalankan skrip satu kali `scripts/migrate-roles.ts` (idempotent): `ADMIN→OPERATOR_DESA`, `EDITOR→PERANGKAT_DESA`, `SUPERADMIN` tetap; isi `mustChangePassword=false` untuk akun lama.
4. **Tahap B:** hapus nilai lama dari enum → konfirmasi → `prisma db push`.
5. Perbarui `prisma/seed.ts`, `.env.example` (opsi `SEED_DEMO_REPORTS`), dan README.

---

## 12. Fase pengerjaan

1. **Peran dan akun:** enum baru, `can()`, refactor semua pemanggil lama, halaman Akun Pengguna (hanya Super Admin), ganti password wajib, login satu pintu + tombol di Tentang Desa, navigasi sidebar per peran.
2. **Master data:** model Dusun dan Indikator, halaman admin, seed indikator.
3. **Laporan mingguan:** `lib/week.ts`, form Kepala Dusun, daftar dan alur tinjauan/persetujuan, audit, lencana notifikasi.
4. **Statistik dan dashboard publik real-time:** `lib/stats.ts`, `/api/data-desa`, `LiveDashboard`, `/data-desa`, ringkasan di beranda, revalidasi.
5. **Struktur Pemerintahan:** model, admin, halaman publik, seed kerangka.
6. **Rekap internal, ekspor CSV, koreksi penduduk, data contoh, tes, dokumentasi.**

---

## 13. Pengujian dan kriteria selesai

Tambahkan `vitest` (devDependency, skrip `npm test`) dan tulis tes untuk fungsi murni: `week.ts`, `stats.ts` (rumus penduduk, STOCK vs FLOW, prevalensi, penyamaran angka kecil), matriks `can()`, dan validasi silang indikator. Lalu pastikan skenario berikut terpenuhi (uji manual atau otomatis bila memungkinkan):

- T-19 Kepala Dusun hanya melihat dan mengubah laporan dusunnya; mengakses URL laporan dusun lain ditolak.
- T-20 Kepala Dusun tidak dapat menyetujui laporan; server menolak walau permintaan dibuat manual.
- T-21 Laporan dobel untuk dusun+minggu yang sama ditolak dengan pesan ramah.
- T-22 Laporan terkunci setelah dikirim; bisa diedit lagi hanya setelah dikembalikan.
- T-23 Operator dapat mengembalikan laporan (catatan wajib) tetapi tidak dapat menyetujui.
- T-24 Kepala Desa menyetujui → angka di `/data-desa` berubah tanpa deploy, dalam waktu singkat (≤ 1 menit pada tab yang terbuka).
- T-25 Membuka kembali laporan menarik datanya dari dashboard sampai disetujui lagi.
- T-26 Perhitungan jumlah penduduk benar (baseline + mutasi disetujui + koreksi).
- T-27 Indikator sensitif dengan total 1–4 tampil "< 5" di publik; rincian per dusun tidak ada di publik.
- T-28 Hanya Super Admin yang dapat membuat akun dan mengubah peran; Super Admin terakhir tidak bisa dinonaktifkan.
- T-29 Akun baru dipaksa ganti password sebelum mengakses halaman admin lain.
- T-30 Tombol "Login sebagai Perangkat Desa" tampil di tab Tentang Desa dan menuju halaman login; pemicu © tersembunyi masih berfungsi.
- T-31 Struktur pemerintahan: siklus atasan ditolak; kontak/foto tersembunyi tanpa persetujuan; tampilan rapi di ponsel.
- T-32 Menu Profil Desa menampilkan Tentang Desa, Sejarah, Struktur Pemerintahan, Data Desa.
- T-33 Sidebar menampilkan menu sesuai peran.
- T-34 `npm run typecheck`, `npm test`, dan `npm run build` semuanya lolos dan pengecualian `ignoreBuildErrors` sudah dihapus.

---

## 14. Keluaran akhir

Setelah semua fase selesai, berikan ringkasan singkat: daftar file yang berubah/baru, perintah yang perlu saya jalankan (`prisma db push`, skrip migrasi peran, seed, variabel lingkungan baru bila ada), langkah memasukkan data awal (buat dusun, isi baseline penduduk, buat akun Kepala Dusun/Kepala Desa/Operator), dan daftar hal yang belum selesai atau perlu keputusan klien. Perbarui `README.md` (peran, alur laporan, indikator, cara membuat akun, cara kerja dashboard real-time) dan `PROGRESS_FITUR_LAPORAN.md`.
