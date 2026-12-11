import Link from "next/link";
import Icon from "@/components/Icon";
import { prisma } from "@/lib/db";
import type { SessionUser } from "@/lib/auth";
import { REPORT_STATUS_CLASS, REPORT_STATUS_LABEL } from "@/lib/report-access";
import { currentWeek, durationLabel, msUntilDeadline, shiftWeek, weekLabel } from "@/lib/week";

/** Kartu "Laporan minggu ini" untuk Kepala Dusun (dashboard dan halaman laporan). */
export default async function ThisWeekCard({ user }: { user: SessionUser }) {
  if (!user.dusunId) {
    return (
      <div className="admin-demo-banner revision-banner">
        <Icon name="alert" size={19} />
        <p>
          <strong>Akun Anda belum terhubung ke dusun.</strong> Hubungi Super Admin agar akun dihubungkan ke dusun Anda.
        </p>
      </div>
    );
  }
  const cur = currentWeek();
  const prev = shiftWeek(cur.year, cur.week, -1);
  const [dusun, reports] = await Promise.all([
    prisma.dusun.findUnique({ where: { id: user.dusunId }, select: { name: true } }),
    prisma.weeklyReport.findMany({
      where: { dusunId: user.dusunId, OR: [{ year: cur.year, week: cur.week }, { year: prev.year, week: prev.week }] },
      select: { id: true, year: true, week: true, status: true },
    }),
  ]);
  // Minggu lalu masih bisa dikirim sampai Senin 23:59 WIB; tampilkan bila belum dikirim.
  const weeks = [prev, cur].filter((w) => {
    const r = reports.find((x) => x.year === w.year && x.week === w.week);
    if (w === prev) return msUntilDeadline(w.year, w.week) > 0 && (!r || r.status === "DRAFT" || r.status === "NEEDS_REVISION");
    return true;
  });

  return (
    <div className="this-week-cards">
      {weeks.map((w) => {
        const r = reports.find((x) => x.year === w.year && x.week === w.week);
        const left = msUntilDeadline(w.year, w.week);
        const status = r ? REPORT_STATUS_LABEL[r.status] : "Belum dibuat";
        const needsAction = !r || r.status === "DRAFT" || r.status === "NEEDS_REVISION";
        return (
          <div key={`${w.year}-${w.week}`} className={`admin-panel this-week-card ${needsAction ? "needs-action" : ""}`}>
            <div>
              <span className="small-tag">{w === cur ? "LAPORAN MINGGU INI" : "LAPORAN MINGGU LALU"} · {dusun?.name ?? "Dusun"}</span>
              <h2>{weekLabel(w.year, w.week)}</h2>
              <p>
                Status: <span className={`status-badge ${r ? REPORT_STATUS_CLASS[r.status] : "revision"}`}>{status}</span>
                {needsAction && (
                  <>
                    {" · "}
                    {left > 0 ? `batas kirim ${durationLabel(left)} lagi (Senin 23:59 WIB)` : `terlambat ${durationLabel(left)}`}
                  </>
                )}
              </p>
            </div>
            {r ? (
              <Link className={`button ${needsAction ? "" : "outline"}`} href={`/admin/laporan/${r.id}`}>
                {r.status === "NEEDS_REVISION" ? "Perbaiki Laporan" : r.status === "DRAFT" ? "Lanjutkan Draft" : "Lihat Laporan"}
                <Icon name="arrow" size={16} />
              </Link>
            ) : (
              <Link className="button" href={`/admin/laporan/baru?minggu=${w.year}-W${String(w.week).padStart(2, "0")}`}>
                Buat Laporan
                <Icon name="plus" size={16} />
              </Link>
            )}
          </div>
        );
      })}
    </div>
  );
}
