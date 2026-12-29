import "server-only";
import { unstable_cache } from "next/cache";
import { prisma, safe } from "@/lib/db";
import { computeVillageStats, emptyPublicStats, toPublicStats, type PublicStats, type StatsIndicator, type VillageStats } from "@/lib/stats";

/** Memuat semua bahan perhitungan. HANYA laporan berstatus APPROVED yang diambil, ditambah isian langsung desa. */
async function loadInputs() {
  const [dusuns, indicators, reports, adjustments, direct] = await Promise.all([
    prisma.dusun.findMany({
      select: { id: true, name: true, isActive: true, baselineMale: true, baselineFemale: true, baselineHouseholds: true, baselineDate: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    }),
    prisma.indicator.findMany({
      select: {
        key: true,
        label: true,
        unit: true,
        kind: true,
        group: true,
        publicVisible: true,
        sensitive: true,
        isActive: true,
        sortOrder: true,
        section: { select: { name: true } },
      },
    }),
    prisma.weeklyReport.findMany({
      where: { status: "APPROVED" },
      select: {
        dusunId: true,
        year: true,
        week: true,
        weekStart: true,
        approvedAt: true,
        values: { select: { value: true, indicator: { select: { key: true } } } },
      },
    }),
    prisma.populationAdjustment.findMany({
      select: { dusunId: true, effectiveDate: true, maleDelta: true, femaleDelta: true, householdDelta: true, createdAt: true },
    }),
    // Isian langsung tingkat desa hanya untuk indikator aktif.
    prisma.villageDataValue.findMany({
      where: { indicator: { isActive: true } },
      select: { value: true, updatedAt: true, indicator: { select: { key: true } } },
    }),
  ]);
  return {
    dusuns,
    indicators: indicators.map(({ section, ...i }) => ({ ...i, sectionName: section?.name ?? null })) as StatsIndicator[],
    reports: reports.map((r) => ({
      dusunId: r.dusunId,
      year: r.year,
      week: r.week,
      weekStart: r.weekStart,
      approvedAt: r.approvedAt,
      values: Object.fromEntries(r.values.map((v) => [v.indicator.key, v.value])),
    })),
    adjustments,
    direct: direct.map((d) => ({ key: d.indicator.key, value: d.value, updatedAt: d.updatedAt })),
  };
}

/** Statistik internal lengkap (termasuk rincian per dusun). Untuk halaman admin saja. */
export async function getInternalStats(): Promise<VillageStats> {
  const input = await loadInputs();
  return computeVillageStats(input);
}

async function loadPublic(): Promise<PublicStats> {
  const input = await loadInputs();
  return toPublicStats(computeVillageStats(input), input.indicators);
}

/**
 * Statistik publik, di-cache dengan tag "village-stats".
 * Cache dibuang (revalidateTag) setiap ada persetujuan, pembukaan kembali, koreksi penduduk, atau perubahan master data,
 * sehingga angka baru langsung tersedia tanpa deploy ulang. `revalidate` hanya jaring pengaman.
 */
export const getVillageStats = unstable_cache(loadPublic, ["village-stats-v3"], { tags: ["village-stats"], revalidate: 600 });

/** Versi aman untuk halaman publik: bila database belum siap, tampilkan keadaan kosong. */
export function getVillageStatsSafe(): Promise<PublicStats> {
  return safe(() => getVillageStats(), emptyPublicStats());
}
