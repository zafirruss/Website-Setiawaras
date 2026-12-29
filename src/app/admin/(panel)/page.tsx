import Link from "next/link";
import Icon from "@/components/Icon";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import ThisWeekCard from "@/components/admin/ThisWeekCard";
import { MODULES, type ModuleConfig } from "@/lib/modules";
import { can } from "@/lib/permissions";
import { dusunsNotReported } from "@/lib/reports";
import { REPORT_STATUS_CLASS, REPORT_STATUS_LABEL } from "@/lib/report-access";
import { currentWeek, shiftWeek, weekLabel } from "@/lib/week";
import { formatDateTime, whatsappHref } from "@/lib/utils";

/* eslint-disable @typescript-eslint/no-explicit-any */

async function countByStatus(mod: ModuleConfig): Promise<Record<string, number>> {
  const rows = await (prisma as any)[mod.model].groupBy({ by: ["status"], _count: { _all: true } });
  const out: Record<string, number> = { DRAFT: 0, PUBLISHED: 0, ARCHIVED: 0 };
  for (const r of rows) out[r.status] = r._count._all;
  return out;
}

async function KadusDashboard({ user }: { user: Awaited<ReturnType<typeof requireUser>> }) {
  const recent = user.dusunId
    ? await prisma.weeklyReport.findMany({
        where: { dusunId: user.dusunId },
        orderBy: [{ year: "desc" }, { week: "desc" }],
        take: 6,
        select: { id: true, year: true, week: true, status: true },
      })
    : [];
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            RINGKASAN
          </div>
          <h1>Halo, {user.name.split(" ")[0]}</h1>
          <p>Kirim laporan mingguan dusun setiap minggu. Isi hanya angka total, tanpa nama atau identitas warga.</p>
        </div>
      </div>
      <ThisWeekCard user={user} />
      <div className="admin-panel" style={{ marginTop: 24 }}>
        <div className="panel-heading">
          <h2>Laporan Terakhir</h2>
          <Link className="text-link" href="/admin/laporan">
            Semua laporan
          </Link>
        </div>
        <div className="table-scroll">
          <table>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{weekLabel(r.year, r.week)}</strong>
                  </td>
                  <td>
                    <span className={`status-badge ${REPORT_STATUS_CLASS[r.status]}`}>{REPORT_STATUS_LABEL[r.status]}</span>
                  </td>
                  <td>
                    <Link className="text-link" href={`/admin/laporan/${r.id}`}>
                      Buka
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {recent.length === 0 && <p className="muted">Belum ada laporan.</p>}
        </div>
      </div>
    </>
  );
}

