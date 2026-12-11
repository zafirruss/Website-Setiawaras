import "server-only";
import { prisma } from "@/lib/db";
import { shiftWeek, isLate, type IsoWeek } from "@/lib/week";

export const COMPLIANCE_WEEKS = 8;

/** Data rekap per dusun untuk satu minggu (dipakai halaman rekap dan ekspor CSV). */
export async function loadRekap(w: IsoWeek) {
  const from = shiftWeek(w.year, w.week, -(COMPLIANCE_WEEKS - 1));
  const [dusuns, indicators] = await Promise.all([
    prisma.dusun.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: {
        users: { where: { role: "KEPALA_DUSUN", isActive: true }, select: { name: true, phone: true } },
        reports: {
          where: {
            OR: [
              { year: from.year, week: { gte: from.week } },
              { year: { gt: from.year, lt: w.year } },
              { year: w.year, week: { lte: w.week } },
            ],
          },
          include: { values: { include: { indicator: { select: { key: true } } } } },
        },
      },
    }),
    prisma.indicator.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { label: "asc" }] }),
  ]);
  const inRange = (r: IsoWeek) =>
    (r.year > from.year || (r.year === from.year && r.week >= from.week)) && (r.year < w.year || (r.year === w.year && r.week <= w.week));
  return {
    indicators,
    rows: dusuns.map((d) => {
      const reports = d.reports.filter(inRange);
      const report = reports.find((r) => r.year === w.year && r.week === w.week) ?? null;
      const submitted = reports.filter((r) => r.submittedAt && r.status !== "DRAFT");
      const onTime = submitted.filter((r) => !isLate(r.year, r.week, r.submittedAt!)).length;
      return {
        id: d.id,
        name: d.name,
        heads: d.users,
        report,
        values: report ? Object.fromEntries(report.values.map((v) => [v.indicator.key, v.value])) : {},
        late: report?.submittedAt ? isLate(report.year, report.week, report.submittedAt) : false,
        compliance: { submitted: submitted.length, onTime, weeks: COMPLIANCE_WEEKS },
      };
    }),
  };
}
