import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import ConfirmAction from "@/components/admin/ConfirmAction";
import { deleteIndicator } from "@/actions/master";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { GROUP_LABEL, GROUP_ORDER, KIND_LABEL } from "@/lib/indicators";

export const metadata: Metadata = { title: "Atur Jenis Data" };

export default async function IndicatorListPage() {
  await requireUser("master.manage");
  const rows = await prisma.indicator.findMany({
    orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
    include: { _count: { select: { values: true } } },
  });
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            MASTER DATA
          </div>
          <h1>Atur Jenis Data</h1>
          <p>
            Daftar jenis data (indikator) yang diisi desa, mis. “KK penerima PKH”. Halaman ini hanya untuk menambah atau mengatur
            jenisnya. Indikator bawaan dipakai rumus dashboard, sehingga kunci dan jenisnya tidak dapat diubah.
          </p>
        </div>
        <Link className="button" href="/admin/indikator/baru">
          <Icon name="plus" size={17} />
          Tambah Indikator
        </Link>
      </div>
      <div className="admin-demo-banner">
        <Icon name="edit" size={19} />
        <p>
          <strong>Ingin mengisi angkanya?</strong> (mis. jumlah penerima PKH ada berapa) Buka menu{" "}
          <Link className="text-link" href="/admin/isi-data">
            Isi Data Desa
          </Link>
          , lalu ketik angkanya langsung di kolom yang tersedia.
        </p>
      </div>
      {rows.length === 0 && (
        <div className="admin-demo-banner">
          <Icon name="info" size={19} />
          <p>
            <strong>Belum ada indikator.</strong> Jalankan <code>npm run db:seed</code> untuk memasukkan indikator bawaan.
          </p>
        </div>
      )}
      {GROUP_ORDER.map((g) => {
        const items = rows.filter((r) => r.group === g);
        if (items.length === 0) return null;
        return (
          <div className="admin-panel" key={g} style={{ marginBottom: 24 }}>
            <div className="panel-heading">
              <h2>{GROUP_LABEL[g]}</h2>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Indikator</th>
                    <th>Jenis</th>
                    <th>Batas</th>
                    <th>Tampil publik</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.label}</strong>
                        <small>
                          {r.key} · {r.unit}
                          {r.isSystem ? " · bawaan" : ""}
                        </small>
                      </td>
                      <td>{KIND_LABEL[r.kind]}</td>
                      <td>
                        {r.minValue}–{r.maxValue}
                        {r.required && <small>wajib diisi</small>}
                      </td>
                      <td>
                        {r.publicVisible ? "Ya" : "Tidak"}
                        {r.sensitive && <small>sensitif (1–4 → “&lt; 5”)</small>}
                      </td>
                      <td>
                        <span className={`status-badge ${r.isActive ? "published" : "archived"}`}>{r.isActive ? "Aktif" : "Nonaktif"}</span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <Link href={`/admin/indikator/${r.id}`} className="text-link">
                            <Icon name="edit" size={15} /> Ubah
                          </Link>
                          {!r.isSystem && r._count.values === 0 && (
                            <ConfirmAction
                              action={deleteIndicator}
                              fields={{ id: r.id }}
                              triggerLabel={`Hapus indikator ${r.label}`}
                              icon="trash"
                              title="Hapus indikator?"
                              message="Indikator belum dipakai laporan dan akan dihapus permanen."
                              confirmText="Ya, Hapus"
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </>
  );
}
