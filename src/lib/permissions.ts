// Hak akses berbasis kemampuan (capability). SATU-SATUNYA sumber aturan otorisasi:
// dipakai di server action, route handler, halaman admin, dan (untuk tampilan) komponen.
// Aman diimpor dari komponen klien (tanpa akses database).

/** Lima peran resmi. */
export const ROLES = ["SUPERADMIN", "KEPALA_DESA", "OPERATOR_DESA", "PERANGKAT_DESA", "KEPALA_DUSUN"] as const;
export type AppRole = (typeof ROLES)[number];

export const ROLE_LABEL: Record<string, string> = {
  SUPERADMIN: "Super Admin",
  KEPALA_DESA: "Kepala Desa",
  OPERATOR_DESA: "Operator Desa",
  PERANGKAT_DESA: "Perangkat Desa",
  KEPALA_DUSUN: "Kepala Dusun",
  // Nilai lama sebelum migrasi peran (Tahap A).
  ADMIN: "Operator Desa (lama)",
  EDITOR: "Perangkat Desa (lama)",
};

export const ROLE_DESCRIPTION: Record<AppRole, string> = {
  SUPERADMIN: "Akses penuh, termasuk membuat akun dan mengatur peran",
  KEPALA_DESA: "Menyetujui laporan dusun dan menerbitkan konten",
  OPERATOR_DESA: "Memeriksa laporan, mengelola master data dan konten",
  PERANGKAT_DESA: "Menyusun konten sebagai draft, melihat laporan yang disetujui",
  KEPALA_DUSUN: "Mengisi dan mengirim laporan mingguan dusunnya sendiri",
};

/** Peran lama dipetakan ke peran baru agar akun lama tetap berfungsi selama masa migrasi. */
export function normalizeRole(role: string): AppRole | null {
  if (role === "ADMIN") return "OPERATOR_DESA";
  if (role === "EDITOR") return "PERANGKAT_DESA";
  return (ROLES as readonly string[]).includes(role) ? (role as AppRole) : null;
}

export type Capability =
  | "users.manage" // membuat akun, mengatur peran, reset password, nonaktifkan
  | "master.manage" // dusun & indikator
  | "data.input" // isi langsung angka tingkat desa (menu "Isi Data Desa")
  | "struktur.manage"
  | "content.edit" // konten website sebagai draft
  | "content.publish" // terbitkan / arsipkan, kelola kategori
  | "content.delete" // hapus permanen konten yang diarsipkan
  | "report.submit" // isi & kirim laporan dusunnya sendiri
  | "report.viewAll" // lihat laporan semua dusun & semua status
  | "report.viewApproved" // lihat laporan berstatus DISETUJUI (baca saja)
  | "report.review" // memeriksa, mengembalikan untuk revisi
  | "report.approve" // menyetujui / menolak (publikasi ke dashboard)
  | "report.reopen" // membuka kembali laporan yang sudah diputuskan
  | "rekap.view"
  | "rekap.export" // ekspor CSV rekap
  | "population.adjust" // koreksi resmi jumlah penduduk
  | "backup.export"
  | "audit.view";

const MATRIX: Record<AppRole, readonly Capability[]> = {
  SUPERADMIN: [
    "users.manage",
    "master.manage",
    "data.input",
    "struktur.manage",
    "content.edit",
    "content.publish",
    "content.delete",
    "report.viewAll",
    "report.viewApproved",
    "report.review",
    "report.approve",
    "report.reopen",
    "rekap.view",
    "rekap.export",
    "population.adjust",
    "backup.export",
    "audit.view",
  ],
  KEPALA_DESA: [
    "data.input",
    "struktur.manage",
    "content.edit",
    "content.publish",
    "content.delete",
    "report.viewAll",
    "report.viewApproved",
    "report.review",
    "report.approve",
    "report.reopen",
    "rekap.view",
    "rekap.export",
    "population.adjust",
    "backup.export",
    "audit.view",
  ],
  OPERATOR_DESA: [
    "master.manage",
    "data.input",
    "struktur.manage",
    "content.edit",
    "content.publish",
    "report.viewAll",
    "report.viewApproved",
    "report.review",
    "rekap.view",
    "rekap.export",
    "backup.export",
    "audit.view",
  ],
  PERANGKAT_DESA: ["content.edit", "report.viewApproved", "rekap.view"],
  KEPALA_DUSUN: ["report.submit"],
};

/** Pemeriksaan pusat: apakah peran ini boleh melakukan kemampuan tersebut? */
export function can(role: string | null | undefined, capability: Capability): boolean {
  const r = role ? normalizeRole(role) : null;
  if (!r) return false;
  return MATRIX[r].includes(capability);
}

/** Halaman tujuan setelah login sesuai peran. */
export function homeFor(role: string): string {
  return normalizeRole(role) === "KEPALA_DUSUN" ? "/admin/laporan" : "/admin";
}
