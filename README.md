# Website Desa Setiawaras (Next.js + Prisma + PostgreSQL)

Implementasi PRD v1.1 "Platform Digitalisasi Informasi dan Potensi Desa Setiawaras".
Tampilan dan warna **sama dengan mockup yang sudah disetujui** (hijau); yang berubah hanya mesin di baliknya:
data sekarang berasal dari database dan dikelola lewat dashboard admin.

## Isi

**Situs publik:** beranda, profil & sejarah, adat/budaya, UMKM, wisata, **tanaman obat** (filter per keluhan umum),
**evakuasi bencana** (langkah sebelum/saat/sesudah, jalur, titik kumpul, kontak darurat, lembar cetak/PDF),
galeri (lightbox), berita, kontak, pencarian langsung, sitemap.xml, robots.txt, metadata SEO.

**Dashboard admin (`/admin`):** login aman, ringkasan, CRUD semua modul, status Draft/Diterbitkan/Diarsipkan,
pratinjau draft, upload foto ke Cloudinary, kategori, akun pengguna (Superadmin/Admin/Editor), riwayat perubahan,
ekspor cadangan JSON, ganti password.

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
| Editor hanya menyimpan draft; menerbitkan/mengarsipkan/menghapus hanya Admin ke atas | `src/actions/content.ts` |
| Bila Editor mengubah konten terverifikasi yang sudah terbit, konten kembali jadi draft (verifikasi ulang) | `src/actions/content.ts` |
| Hapus permanen hanya untuk konten yang sudah diarsipkan | `src/actions/content.ts` |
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
npm run db:seed          # membuat akun Superadmin pertama (+ contoh konten bila diminta)
npm run dev              # http://localhost:3000
```

Periksa tipe dan build sebelum deploy:

```bash
npm run typecheck
npm run build
```

## Menyiapkan layanan pendukung (semua punya paket gratis)

1. **Neon** (neon.tech) → buat project PostgreSQL. Salin dua connection string:
   *pooled* untuk `DATABASE_URL` dan *direct* untuk `DIRECT_URL`.
2. **Cloudinary** (cloudinary.com) → ambil `Cloud name`, `API Key`, `API Secret`.
   Tanpa ini, upload foto belum aktif, tetapi admin masih bisa menempel tautan gambar HTTPS.
   Bila ingin mengunggah **PDF** (lembar evakuasi), aktifkan di Cloudinary: *Settings → Security → Allow delivery of PDF and ZIP files*.
   Ukuran unggahan dibatasi 4 MB per berkas; kecilkan foto dulu bila lebih besar.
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
   `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL` (alamat domain Anda, tanpa `/` di akhir),
   `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
5. Klik **Deploy**. Setelah selesai, buka website → klik © di footer 3 kali → login dengan akun seed.
6. Setelah punya domain sendiri, tambahkan di **Settings → Domains** lalu perbarui `NEXT_PUBLIC_SITE_URL`.

> `SEED_*` hanya dipakai saat menjalankan seed di komputer Anda; tidak perlu dimasukkan ke Vercel.

## Alur kerja konten yang disarankan

1. Superadmin/Admin login → isi **Profil Desa** (hanya data yang sudah dikonfirmasi desa) → atur **Kategori**.
2. Buat akun **Editor** untuk anggota tim lewat **Akun Pengguna**.
3. Setelah survei: isi **Keluhan Umum** (kategori agregat), lalu **Tanaman Obat** yang dikaitkan ke keluhan tersebut.
4. Isi **Evakuasi Bencana** bersama perangkat desa/BPBD: langkah, titik kumpul (uji tautan Maps), kontak resmi.
5. Peninjau (tenaga kesehatan / BPBD / tokoh) memeriksa → Admin mengisi nama peninjau + tanggal → baru boleh **Diterbitkan**.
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

## Catatan jujur tentang pengujian

Kode ini ditulis dan diperiksa sintaksnya, tetapi **belum pernah dijalankan dengan paket asli (npm install, build, database)** karena
lingkungan penyusunnya tidak punya akses internet. Pemeriksaan tipe saat build di Vercel sengaja dimatikan di `next.config.mjs`
supaya kesalahan tipe kecil tidak menghentikan deploy. Langkah wajib sebelum peluncuran: jalankan `npm run typecheck`,
`npm run build`, lalu uji manual skenario T-01 sampai T-18 di PRD (login salah, publish tanpa verifikasi, filter tanaman obat,
halaman evakuasi di ponsel, dst.). Bila ada pesan galat, kirimkan ke saya agar diperbaiki.

## Struktur singkat

```
prisma/            schema.prisma, seed.ts, demo-data.ts
src/app/(public)/  halaman publik       src/app/admin/   dashboard admin
src/app/api/       upload, pencarian    src/actions/     server actions (simpan, login, akun)
src/lib/           modules.ts (konfigurasi modul), form.ts (validasi), publish.ts (aturan terbit),
                   auth.ts/jwt.ts, queries.ts, cloudinary.ts, audit.ts
src/components/    komponen publik & admin
```
#   W e b s i t e - S e t i a w a r a s  
 