import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import ReportForm from "@/components/admin/ReportForm";
import { saveReport } from "@/actions/reports";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { activeIndicators, previousApproved, valuesByKey } from "@/lib/reports";
import { groupIndicators } from "@/lib/report-groups";
import { isLate, parseWeekKey, reportableWeeks, weekKey, weekLabel } from "@/lib/week";

export const metadata: Metadata = { title: "Buat Laporan" };

export default async function NewReportPage({ searchParams }: { searchParams: Promise<{ minggu?: string }> }) {
  const user = await requireUser("report.submit");
  if (!user.dusunId) redirect("/admin/laporan?err=1&msg=" + encodeURIComponent("Akun Anda belum terhubung ke dusun."));
  const dusunId = user.dusunId;
  const weeks = reportableWeeks();
  const existing = await prisma.weeklyReport.findMany({
    where: { dusunId, OR: weeks.map((w) => ({ year: w.year, week: w.week })) },
    select: { id: true, year: true, week: true },
  });
  const requested = parseWeekKey((await searchParams).minggu);
  // Minggu yang sudah punya laporan langsung dibuka (satu dusun satu laporan per minggu).
  if (requested) {
    const found = existing.find((e) => e.year === requested.year && e.week === requested.week);
    if (found) redirect(`/admin/laporan/${found.id}`);
  }
  const free = weeks.filter((w) => !existing.some((e) => e.year === w.year && e.week === w.week));
  if (free.length === 0) {
    redirect("/admin/laporan?msg=" + encodeURIComponent("Semua minggu yang bisa dilaporkan sudah memiliki laporan."));
  }
  const selected = free.find((w) => requested && w.year === requested.year && w.week === requested.week) ?? free[0];

  const [indicators, prev, dusun] = await Promise.all([
    activeIndicators(),
    previousApproved(dusunId, selected.year, selected.week),
    prisma.dusun.findUnique({ where: { id: dusunId }, select: { name: true } }),
  ]);
  const previous = prev ? valuesByKey(prev.values) : null;
  // Nilai STOCK terisi awal dari laporan disetujui terakhir (bisa diubah); FLOW dikosongkan.
  const initial = Object.fromEntries(indicators.map((i) => [i.key, i.kind === "STOCK" ? (previous?.[i.key] ?? null) : null]));

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            {dusun?.name?.toUpperCase() ?? "DUSUN"}
          </div>
          <h1>Buat Laporan Mingguan</h1>
          <p>Pilih minggu, isi angka total, lalu simpan draft atau langsung kirim ke Kepala Desa.</p>
        </div>
        <Link className="text-link" href="/admin/laporan">
          ← Kembali ke daftar
        </Link>
      </div>
      {indicators.length === 0 ? (
        <div className="admin-demo-banner">
          <p>
            <strong>Belum ada isian data yang aktif.</strong> Hubungi Operator Desa.
          </p>
        </div>
      ) : (
        <ReportForm
          key={weekKey(selected.year, selected.week)}
          action={saveReport}
          week={{ year: selected.year, week: selected.week }}
          weekOptions={free.map((w) => ({ key: weekKey(w.year, w.week), label: weekLabel(w.year, w.week), late: isLate(w.year, w.week) }))}
          selectedWeekKey={weekKey(selected.year, selected.week)}
          weekTitle={weekLabel(selected.year, selected.week)}
          groups={groupIndicators(indicators)}
          initial={initial}
          previous={previous}
          previousLabel={prev ? weekLabel(prev.year, prev.week) : "belum ada laporan disetujui"}
          notes=""
        />
      )}
    </>
  );
}