/** Ringkasan laporan dusun untuk Kepala Desa, Operator, Super Admin, dan Perangkat Desa. */
async function ReportOverview({ user }: { user: Awaited<ReturnType<typeof requireUser>> }) {
  const approver = can(user.role, "report.approve");
  const reviewer = can(user.role, "report.review");
  if (!approver && !reviewer) return null;
  const cur = currentWeek();
  const last = shiftWeek(cur.year, cur.week, -1);
  const [waitingApproval, waitingReview, missing, approvedLast] = await Promise.all([
    prisma.weeklyReport.count({ where: { status: "SUBMITTED" } }),
    prisma.weeklyReport.count({ where: { status: "SUBMITTED", reviewedAt: null } }),
    dusunsNotReported(last.year, last.week),
    prisma.weeklyReport.count({ where: { year: last.year, week: last.week, status: "APPROVED" } }),
  ]);
  const pending = approver ? waitingApproval : waitingReview;
  return (
    <>
      <div className="admin-stats report-stats">
        <Link href="/admin/laporan?status=SUBMITTED" className={pending ? "stat-alert" : ""}>
          <span>{approver ? "Menunggu persetujuan" : "Menunggu pemeriksaan"}</span>
          <strong>{pending}</strong>
          <small>{approver ? "laporan dusun" : "belum diperiksa"}</small>
        </Link>
        <div>
          <span>Disetujui minggu lalu</span>
          <strong>{approvedLast}</strong>
          <small>{weekLabel(last.year, last.week)}</small>
        </div>
        <div>
          <span>Belum melapor minggu lalu</span>
          <strong>{missing.length}</strong>
          <small>dusun aktif</small>
        </div>
        <Link href="/data-desa" target="_blank">
          <span>Dashboard publik</span>
          <strong>
            <Icon name="chart" size={26} />
          </strong>
          <small>Lihat Data Desa</small>
        </Link>
      </div>
      {missing.length > 0 && (
        <div className="admin-panel" style={{ marginBottom: 24 }}>
          <div className="panel-heading">
            <h2>Dusun Belum Melapor · {weekLabel(last.year, last.week)}</h2>
            {can(user.role, "rekap.view") && (
              <Link className="text-link" href="/admin/rekap">
                Rekap lengkap
              </Link>
            )}
          </div>
          <ul className="category-list">
            {missing.map((d) => {
              const phone = d.users.find((u) => u.phone)?.phone;
              return (
                <li key={d.id}>
                  <span>
                    {d.name} <small>{d.users.map((u) => u.name).join(", ") || "belum ada akun Kepala Dusun"}</small>
                  </span>
                  {phone && (
                    <a
                      className="text-link"
                      target="_blank"
                      rel="noopener noreferrer"
                      href={`${whatsappHref(phone)}?text=${encodeURIComponent(`Assalamualaikum, mengingatkan laporan mingguan ${d.name} untuk ${weekLabel(last.year, last.week)} belum dikirim. Terima kasih.`)}`}
                    >
                      Ingatkan via WhatsApp
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();
  if (can(user.role, "report.submit")) return <KadusDashboard user={user} />;
  const counts = await Promise.all(MODULES.map(countByStatus));
  const logs = can(user.role, "audit.view")
    ? await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 })
    : [];

  const published = counts.reduce((s, c) => s + c.PUBLISHED, 0);
  const drafts = counts.reduce((s, c) => s + c.DRAFT, 0);
  const waiting = MODULES.reduce((s, m, i) => s + (m.requiresVerification ? counts[i].DRAFT : 0), 0);

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            RINGKASAN
          </div>
          <h1>Halo, {user.name.split(" ")[0]}</h1>
          <p>Kelola laporan dusun dan konten Desa Setiawaras. Konten yang belum diterbitkan tidak terlihat oleh pengunjung.</p>
        </div>
      </div>

      {can(user.role, "data.input") && (
        <div className="admin-demo-banner">
          <Icon name="edit" size={19} />
          <p>
            <strong>Mengisi angka data desa?</strong> (jumlah penduduk, penerima PKH/BPNT/BLT, balita, ibu hamil, dan lainnya) Buka{" "}
            <Link className="text-link" href="/admin/isi-data">
              Isi Data Desa
            </Link>{" "}
            lalu ketik angkanya langsung di kolom yang tersedia.
          </p>
        </div>
      )}

      <ReportOverview user={user} />

      <div className="admin-stats">
        <div>
          <span>Konten terbit</span>
          <strong>{published}</strong>
          <small>tampil di website</small>
        </div>
        <div>
          <span>Draft</span>
          <strong>{drafts}</strong>
          <small>belum diterbitkan</small>
        </div>
        <div>
          <span>Menunggu verifikasi</span>
          <strong>{waiting}</strong>
          <small>budaya, tanaman obat, evakuasi</small>
        </div>
        <div>
          <span>Modul</span>
          <strong>{MODULES.length}</strong>
          <small>dapat dikelola</small>
        </div>
      </div>

      {waiting > 0 && (
        <div className="admin-demo-banner">
          <Icon name="shield" size={19} />
          <p>
            <strong>{waiting} konten masih draft dan butuh verifikasi.</strong> Konten budaya, tanaman obat, dan evakuasi baru dapat
            diterbitkan setelah nama peninjau dan tanggal verifikasi terisi.
          </p>
        </div>
      )}

      <div className="admin-panel">
        <div className="panel-heading">
          <h2>Status per Modul</h2>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Modul</th>
                <th>Diterbitkan</th>
                <th>Draft</th>
                <th>Diarsipkan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {MODULES.map((m, i) => (
                <tr key={m.key}>
                  <td>
                    <strong>{m.label}</strong>
                    <small>{m.priority === "P0" ? "Wajib (P0)" : "Prioritas P1"}</small>
                  </td>
                  <td>{counts[i].PUBLISHED}</td>
                  <td>{counts[i].DRAFT}</td>
                  <td>{counts[i].ARCHIVED}</td>
                  <td>
                    <div className="table-actions">
                      <Link href={`/admin/${m.key}`} className="text-link">
                        Kelola
                      </Link>
                      <Link href={`/admin/${m.key}/new`} className="text-link">
                        <Icon name="plus" size={14} /> Tambah
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {logs.length > 0 && (
        <div className="admin-panel" style={{ marginTop: 24 }}>
          <div className="panel-heading">
            <h2>Aktivitas Terbaru</h2>
            <Link className="text-link" href="/admin/pengaturan">
              Lihat riwayat
            </Link>
          </div>
          <div className="table-scroll">
            <table>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <strong>{l.summary}</strong>
                      <small>{l.actorName ?? "Sistem"}</small>
                    </td>
                    <td>{formatDateTime(l.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
