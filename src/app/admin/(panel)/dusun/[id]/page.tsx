import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ActionForm from "@/components/admin/ActionForm";
import { saveDusun } from "@/actions/master";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Ubah Dusun" };

function dateInput(d: Date | null | undefined): string {
  if (!d) return "";
  // Tanggal kalender WIB.
  return new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
}

export default async function DusunFormPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("master.manage");
  const { id } = await params;
  const isNew = id === "baru";
  const d = isNew ? null : await prisma.dusun.findUnique({ where: { id } });
  if (!isNew && !d) notFound();
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            MASTER DATA
          </div>
          <h1>{isNew ? "Tambah Dusun" : `Ubah ${d!.name}`}</h1>
        </div>
        <Link className="text-link" href="/admin/dusun">
          ← Kembali ke daftar
        </Link>
      </div>
      <ActionForm action={saveDusun} submitLabel={isNew ? "Tambah Dusun" : "Simpan Perubahan"}>
        {d && <input type="hidden" name="id" value={d.id} />}
        <div className="form-row">
          <label>
            Nama dusun *
            <input name="name" required maxLength={80} defaultValue={d?.name} placeholder="mis. Dusun Sukamaju" />
          </label>
          <label>
            Slug
            <input name="slug" maxLength={80} defaultValue={d?.slug} />
            <small className="field-help">Kosongkan untuk dibuat otomatis dari nama.</small>
          </label>
        </div>
        <div className="form-row">
          <label>
            Jumlah RW
            <input name="rwCount" type="number" min={0} max={100} defaultValue={d?.rwCount ?? ""} />
          </label>
          <label>
            Jumlah RT
            <input name="rtCount" type="number" min={0} max={200} defaultValue={d?.rtCount ?? ""} />
          </label>
        </div>
        <div className="form-row">
          <label>
            Urutan tampil
            <input name="displayOrder" type="number" min={0} max={999} defaultValue={d?.displayOrder ?? 0} />
          </label>
          <label className="checkbox-label" style={{ alignSelf: "end" }}>
            <input type="checkbox" name="isActive" defaultChecked={d?.isActive ?? true} />
            <span>Dusun aktif (wajib melapor)</span>
          </label>
        </div>
        <h3 style={{ marginTop: 30 }}>Data awal penduduk</h3>
        <small className="field-help">
          Diisi sekali dari data resmi (mis. profil desa atau data kependudukan terakhir). Jumlah terkini dihitung otomatis dari data
          ini ditambah kelahiran dan pindah masuk, dikurangi kematian dan pindah keluar pada laporan yang disetujui setelah tanggal
          ini. Perubahan di sini tercatat di riwayat.
        </small>
        <div className="form-row">
          <label>
            Penduduk laki-laki
            <input name="baselineMale" type="number" min={0} max={100000} defaultValue={d?.baselineMale ?? 0} />
          </label>
          <label>
            Penduduk perempuan
            <input name="baselineFemale" type="number" min={0} max={100000} defaultValue={d?.baselineFemale ?? 0} />
          </label>
        </div>
        <div className="form-row">
          <label>
            Jumlah KK
            <input name="baselineHouseholds" type="number" min={0} max={100000} defaultValue={d?.baselineHouseholds ?? 0} />
          </label>
          <label>
            Tanggal data awal
            <input name="baselineDate" type="date" defaultValue={dateInput(d?.baselineDate)} />
          </label>
        </div>
      </ActionForm>
    </>
  );
}
