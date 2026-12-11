import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { SessionUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { reportScope } from "@/lib/report-access";
import { currentWeek } from "@/lib/week";

/** Filter Prisma dari aturan akses murni. Mengembalikan null bila pengguna tidak boleh melihat laporan apa pun. */
export function reportWhereFor(user: SessionUser): Prisma.WeeklyReportWhereInput | null {
  const scope = reportScope(user);
  if (!scope) return null;
  const where: Prisma.WeeklyReportWhereInput = {};
  if (scope.dusunId) where.dusunId = scope.dusunId;
  if (scope.status) where.status = scope.status;
  return where;
}

/**
 * Jumlah laporan yang menunggu tindakan pengguna ini (lencana di sidebar/dashboard):
 * - Kepala Desa / Super Admin: menunggu persetujuan.
 * - Operator Desa: menunggu pemeriksaan (belum diperiksa).
 * - Kepala Dusun: laporan dusunnya yang perlu revisi.
 */
export async function pendingCountFor(user: SessionUser): Promise<number> {
  try {
    if (can(user.role, "report.approve")) return await prisma.weeklyReport.count({ where: { status: "SUBMITTED" } });
    if (can(user.role, "report.review")) return await prisma.weeklyReport.count({ where: { status: "SUBMITTED", reviewedAt: null } });
    if (can(user.role, "report.submit") && user.dusunId) {
      return await prisma.weeklyReport.count({ where: { dusunId: user.dusunId, status: "NEEDS_REVISION" } });
    }
  } catch (error) {
    console.error("[reports] gagal menghitung lencana:", error instanceof Error ? error.message : error);
  }
  return 0;
}

/** Dusun aktif yang belum mengirim laporan (status selain DRAFT) untuk minggu tertentu. */
export async function dusunsNotReported(year: number, week: number) {
  const dusuns = await prisma.dusun.findMany({
    where: { isActive: true },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    include: {
      reports: { where: { year, week }, select: { id: true, status: true } },
      users: { where: { role: "KEPALA_DUSUN", isActive: true }, select: { name: true, phone: true } },
    },
  });
  return dusuns.filter((d) => !d.reports.some((r) => r.status !== "DRAFT"));
}

export function thisWeek() {
  return currentWeek();
}
