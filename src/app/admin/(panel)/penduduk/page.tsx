import type { Metadata } from "next";
import ActionForm from "@/components/admin/ActionForm";
import { addAdjustment } from "@/actions/population";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getInternalStats } from "@/lib/village-stats";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Koreksi Penduduk" };

const nf = new Intl.NumberFormat("id-ID");
const sign = (n: number) => (n > 0 ? `+${nf.format(n)}` : nf.format(n));

export default async function PopulationPage() {
  await requireUser("population.adjust");
  const [stats, dusuns, adjustments] = await Promise.all([
    getInternalStats(),
    prisma.dusun.findMany({ where: { isActive: true }, orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, baselineDate: true } }),
    prisma.populationAdjustment.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { dusun: { select: { name: true } }, createdBy: { select: { name: true } } },
    }),
  ]);
  const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            DATA DESA
          </div>
          <h1>Koreksi Penduduk</h1>
          <p>
            Jumlah penduduk dihitung otomatis: data awal dusun + kelahiran dan pindah masuk − kematian dan pindah keluar dari laporan
            yang disetujui. Gunakan koreksi resmi bila ada selisih dengan data kependudukan (mis. hasil pemutakhiran). Setiap koreksi
            tercatat di riwayat.
          </p>
        </div>
      </div>

      <div className="admin-panel" style={{ marginBottom: 24 }}>
        <div className="panel-heading">
          <h2>Jumlah Penduduk Terkini per Dusun (internal)</h2>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Dusun</th>
                <th>Laki-laki</th>
                <th>Perempuan</th>
                <th>Total</th>
                <th>KK</th>
              </tr>
            </thead>
            <tbody>
              {stats.perDusun.map((d) => (
                <tr key={d.id}>
                  <td>
                    <strong>{d.name}</strong>
                  </td>
                  {d.population ? (
                    <>
                      <td>{nf.format(d.population.male)}</td>
                      <td>{nf.format(d.population.female)}</td>
                      <td>
                        <strong>{nf.format(d.population.total)}</strong>
                      </td>
                      <td>{nf.format(d.population.households)}</td>
                    </>
                  ) : (
                    <td colSpan={4}>
                      <small>Data awal belum diisi (menu Dusun)</small>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ActionForm action={addAdjustment} submitLabel="Simpan Koreksi">
        <h2>Tambah Koreksi</h2>
        <div className="form-row">
          <label>
            Dusun *
            <select name="dusunId" required defaultValue="">
              <option value="" disabled>
                Pilih dusun…
              </option>
              {dusuns.map((d) => (
                <option key={d.id} value={d.id} disabled={!d.baselineDate}>
                  {d.name}
                  {d.baselineDate ? "" : " (data awal belum diisi)"}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tanggal berlaku *
            <input name="effectiveDate" type="date" required max={today} defaultValue={today} />
          </label>
        </div>
        <div className="form-row">
          <label>
            Koreksi laki-laki
            <input name="maleDelta" type="number" defaultValue={0} />
            <small className="field-help">Positif menambah, negatif mengurangi.</small>
          </label>
          <label>
            Koreksi perempuan
            <input name="femaleDelta" type="number" defaultValue={0} />
          </label>
        </div>
        <label>
          Koreksi jumlah KK
          <input name="householdDelta" type="number" defaultValue={0} />
        </label>
        <label>
          Alasan *
          <textarea name="reason" required minLength={10} maxLength={500} rows={3} placeholder="mis. Penyesuaian dengan data kependudukan Disdukcapil per 1 Desember" />
        </label>
      </ActionForm>

      {adjustments.length > 0 && (
        <div className="admin-panel" style={{ marginTop: 24 }}>
          <div className="panel-heading">
            <h2>Riwayat Koreksi</h2>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Dusun</th>
                  <th>Berlaku</th>
                  <th>L / P / KK</th>
                  <th>Alasan</th>
                  <th>Oleh</th>
                </tr>
              </thead>
              <tbody>
                {adjustments.map((a) => (
                  <tr key={a.id}>
                    <td>{a.dusun.name}</td>
                    <td>{formatDate(a.effectiveDate)}</td>
                    <td>
                      {sign(a.maleDelta)} / {sign(a.femaleDelta)} / {sign(a.householdDelta)}
                    </td>
                    <td style={{ whiteSpace: "normal" }}>{a.reason}</td>
                    <td>
                      {a.createdBy?.name ?? "—"}
                      <small>{formatDateTime(a.createdAt)}</small>
                    </td>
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
