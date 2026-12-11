import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ActionForm from "@/components/admin/ActionForm";
import { saveIndicator } from "@/actions/master";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { GROUP_LABEL, GROUP_ORDER, KIND_LABEL } from "@/lib/indicators";

export const metadata: Metadata = { title: "Ubah Indikator" };

export default async function IndicatorFormPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("master.manage");
  const { id } = await params;
  const isNew = id === "baru";
  const r = isNew ? null : await prisma.indicator.findUnique({ where: { id } });
  if (!isNew && !r) notFound();
  const locked = Boolean(r?.isSystem);
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            MASTER DATA
          </div>
          <h1>{isNew ? "Tambah Indikator" : `Ubah: ${r!.label}`}</h1>
        </div>
        <Link className="text-link" href="/admin/indikator">
          ← Kembali ke daftar
        </Link>
      </div>
      <ActionForm action={saveIndicator} submitLabel={isNew ? "Tambah Indikator" : "Simpan Perubahan"}>
        {r && <input type="hidden" name="id" value={r.id} />}
        <div className="form-row">
          <label>
            Label *
            <input name="label" required maxLength={120} defaultValue={r?.label} />
          </label>
          <label>
            Kunci *
            <input name="key" required maxLength={60} defaultValue={r?.key} disabled={locked} pattern="[a-z][a-z0-9_]{1,59}" />
            <small className="field-help">{locked ? "Indikator bawaan: kunci tidak dapat diubah." : "Huruf kecil, angka, garis bawah. Contoh: kasus_baru_tbc"}</small>
          </label>
        </div>
        <label>
          Teks bantu
          <input name="description" maxLength={300} defaultValue={r?.description ?? ""} />
        </label>
        <div className="form-row">
          <label>
            Kelompok
            <select name="group" defaultValue={r?.group ?? "KESEHATAN"} disabled={locked}>
              {GROUP_ORDER.map((g) => (
                <option key={g} value={g}>
                  {GROUP_LABEL[g]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Jenis
            <select name="kind" defaultValue={r?.kind ?? "FLOW"} disabled={locked}>
              <option value="FLOW">{KIND_LABEL.FLOW} (dijumlahkan antar minggu)</option>
              <option value="STOCK">{KIND_LABEL.STOCK} (memakai nilai terbaru)</option>
            </select>
          </label>
        </div>
        <div className="form-row">
          <label>
            Satuan *
            <input name="unit" required maxLength={20} defaultValue={r?.unit ?? "orang"} />
          </label>
          <label>
            Urutan
            <input name="sortOrder" type="number" min={0} max={9999} defaultValue={r?.sortOrder ?? 100} />
          </label>
        </div>
        <div className="form-row">
          <label>
            Nilai minimum
            <input name="minValue" type="number" min={0} defaultValue={r?.minValue ?? 0} />
          </label>
          <label>
            Nilai maksimum wajar
            <input name="maxValue" type="number" min={1} defaultValue={r?.maxValue ?? 500} />
            <small className="field-help">Nilai di atas batas ini ditolak saat laporan disimpan.</small>
          </label>
        </div>
        <div className="check-group" style={{ marginTop: 20 }}>
          <label className="checkbox-label">
            <input type="checkbox" name="required" defaultChecked={r?.required ?? true} />
            <span>Wajib diisi (angka 0 sah; kosong tidak sah saat dikirim)</span>
          </label>
          <label className="checkbox-label">
            <input type="checkbox" name="publicVisible" defaultChecked={r?.publicVisible ?? false} />
            <span>Tampilkan agregat desa di dashboard publik</span>
          </label>
          <label className="checkbox-label">
            <input type="checkbox" name="sensitive" defaultChecked={r?.sensitive ?? false} />
            <span>Sensitif: total 1–4 ditampilkan “&lt; 5” di publik</span>
          </label>
          <label className="checkbox-label">
            <input type="checkbox" name="isActive" defaultChecked={r?.isActive ?? true} />
            <span>Aktif (muncul di formulir laporan)</span>
          </label>
        </div>
      </ActionForm>
    </>
  );
}
