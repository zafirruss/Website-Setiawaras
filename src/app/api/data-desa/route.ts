import { NextResponse } from "next/server";
import { withRetry } from "@/lib/db";
import { getVillageStats } from "@/lib/village-stats";

export const dynamic = "force-dynamic";

/**
 * Statistik agregat desa untuk dashboard publik (dipanggil berkala oleh LiveDashboard).
 * Hanya agregat tingkat desa dari laporan DISETUJUI pada indikator publik, sudah disamarkan.
 *
 * Bila database tidak terjangkau, kirim 503 (bukan data kosong) agar dashboard tetap
 * menampilkan angka terakhir dan menandai "sedang tidak terhubung", bukan mengosongkan angka.
 */
export async function GET() {
  try {
    const stats = await withRetry(() => getVillageStats());
    return NextResponse.json(stats, {
      headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" },
    });
  } catch (error) {
    console.error("[api/data-desa] gagal memuat statistik:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Data desa sedang tidak dapat dimuat." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
