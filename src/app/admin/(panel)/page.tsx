import Link from "next/link";
import Icon from "@/components/Icon";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { MODULES, type ModuleConfig } from "@/lib/modules";
import { hasRole } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils";

/* eslint-disable @typescript-eslint/no-explicit-any */

async function countByStatus(mod: ModuleConfig): Promise<Record<string, number>> {
  const rows = await (prisma as any)[mod.model].groupBy({ by: ["status"], _count: { _all: true } });
  const out: Record<string, number> = { DRAFT: 0, PUBLISHED: 0, ARCHIVED: 0 };
  for (const r of rows) out[r.status] = r._count._all;
  return out;
}

export default async function DashboardPage() {
  const user = await requireUser();
  const counts = await Promise.all(MODULES.map(countByStatus));
  const logs = hasRole(user.role, "ADMIN")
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
          <p>Kelola konten Desa Setiawaras. Konten yang belum diterbitkan tidak terlihat oleh pengunjung.</p>
        </div>
      </div>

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
