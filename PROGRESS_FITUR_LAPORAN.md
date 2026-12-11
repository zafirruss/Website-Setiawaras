# Progres Fitur Laporan Dusun

Acuan: `PROMPT_Fitur_Laporan_Dusun.md`. Berkas ini diperbarui di akhir setiap fase.

## Status fase

- [x] Fase 1: peran dan akun
- [x] Fase 2: master data (Dusun, Indikator)
- [ ] Fase 3: laporan mingguan
- [ ] Fase 4: statistik dan dashboard publik real-time
- [ ] Fase 5: struktur pemerintahan
- [ ] Fase 6: rekap, ekspor CSV, koreksi penduduk, data contoh, tes, dokumentasi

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
