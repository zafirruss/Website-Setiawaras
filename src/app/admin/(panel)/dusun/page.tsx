import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Dusun" };

export default async function DusunListPage() {
  await requireUser("master.manage");
  const dusuns = await prisma.dusun.findMany({
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    include: {
      users: { where: { role: "KEPALA_DUSUN" }, select: { name: true, isActive: true } },
      _count: { select: { reports: true } },
    },
  });
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            MASTER DATA
          </div>
          <h1>Dusun</h1>
          <p>
            Daftar dusun dan data awal penduduk (diisi sekali). Jumlah penduduk terkini dihitung otomatis dari data awal, mutasi
            pada laporan yang disetujui, dan koreksi resmi Kepala Desa.
          </p>
        </div>
        <Link className="button" href="/admin/dusun/baru">
          <Icon name="plus" size={17} />
          Tambah Dusun
        </Link>
      </div>
      <div className="admin-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Dusun</th>
                <th>Kepala Dusun (akun)</th>
                <th>Data awal penduduk</th>
                <th>Laporan</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {dusuns.map((d) => (
                <tr key={d.id}>
                  <td>
                    <strong>{d.name}</strong>
                    <small>
                      {[d.rwCount != null && `${d.rwCount} RW`, d.rtCount != null && `${d.rtCount} RT`].filter(Boolean).join(" · ") || "RT/RW belum diisi"}
                    </small>
                  </td>
                  <td>
                    {d.users.length ? (
                      d.users.map((u) => (
                        <small key={u.name}>
                          {u.name}
                          {!u.isActive && " (nonaktif)"}
                        </small>
                      ))
                    ) : (
                      <small>Belum ada akun</small>
                    )}
                  </td>
                  <td>
                    {d.baselineDate ? (
                      <>
                        {(d.baselineMale + d.baselineFemale).toLocaleString("id-ID")} jiwa · {d.baselineHouseholds.toLocaleString("id-ID")} KK
                        <small>per {formatDate(d.baselineDate)}</small>
                      </>
                    ) : (
                      <small>Belum diisi</small>
                    )}
                  </td>
                  <td>{d._count.reports}</td>
                  <td>
                    <span className={`status-badge ${d.isActive ? "published" : "archived"}`}>{d.isActive ? "Aktif" : "Nonaktif"}</span>
                  </td>
                  <td>
                    <Link href={`/admin/dusun/${d.id}`} className="text-link">
                      <Icon name="edit" size={15} /> Ubah
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {dusuns.length === 0 && (
            <div className="empty-state">
              <Icon name="pin" size={32} />
              <h3>Belum ada dusun</h3>
              <p>Tambahkan dusun terlebih dahulu, lalu buat akun Kepala Dusun di menu Akun Pengguna.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
