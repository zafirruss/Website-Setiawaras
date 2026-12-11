# Progres Fitur Laporan Dusun

Acuan: `PROMPT_Fitur_Laporan_Dusun.md`. Berkas ini diperbarui di akhir setiap fase.

## Status fase

- [x] Fase 1: peran dan akun
- [x] Fase 2: master data (Dusun, Indikator)
- [x] Fase 3: laporan mingguan
- [x] Fase 4: statistik dan dashboard publik real-time
- [x] Fase 5: struktur pemerintahan
- [x] Fase 6: rekap, ekspor CSV, koreksi penduduk, data contoh, tes, dokumentasi

## Langkah database (belum dijalankan, menunggu konfirmasi)

1. Cek akun (baca saja) sudah dijalankan: 2 akun, keduanya SUPERADMIN, aktif. Tidak ada akun ADMIN/EDITOR.
2. Tahap A `prisma db push`: skema sudah ditulis (enum Role berisi nilai lama + baru, semua model/kolom baru).
3. `scripts/migrate-roles.ts`
4. Tahap B: hapus ADMIN/EDITOR dari enum, lalu `prisma db push`.

## Keputusan desain

- Seluruh skema (Dusun, Indicator, WeeklyReport, dst.) ditulis di Fase 1 agar cukup satu kali `db push` Tahap A.
- `src/lib/permissions.ts`: `can(role, capability)` adalah satu-satunya sumber aturan. Peran lama dipetakan lewat
  `normalizeRole()` (ADMIN → OPERATOR_DESA, EDITOR → PERANGKAT_DESA) agar akun lama tetap jalan selama migrasi.
- `requireUser(capability?)` sekaligus memaksa ke `/admin/ganti-password` bila `mustChangePassword`.
  Halaman ganti password berada di luar layout panel agar tidak terjadi pengalihan berulang.
- Aturan akses laporan berupa fungsi murni di `src/lib/report-access.ts`; dusun Kepala Dusun selalu diambil dari sesi.
- Perangkat Desa boleh melihat rekap (baca saja) tetapi tidak boleh ekspor CSV.
- Unggah berkas (`/api/upload`) hanya untuk peran yang boleh mengedit konten atau struktur (Kepala Dusun tidak).
- Indikator bawaan didefinisikan di `src/lib/indicators.ts` (dipakai seed dan rumus statistik). Seed hanya membuat
  indikator yang belum ada, jadi perubahan admin tidak ditimpa. Kunci, kelompok, dan jenis indikator bawaan dikunci.
- Indikator yang sudah dipakai laporan tidak bisa dihapus (hanya dinonaktifkan) agar riwayat utuh.
- Data awal penduduk dusun berlaku untuk laporan yang minggunya dimulai pada/sesudah `baselineDate`.
- Alur laporan: `saveReport` (Kepala Dusun, draft/kirim) dan `decideReport` (periksa/kembalikan/setujui/tolak/buka kembali)
  di `src/actions/reports.ts`. Semua transisi memakai `updateMany` bersyarat status agar dua keputusan tidak bertabrakan.
- Operator: "Tandai sudah diperiksa" (opsional) dan "Kembalikan untuk revisi". Kepala Desa/Super Admin: setujui/kembalikan/tolak.
  Persetujuan oleh Super Admin dicatat sebagai "override Super Admin" di riwayat.
- Laporan ditolak juga bisa dibuka kembali (agar minggu itu tetap bisa dilaporkan, karena 1 dusun 1 laporan per minggu).
- Saat dikirim ulang setelah revisi, penanda "sudah diperiksa" direset agar Operator memeriksa lagi.
- "Minggu lalu" = laporan DISETUJUI terakhir dusun itu sebelum minggu laporan. Isian STOCK terisi awal dari laporan tersebut.
- Laporan tidak dapat disetujui bila tidak lolos validasi (wajib, rentang, aturan silang). Anomali hanya peringatan.
- Statistik: `src/lib/stats.ts` (murni) → `src/lib/village-stats.ts` (`unstable_cache`, tag `village-stats`).
  `toPublicStats()` hanya mengeluarkan agregat desa dari indikator `publicVisible`; rincian per dusun tidak ikut.
- `version` statistik = waktu persetujuan/koreksi terakhir + jumlah laporan disetujui + jumlah koreksi, sehingga
  pembukaan kembali (data berkurang) juga mengubah versi dan memicu pembaruan di tab yang terbuka.
- Bila jumlah stunting disamarkan ("< 5"), prevalensi juga hanya ditampilkan sebagai batas atas (mis. "< 2,5%"),
  dan titik tren minggu itu dikosongkan, agar jumlah kasus tidak bisa dihitung balik dari persentase.
- Penduduk hanya dihitung untuk dusun yang punya tanggal data awal; cakupannya ditampilkan.
- Grafik tren: tiga grafik SVG satu seri (tanpa dua sumbu Y), crosshair + tooltip (hover/keyboard), tabel alternatif.
- Struktur: utilitas pohon murni di `src/lib/officials.ts` (cegah siklus, kedalaman maks 6). Di publik, bawahan dari
  jabatan yang belum terbit naik ke leluhur terbit terdekat. Akar selain Kepala Desa tampil sebagai "Lembaga lain".
  Menghapus jabatan (harus diarsipkan dulu) memindahkan bawahannya ke atasan jabatan itu.
- Seed kerangka jabatan hanya bila tabel kosong; jabatan Kepala Dusun ditambahkan untuk dusun yang belum punya.
- Rekap: `/admin/rekap` (bawaan minggu lalu) + `/admin/rekap-csv` (sel CSV dilindungi dari injeksi rumus, BOM UTF-8).
  Perangkat Desa melihat rekap tanpa angka laporan yang belum disetujui dan tanpa tombol ekspor/pengingat.
- Koreksi penduduk tidak boleh bertanggal sebelum data awal dusun atau di masa depan.
- DATA CONTOH: dusun ber-slug `contoh-…`, dihapus dengan `scripts/clear-demo-reports.ts`.
- Tes: 48 tes vitest (`npm test`) lolos.

## Yang tersisa

- [ ] Tahap A `prisma db push` (menunggu konfirmasi pemilik + backup cabang Neon)
- [ ] `npm run migrate:roles`, lalu `npm run db:seed`
- [ ] Tahap B: hapus ADMIN/EDITOR dari enum, `prisma db push` (menunggu konfirmasi)
- [ ] Uji manual di browser setelah database diperbarui (T-19 s.d. T-33)
- [ ] Keputusan klien: daftar dusun resmi & data awal penduduk, susunan SOTK, indikator mana yang tampil publik
