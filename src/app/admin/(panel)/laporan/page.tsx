import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma, ReportStatus } from "@prisma/client";
import Icon from "@/components/Icon";
import ThisWeekCard from "@/components/admin/ThisWeekCard";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { reportWhereFor } from "@/lib/reports";
import { REPORT_STATUS_CLASS, REPORT_STATUS_LABEL } from "@/lib/report-access";
import { isLate, parseWeekKey, weekKey, weekRangeLabel } from "@/lib/week";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Laporan Mingguan" };

const PAGE = 30;
const STATUSES: ReportStatus[] = ["DRAFT", "SUBMITTED", "NEEDS_REVISION", "APPROVED", "REJECTED"];

export default async function ReportListPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; dusun?: string; minggu?: string; page?: string }>;
}) {
  const user = await requireUser();
  const scope = reportWhereFor(user);
  if (!scope) redirect("/admin?err=1&msg=" + encodeURIComponent("Anda tidak memiliki akses ke laporan."));
  const sp = await searchParams;
  const viewAll = can(user.role, "report.viewAll");
  const isKadus = can(user.role, "report.submit");
  const status = STATUSES.includes(sp.status as ReportStatus) ? (sp.status as ReportStatus) : undefined;
  const wk = parseWeekKey(sp.minggu);
  const page = Math.max(1, Number(sp.page) || 1);

  // Filter dari pengguna digabung dengan cakupan dari sesi (cakupan sesi tidak bisa ditimpa).
  const filters: Prisma.WeeklyReportWhereInput[] = [scope];
  if (status) filters.push({ status });
  if (viewAll && sp.dusun) filters.push({ dusunId: sp.dusun });
  if (wk) filters.push({ year: wk.year, week: wk.week });
  if (!viewAll && !isKadus) filters.push({ status: "APPROVED" });
  const where: Prisma.WeeklyReportWhereInput = { AND: filters };

  const [rows, total, dusuns, waiting] = await Promise.all([
    prisma.weeklyReport.findMany({
      where,
      orderBy: [{ year: "desc" }, { week: "desc" }, { dusun: { displayOrder: "asc" } }],
      include: { dusun: { select: { name: true } } },
      skip: (page - 1) * PAGE,
      take: PAGE,
    }),
    prisma.weeklyReport.count({ where }),
    viewAll ? prisma.dusun.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }) : [],
    can(user.role, "report.review") ? prisma.weeklyReport.count({ where: { status: "SUBMITTED" } }) : 0,
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const qs = (p: number) => {
    const s = new URLSearchParams();
    if (status) s.set("status", status);
    if (viewAll && sp.dusun) s.set("dusun", sp.dusun);
    if (wk) s.set("minggu", weekKey(wk.year, wk.week));
    if (p > 1) s.set("page", String(p));
    return s.toString() ? `?${s.toString()}` : "?";
  };

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            DATA DESA
          </div>
          <h1>Laporan Mingguan</h1>
          <p>
            {isKadus
              ? "Laporan angka agregat dusun Anda setiap minggu (Senin–Minggu). Batas kirim: Senin 23:59 WIB setelah minggu berakhir."
              : viewAll
                ? "Laporan kepala dusun. Laporan yang disetujui Kepala Desa langsung dihitung di Dashboard Data Desa."
                : "Laporan dusun yang telah disetujui Kepala Desa (baca saja)."}
          </p>
        </div>
        {isKadus && (
          <Link className="button" href="/admin/laporan/baru">
            <Icon name="plus" size={17} />
            Buat Laporan
          </Link>
        )}
      </div>

      {isKadus && <ThisWeekCard user={user} />}

      {waiting > 0 && (
        <div className="admin-demo-banner">
          <Icon name="clipboard" size={19} />
          <p>
            <strong>{waiting} laporan menunggu tinjauan.</strong>{" "}
            <Link className="text-link" href="/admin/laporan?status=SUBMITTED">
              Tampilkan
            </Link>
          </p>
        </div>
      )}

      <div className="admin-panel">
        <form className="filter-bar" method="get">
          <select name="status" defaultValue={status ?? ""} aria-label="Filter status">
            <option value="">Semua status</option>
            {STATUSES.filter((s) => viewAll || isKadus || s === "APPROVED").map((s) => (
              <option key={s} value={s}>
                {REPORT_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          {viewAll && (
            <select name="dusun" defaultValue={sp.dusun ?? ""} aria-label="Filter dusun">
              <option value="">Semua dusun</option>
              {dusuns.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
          <input name="minggu" type="week" defaultValue={wk ? weekKey(wk.year, wk.week) : ""} aria-label="Filter minggu" />
          <button className="button outline" type="submit">
            Terapkan
          </button>
        </form>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Minggu</th>
                <th>Dusun</th>
                <th>Status</th>
                <th>Dikirim</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const late = r.submittedAt ? isLate(r.year, r.week, r.submittedAt) : false;
                return (
                  <tr key={r.id}>
                    <td>
                      <strong>
                        Minggu ke-{r.week} / {r.year}
                      </strong>
                      <small>{weekRangeLabel(r)}</small>
                    </td>
                    <td>{r.dusun.name}</td>
                    <td>
                      <span className={`status-badge ${REPORT_STATUS_CLASS[r.status]}`}>{REPORT_STATUS_LABEL[r.status]}</span>
                      {r.status === "SUBMITTED" && r.reviewedAt && <small>sudah diperiksa Operator</small>}
                      {r.version > 1 && <small>versi {r.version}</small>}
                    </td>
                    <td>
                      {r.submittedAt ? formatDateTime(r.submittedAt) : "–"}
                      {late && <small className="field-error">terlambat</small>}
                    </td>
                    <td>
                      <Link className="text-link" href={`/admin/laporan/${r.id}`}>
                        {isKadus && (r.status === "DRAFT" || r.status === "NEEDS_REVISION") ? "Ubah" : "Lihat"}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className="empty-state">
              <Icon name="clipboard" size={32} />
              <h3>Belum ada laporan</h3>
              <p>{status || wk || sp.dusun ? "Ubah filter Anda." : isKadus ? "Mulai dengan menekan “Buat Laporan”." : "Laporan dari kepala dusun akan tampil di sini."}</p>
            </div>
          )}
        </div>
        <div className="table-footer">
          {total} laporan · halaman {page} dari {pages}
          {pages > 1 && (
            <span className="table-pager">
              {page > 1 && <Link href={qs(page - 1)}>← Sebelumnya</Link>}
              {page < pages && <Link href={qs(page + 1)}>Berikutnya →</Link>}
            </span>
          )}
        </div>
      </div>
    </>
  );
}
