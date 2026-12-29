import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import ActionForm from "@/components/admin/ActionForm";
import ConfirmAction from "@/components/admin/ConfirmAction";
import { addDataItem, addDataSection, deleteDataItem, deleteDataSection, saveVillageData } from "@/actions/village-data";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { BUILT_IN_SECTIONS, UNIT_SUGGESTIONS } from "@/lib/data-sections";
import { POPULATION_KEYS, type GroupKey } from "@/lib/indicators";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { getInternalStats } from "@/lib/village-stats";

export const metadata: Metadata = { title: "Isi Data Desa" };

const POPULATION_KEY_SET = new Set<string>(Object.values(POPULATION_KEYS));
const nf = new Intl.NumberFormat("id-ID");

/** Bagian yang tampil di menu: bawaan (kelompok indikator / penduduk) atau buatan desa (DataSection). */
type Section = {
  slug: string;
  title: string;
  desc: string;
  icon: string;
  group?: GroupKey;
  customId?: string;
};

export default async function VillageDataPage({ searchParams }: { searchParams: Promise<{ bagian?: string }> }) {
  const user = await requireUser("data.input");
  const { bagian } = await searchParams;

  const [indicators, dusuns, customSections, stats] = await Promise.all([
    prisma.indicator.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
      select: {
        id: true,
        key: true,
        label: true,
        group: true,
        unit: true,
        isSystem: true,
        sectionId: true,
        directValue: { select: { value: true, updatedAt: true } },
      },
    }),
    prisma.dusun.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
    prisma.dataSection.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    getInternalStats(),
  ]);
  const items = indicators.filter((i) => !POPULATION_KEY_SET.has(i.key));
  const pop = new Map(stats.perDusun.map((d) => [d.id, d.population]));

  const sections: Section[] = [
    ...BUILT_IN_SECTIONS,
    ...customSections.map((c) => ({ slug: c.slug, title: c.name, desc: "Bagian tambahan desa", icon: "tag", customId: c.id })),
  ];
  const itemsOf = (s: Section) =>
    s.customId
      ? items.filter((i) => i.sectionId === s.customId)
      : s.group === "LAINNYA"
        ? items.filter((i) => i.group === "LAINNYA" && !i.sectionId)
        : s.group
          ? items.filter((i) => i.group === s.group)
          : [];
  const section = sections.find((s) => s.slug === bagian) ?? null;

  /* ───────────── Langkah 1: pilih jenis data ───────────── */
  if (!section) {
    return (
      <>
        <div className="admin-heading dm-heading">
          <div>
            <h1>Isi Data Desa</h1>
            <p>Pilih data yang ingin diisi.</p>
          </div>
          <Link className="text-link" href="/data-desa" target="_blank">
            Lihat di website <Icon name="diagonal" size={13} />
          </Link>
        </div>

        <nav className="dm-list" aria-label="Pilih jenis data">
          {sections.map((s) => {
            const list = itemsOf(s);
            const isPop = !s.group && !s.customId;
            const total = isPop ? dusuns.length : list.length;
            const done = isPop ? dusuns.filter((d) => pop.get(d.id)).length : list.filter((i) => i.directValue).length;
            // "Lainnya" tanpa isi tidak perlu tampil; bagian buatan desa tetap tampil walau kosong.
            if (s.group === "LAINNYA" && total === 0) return null;
            if (s.group && s.group !== "LAINNYA" && total === 0) return null;
            const pct = total ? Math.round((done / total) * 100) : 0;
            return (
              <Link key={s.slug} href={`/admin/isi-data?bagian=${s.slug}`} className="dm-row">
                <span className="dm-icon">
                  <Icon name={s.icon} size={17} />
                </span>
                <span className="dm-text">
                  <strong>{s.title}</strong>
                  <small>{total === 0 ? "Belum ada data · tambahkan" : s.desc}</small>
                </span>
                <span className={`dm-progress ${total > 0 && done === total ? "is-done" : ""}`}>
                  <small>
                    {done}/{total}
                  </small>
                  <i aria-hidden="true">
                    <b style={{ width: `${pct}%` }} />
                  </i>
                </span>
                <Icon name="chevron" size={16} className="dm-chevron" />
              </Link>
            );
          })}
        </nav>

        <details className="dm-add">
          <summary>
            <Icon name="plus" size={15} /> Tambah bagian baru
          </summary>
          <ActionForm action={addDataSection} submitLabel="Buat bagian" submitIcon="plus" className="dm-add-form">
            <label>
              Nama bagian
              <input name="name" required maxLength={60} placeholder="mis. Pertanian, Keagamaan, Kepemudaan" />
            </label>
          </ActionForm>
        </details>
      </>
    );
  }

  /* ───────────── Langkah 2: isi angka bagian terpilih ───────────── */
  const isPop = !section.group && !section.customId;
  const list = itemsOf(section);
  const extras = list.filter((i) => !i.isSystem);
  return (
    <>
      <div className="admin-heading dm-heading">
        <div>
          <Link className="dm-back" href="/admin/isi-data">
            ← Isi Data Desa
          </Link>
          <h1>{section.title}</h1>
          <p>{isPop ? "Jumlah penduduk tiap dusun saat ini." : "Ketik angka total untuk satu desa."}</p>
        </div>
      </div>

      {(isPop ? dusuns.length > 0 : list.length > 0) ? (
        <ActionForm action={saveVillageData} submitLabel="Simpan" className="dm-form">
          <input type="hidden" name="_bagian" value={section.title} />
          {isPop ? (
            <div className="table-scroll">
              <table className="dm-pop">
                <thead>
                  <tr>
                    <th>Dusun</th>
                    <th>Laki-laki</th>
                    <th>Perempuan</th>
                    <th>KK</th>
                  </tr>
                </thead>
                <tbody>
                  {dusuns.map((d) => {
                    const p = pop.get(d.id);
                    return (
                      <tr key={d.id}>
                        <td>{d.name}</td>
                        <td>
                          <input name={`p_${d.id}_m`} type="number" inputMode="numeric" min={0} step={1} defaultValue={p?.male ?? ""} aria-label={`${d.name}, laki-laki`} />
                        </td>
                        <td>
                          <input name={`p_${d.id}_f`} type="number" inputMode="numeric" min={0} step={1} defaultValue={p?.female ?? ""} aria-label={`${d.name}, perempuan`} />
                        </td>
                        <td>
                          <input name={`p_${d.id}_kk`} type="number" inputMode="numeric" min={0} step={1} defaultValue={p?.households ?? ""} aria-label={`${d.name}, jumlah KK`} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {pop.size > 0 && (
                <p className="dm-total">
                  Total desa: <strong>{nf.format([...pop.values()].reduce((s, p) => s + (p?.total ?? 0), 0))} jiwa</strong>
                </p>
              )}
            </div>
          ) : (
            <div className="dm-fields">
              {list.map((ind) => (
                <label key={ind.key} className="dm-field">
                  <span className="dm-field-label">
                    {ind.label}
                    {ind.directValue && <small>{formatDate(ind.directValue.updatedAt)}</small>}
                  </span>
                  <span className="dm-input">
                    <input name={`v_${ind.key}`} type="number" inputMode="numeric" min={0} step={1} defaultValue={ind.directValue?.value ?? ""} placeholder="0" />
                    <em>{ind.unit}</em>
                  </span>
                </label>
              ))}
            </div>
          )}
        </ActionForm>
      ) : (
        <div className="dm-empty">
          <Icon name="list" size={22} />
          <p>
            {isPop ? (
              can(user.role, "master.manage") ? (
                <>
                  Belum ada dusun.{" "}
                  <Link className="text-link" href="/admin/dusun/baru">
                    Tambahkan dusun
                  </Link>
                </>
              ) : (
                "Belum ada dusun. Minta Operator Desa menambahkannya."
              )
            ) : (
              "Belum ada data di bagian ini. Tambahkan lewat tombol di bawah."
            )}
          </p>
        </div>
      )}

      {!isPop && (
        <details className="dm-add" open={list.length === 0}>
          <summary>
            <Icon name="plus" size={15} /> Tambah data baru
          </summary>
          <ActionForm action={addDataItem} submitLabel="Tambah" submitIcon="plus" className="dm-add-form">
            <input type="hidden" name="bagian" value={section.slug} />
            <div className="dm-add-grid">
              <label>
                Nama data
                <input name="label" required maxLength={80} placeholder="mis. Penerima bantuan pupuk" />
              </label>
              <label>
                Satuan
                <input name="unit" maxLength={20} list="dm-units" placeholder="orang" />
              </label>
            </div>
            <datalist id="dm-units">
              {UNIT_SUGGESTIONS.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
            <label className="checkbox-label">
              <input type="checkbox" name="publicVisible" defaultChecked />
              <span>Tampilkan di halaman Data Desa website</span>
            </label>
          </ActionForm>
        </details>
      )}

      {(extras.length > 0 || (section.customId && list.length === 0)) && (
        <details className="dm-add dm-manage">
          <summary>
            <Icon name="settings" size={15} /> Kelola data tambahan
          </summary>
          <ul>
            {extras.map((i) => (
              <li key={i.id}>
                <span>
                  {i.label} <small>({i.unit})</small>
                </span>
                <ConfirmAction
                  action={deleteDataItem}
                  fields={{ id: i.id, bagian: section.slug }}
                  triggerLabel={`Hapus data ${i.label}`}
                  icon="trash"
                  title={`Hapus "${i.label}"?`}
                  message="Data ini dan angkanya tidak akan tampil lagi di website."
                  confirmText="Ya, Hapus"
                />
              </li>
            ))}
            {section.customId && list.length === 0 && (
              <li>
                <span>Hapus bagian “{section.title}”</span>
                <ConfirmAction
                  action={deleteDataSection}
                  fields={{ id: section.customId }}
                  triggerLabel={`Hapus bagian ${section.title}`}
                  icon="trash"
                  title={`Hapus bagian "${section.title}"?`}
                  message="Bagian ini akan dihapus dari menu Isi Data Desa."
                  confirmText="Ya, Hapus"
                />
              </li>
            )}
          </ul>
        </details>
      )}
    </>
  );
}
