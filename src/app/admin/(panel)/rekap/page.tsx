import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { loadRekap } from "@/lib/rekap";
import { REPORT_STATUS_CLASS, REPORT_STATUS_LABEL } from "@/lib/report-access";
import { currentWeek, parseWeekKey, shiftWeek, weekKey, weekLabel } from "@/lib/week";
import { formatDateTime, whatsappHref } from "@/lib/utils";

export const metadata: Metadata = { title: "Rekap Dusun" };

const KEY_COLUMNS = [
  { key: "balita_terdata", label: "Balita terdata" },
  { key: "balita_stunting", label: "Stunting" },
  { key: "ibu_hamil", label: "Ibu hamil" },
];
const DISEASE = ["kasus_baru_ispa", "kasus_baru_diare", "kasus_baru_dbd", "kasus_baru_lainnya"];

export default async function RekapPage({ searchParams }: { searchParams: Promise<{ minggu?: string }> }) {
  const user = await requireUser("rekap.view");
  const cur = currentWeek();
  // Bawaan: minggu lalu (minggu terakhir yang sudah berakhir).
  const w = parseWeekKey((await searchParams).minggu) ?? shiftWeek(cur.year, cur.week, -1);
  const { rows } = await loadRekap(w);
  // Perangkat Desa (baca saja) hanya melihat angka dari laporan yang sudah disetujui.
  const approvedOnly = !can(user.role, "report.viewAll");
  const remind = can(user.role, "report.review");
  const missing = rows.filter((r) => !r.report || r.report.status === "DRAFT");
  const prevKey = (() => {
    const p = shiftWeek(w.year, w.week, -1);
    return weekKey(p.year, p.week);
  })();
  const nextW = shiftWeek(w.year, w.week, 1);
  const canNext = nextW.year < cur.year || (nextW.year === cur.year && nextW.week <= cur.week);

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            REKAP INTERNAL
          </div>
          <h1>Rekap Dusun</h1>
          <p>Rincian per dusun hanya untuk internal pemerintah desa; dashboard publik hanya menampilkan agregat desa.</p>
        </div>
        {can(user.role, "rekap.export") && (
          <a className="button" href={`/admin/rekap-csv?minggu=${weekKey(w.year, w.week)}`} download>
            <Icon name="download" size={17} />
            Ekspor CSV
          </a>
        )}
      </div>

      <div className="admin-panel">
        <form className="filter-bar" method="get">
          <Link className="button outline" href={`?minggu=${prevKey}`}>
            ← Minggu sebelumnya
          </Link>
          <input name="minggu" type="week" defaultValue={weekKey(w.year, w.week)} aria-label="Pilih minggu" />
          <button className="button outline" type="submit">
            Tampilkan
          </button>
          {canNext && (
            <Link className="button outline" href={`?minggu=${weekKey(nextW.year, nextW.week)}`}>
              Minggu berikutnya →
            </Link>
          )}
        </form>
        <h2 style={{ marginBottom: 16 }}>{weekLabel(w.year, w.week)}</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Dusun</th>
                <th>Status</th>
                <th>Ketepatan waktu</th>
                {KEY_COLUMNS.map((c) => (
                  <th key={c.key}>{c.label}</th>
                ))}
                <th>Kasus penyakit</th>
                <th>Kepatuhan 8 minggu</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const visible = r.report && (!approvedOnly || r.report.status === "APPROVED");
                const v = (k: string) => (visible && r.values[k] !== undefined ? r.values[k] : "–");
                const disease = visible ? DISEASE.reduce((s, k) => s + (r.values[k] ?? 0), 0) : "–";
                return (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.name}</strong>
                      <small>{r.heads.map((h) => h.name).join(", ") || "belum ada akun Kepala Dusun"}</small>
                    </td>
                    <td>
                      {r.report ? (
                        <Link href={`/admin/laporan/${r.report.id}`}>
                          <span className={`status-badge ${REPORT_STATUS_CLASS[r.report.status]}`}>{REPORT_STATUS_LABEL[r.report.status]}</span>
                        </Link>
                      ) : (
                        <span className="status-badge rejected">Belum melapor</span>
                      )}
                    </td>
                    <td>
                      {r.report?.submittedAt ? (
                        <>
                          {r.late ? <span className="field-error">Terlambat</span> : "Tepat waktu"}
                          <small>{formatDateTime(r.report.submittedAt)}</small>
                        </>
                      ) : (
                        "–"
                      )}
                    </td>
                    {KEY_COLUMNS.map((c) => (
                      <td key={c.key}>{v(c.key)}</td>
                    ))}
                    <td>{disease}</td>
                    <td>
                      {r.compliance.submitted}/{r.compliance.weeks} terkirim
                      <small>{r.compliance.onTime} tepat waktu</small>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && <p className="muted">Belum ada dusun aktif.</p>}
        </div>
        {approvedOnly && <p className="muted" style={{ marginTop: 12 }}>Angka hanya ditampilkan untuk laporan yang sudah disetujui.</p>}
      </div>

      {missing.length > 0 && (
        <div className="admin-panel" style={{ marginTop: 24 }}>
          <div className="panel-heading">
            <h2>Dusun Belum Melapor ({missing.length})</h2>
          </div>
          <ul className="category-list">
            {missing.map((r) => {
              const phone = r.heads.find((h) => h.phone)?.phone;
              return (
                <li key={r.id}>
                  <span>
                    {r.name} <small>{r.report ? "masih draft" : "belum dibuat"}</small>
                  </span>
                  {remind && phone ? (
                    <a
                      className="text-link"
                      target="_blank"
                      rel="noopener noreferrer"
                      href={`${whatsappHref(phone)}?text=${encodeURIComponent(`Mengingatkan laporan mingguan ${r.name} untuk ${weekLabel(w.year, w.week)} belum dikirim. Mohon dikirim lewat website desa. Terima kasih.`)}`}
                    >
                      <Icon name="phone" size={14} /> Ingatkan via WhatsApp
                    </a>
                  ) : remind ? (
                    <small>nomor telepon Kepala Dusun belum diisi</small>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}
