import type { ModuleConfig } from "@/lib/modules";

/**
 * Aturan "data yang belum diverifikasi jangan diterbitkan" (PRD 9.2, 12.3, T-16).
 * Mengembalikan pesan galat bila konten belum layak terbit, atau null bila boleh.
 */
export function checkPublishable(mod: ModuleConfig, data: Record<string, any>): string | null {
  if (mod.requiresVerification && (!data.verifiedBy || !data.verifiedAt)) {
    return "Konten ini belum boleh diterbitkan: nama peninjau dan tanggal verifikasi wajib diisi terlebih dahulu.";
  }
  switch (mod.key) {
    case "budaya":
      if (!data.sourceNote) return "Sumber/narasumber wajib diisi sebelum entri budaya diterbitkan.";
      break;
    case "tanaman-obat":
      if (!data.sourceNote) return "Sumber informasi/narasumber wajib diisi sebelum tanaman obat diterbitkan.";
      if (!data.warnings) return "Peringatan/kontraindikasi wajib diisi sebelum tanaman obat diterbitkan.";
      if (!data.healthIssueIds?.length) return "Pilih minimal satu keluhan umum terkait sebelum tanaman obat diterbitkan.";
      break;
    case "evakuasi":
      if (!data.beforeSteps?.length || !data.duringSteps?.length || !data.afterSteps?.length) {
        return "Langkah sebelum, saat, dan sesudah bencana wajib diisi sebelum panduan diterbitkan.";
      }
      if (!data.assemblyPoints?.length) return "Minimal satu titik kumpul wajib diisi sebelum panduan diterbitkan.";
      if (!data.emergencyContacts?.length) return "Minimal satu kontak darurat resmi wajib diisi sebelum panduan diterbitkan.";
      break;
    case "galeri":
      if (!data.consentConfirmed) return "Izin publikasi foto wajib dikonfirmasi sebelum foto diterbitkan.";
      break;
    case "wisata":
    case "umkm":
      if (data.mapsUrl && !data.mapsChecked) return "Uji tautan Google Maps terlebih dahulu, lalu centang konfirmasi sebelum menerbitkan.";
      break;
  }
  return null;
}
