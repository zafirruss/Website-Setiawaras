import { NextResponse } from "next/server";
import { getVillageStatsSafe } from "@/lib/village-stats";

export const dynamic = "force-dynamic";

/**
 * Statistik agregat desa untuk dashboard publik (dipanggil berkala oleh LiveDashboard).
 * Hanya agregat tingkat desa dari laporan DISETUJUI pada indikator publik, sudah disamarkan.
 */
export async function GET() {
  const stats = await getVillageStatsSafe();
  return NextResponse.json(stats, {
    headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" },
  });
}
