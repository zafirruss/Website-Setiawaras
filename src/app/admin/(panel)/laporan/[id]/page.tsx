import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Icon from "@/components/Icon";
import ReportForm from "@/components/admin/ReportForm";
import ReportDecision from "@/components/admin/ReportDecision";
import { decideReport, saveReport } from "@/actions/reports";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { previousApproved, valuesByKey } from "@/lib/reports";
import { allowedActions, canEditReport, canViewReport, REPORT_STATUS_CLASS, REPORT_STATUS_LABEL } from "@/lib/report-access";
import { detectAnomalies, validateForSubmit, type Values } from "@/lib/report-validation";
import { groupIndicators } from "@/lib/report-groups";
import { isLate, weekInfo, weekLabel } from "@/lib/week";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Detail Laporan" };

const who = { select: { name: true } } as const;

export default async function ReportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const report = await prisma.weeklyReport.findUnique({
    where: { id },
    include: {
      dusun: { select: { name: true } },
      values: { include: { indicator: { select: { key: true } } } },
      createdBy: who,
      submittedBy: who,
      reviewedBy: who,
      approvedBy: who,
    },
  });
  if (!report) notFound();
  // Pemeriksaan akses di server: Kepala Dusun lain / Perangkat Desa pada laporan belum disetujui ditolak.
  if (!canViewReport(user, report)) {
    redirect("/admin/laporan?err=1&msg=" + encodeURIComponent("Anda tidak berhak membuka laporan tersebut."));
  }

  const values = valuesByKey(report.values);
  const usedIds = report.values.map((v) => v.indicatorId);
  const [indicators, prev] = await Promise.all([
    prisma.indicator.findMany({
      where: { OR: [{ isActive: true }, { id: { in: usedIds } }] },
      orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
    }),
    previousApproved(report.dusunId, report.year, report.week),
  ]);
  const previous = prev ? valuesByKey(prev.values) : null;
  const title = weekLabel(report.year, report.week);
  const deadline = weekInfo(report.year, report.week).deadline;

  if (canEditReport(user, report)) {
    const active = indicators.filter((i) => i.isActive);
    return (
      <>
        <div className="admin-heading">
          <div>
            <div className="eyebrow">
              <span />
              {report.dusun.name.toUpperCase()} · {REPORT_STATUS_LABEL[report.status].toUpperCase()}
            </div>
            <h1>Laporan {title}</h1>
            <p>Batas kirim: {formatDateTime(deadline)} WIB{isLate(report.year, report.week) ? " (sudah lewat, laporan ditandai terlambat)" : ""}.</p>
          </div>
          <Link className="text-link" href="/admin/laporan">
            ← Kembali ke daftar
          </Link>
        </div>
        <ReportForm
          action={saveReport}
          reportId={report.id}
          weekTitle={title}
          groups={groupIndicators(active)}
          initial={Object.fromEntries(active.map((i) => [i.key, values[i.key] ?? null]))}
          previous={previous}
          previousLabel={prev ? weekLabel(prev.year, prev.week) : "belum ada laporan disetujui"}
          notes={report.notes ?? ""}
          revisionNote={report.status === "NEEDS_REVISION" ? report.reviewNote : null}
        />
      </>
    );
  }

  const current: Values = Object.fromEntries(indicators.map((i) => [i.key, values[i.key] ?? null]));
  const showChecks = report.status === "SUBMITTED" || report.status === "NEEDS_REVISION";
  const errors = showChecks ? validateForSubmit(indicators.filter((i) => i.isActive), current) : {};
  const warnings = previous ? detectAnomalies(indicators, current, previous) : {};
  const actions = allowedActions(user, report).filter((a) => a !== "submit");
  const late = report.submittedAt ? isLate(report.year, report.week, report.submittedAt) : false;
  const issueCount = Object.keys(errors).length;
  const warnCount = Object.keys(warnings).length;

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            {report.dusun.name.toUpperCase()}
          </div>
          <h1>Laporan {title}</h1>
          <p>
            <span className={`status-badge ${REPORT_STATUS_CLASS[report.status]}`}>{REPORT_STATUS_LABEL[report.status]}</span>
            {report.status === "SUBMITTED" && report.reviewedAt && " · sudah diperiksa Operator"}
            {late && " · dikirim terlambat"}
            {report.version > 1 && ` · versi ${report.version}`}
          </p>
        </div>
        <Link className="text-link" href="/admin/laporan">
          ← Kembali ke daftar
        </Link>
      </div>

      {(issueCount > 0 || warnCount > 0) && (
        <div className={`admin-demo-banner ${issueCount ? "revision-banner" : ""}`}>
          <Icon name="alert" size={19} />
          <p>
            {issueCount > 0 && (
              <>
                <strong>{issueCount} isian tidak lolos validasi</strong> sehingga laporan belum dapat disetujui.{" "}
              </>
            )}
            {warnCount > 0 && (
              <>
                <strong>{warnCount} peringatan anomali</strong> (perubahan besar dari minggu lalu). Periksa sebelum memutuskan; bukan
                berarti salah.
              </>
            )}
          </p>
        </div>
      )}

      <div className="report-detail">
        <div>
          {groupIndicators(indicators).map((g) => (
            <div className="admin-panel" key={g.key} style={{ marginBottom: 20 }}>
              <div className="panel-heading">
                <h2>{g.label}</h2>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Indikator</th>
                      <th>Minggu ini</th>
                      <th>Minggu lalu</th>
                      <th>Selisih</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.items.map((i) => {
                      const v = current[i.key];
                      const p = previous?.[i.key];
                      const diff = v != null && p != null ? v - p : null;
                      return (
                        <tr key={i.key} className={errors[i.key] ? "row-error" : warnings[i.key] ? "row-warning" : ""}>
                          <td>
                            <strong>{i.label}</strong>
                            <small>
                              {i.kind === "FLOW" ? "kejadian minggu ini" : "kondisi akhir minggu"} · {i.unit}
                            </small>
                            {errors[i.key] && <small className="field-error">{errors[i.key]}</small>}
                            {!errors[i.key] && warnings[i.key] && <small className="field-warning">⚠ {warnings[i.key]}</small>}
                          </td>
                          <td>
                            <b className="report-value">{v ?? "–"}</b>
                          </td>
                          <td>{p ?? "–"}</td>
                          <td className={diff ? (diff > 0 ? "delta-up" : "delta-down") : ""}>{diff == null ? "–" : diff > 0 ? `+${diff}` : diff}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>

        <aside className="report-side">
          <ReportDecision action={decideReport} reportId={report.id} actions={actions} />
          <div className="admin-panel">
            <h2>Catatan Kepala Dusun</h2>
            <p className="report-notes">{report.notes || "Tidak ada catatan."}</p>
          </div>
          <div className="admin-panel">
            <h2>Riwayat</h2>
            <dl className="info-list report-timeline">
              <div>
                <dt>Dibuat</dt>
                <dd>
                  {formatDateTime(report.createdAt)}
                  {report.createdBy && <small>{report.createdBy.name}</small>}
                </dd>
              </div>
              <div>
                <dt>Dikirim</dt>
                <dd>
                  {report.submittedAt ? formatDateTime(report.submittedAt) : "–"}
                  {report.submittedBy && <small>{report.submittedBy.name}</small>}
                </dd>
              </div>
              <div>
                <dt>Batas kirim</dt>
                <dd>{formatDateTime(deadline)}</dd>
              </div>
              <div>
                <dt>Diperiksa</dt>
                <dd>
                  {report.reviewedAt ? formatDateTime(report.reviewedAt) : "–"}
                  {report.reviewedBy && <small>{report.reviewedBy.name}</small>}
                  {report.reviewNote && <small>“{report.reviewNote}”</small>}
                </dd>
              </div>
              <div>
                <dt>Keputusan</dt>
                <dd>
                  {report.approvedAt ? `Disetujui ${formatDateTime(report.approvedAt)}` : report.status === "REJECTED" ? "Ditolak" : "–"}
                  {report.approvedBy && <small>{report.approvedBy.name}</small>}
                  {report.decisionNote && <small>“{report.decisionNote}”</small>}
                </dd>
              </div>
              <div>
                <dt>Pembanding</dt>
                <dd>{prev ? weekLabel(prev.year, prev.week) : "Belum ada laporan disetujui sebelumnya"}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </>
  );
}
