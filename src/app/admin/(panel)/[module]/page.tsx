import Link from "next/link";
import { notFound } from "next/navigation";
import Icon from "@/components/Icon";
import ConfirmAction from "@/components/admin/ConfirmAction";
import { changeStatus, deleteContent } from "@/actions/content";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getModule } from "@/lib/modules";
import { can } from "@/lib/permissions";
import { dusunLabel, formatDate } from "@/lib/utils";

/* eslint-disable @typescript-eslint/no-explicit-any */

const PAGE = 20;
const STATUS_LABEL: Record<string, string> = { DRAFT: "Draft", PUBLISHED: "Diterbitkan", ARCHIVED: "Diarsipkan" };

export async function generateMetadata({ params }: { params: Promise<{ module: string }> }) {
  const mod = getModule((await params).module);
  return { title: mod?.label ?? "Modul" };
}

export default async function ModuleListPage({
  params,
  searchParams,
}: {
  params: Promise<{ module: string }>;
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const user = await requireUser("content.edit");
  const mod = getModule((await params).module);
  if (!mod) notFound();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const status = ["DRAFT", "PUBLISHED", "ARCHIVED"].includes(sp.status ?? "") ? sp.status : undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  const where: any = {};
  if (status) where.status = status;
  if (q) where[mod.titleField] = { contains: q, mode: "insensitive" };
  const include = mod.categoryType
    ? { category: true }
    : mod.key === "galeri"
      ? { media: true }
      : mod.key === "berita"
        ? { dusun: { select: { name: true } } }
        : undefined;
  const delegate = (prisma as any)[mod.model];
  const [rows, total] = await Promise.all([
    delegate.findMany({
      where,
      include,
      orderBy: { [mod.sortField]: mod.sortDir },
      skip: (page - 1) * PAGE,
      take: PAGE,
    }),
    delegate.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const mayArchive = can(user.role, "content.publish");
  const mayDelete = can(user.role, "content.delete");
  const previewable = Boolean(mod.publicPath) && mod.key !== "galeri";
  const qs = (p: number) => {
    const s = new URLSearchParams();
    if (q) s.set("q", q);
    if (status) s.set("status", status);
    if (p > 1) s.set("page", String(p));
    const str = s.toString();
    return str ? `?${str}` : "";
  };

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            {mod.priority === "P0" ? "MODUL WAJIB" : "MODUL TAMBAHAN"}
          </div>
          <h1>{mod.label}</h1>
          {mod.intro && <p>{mod.intro}</p>}
        </div>
        <Link className="button" href={`/admin/${mod.key}/new`}>
          <Icon name="plus" size={17} />
          {mod.addLabel}
        </Link>
      </div>

      <div className="admin-panel">
        <form className="filter-bar" method="get" role="search">
          <label className="search-field">
            <Icon name="search" size={17} />
            <input aria-label="Cari" name="q" defaultValue={q} placeholder="Cari judul…" />
          </label>
          <select name="status" defaultValue={status ?? ""} aria-label="Filter status">
            <option value="">Semua status</option>
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Diterbitkan</option>
            <option value="ARCHIVED">Diarsipkan</option>
          </select>
          <button className="button outline" type="submit">
            Terapkan
          </button>
        </form>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Judul</th>
                <th>Status</th>
                <th>{mod.requiresVerification ? "Verifikasi" : mod.key === "galeri" ? "Izin foto" : "Diperbarui"}</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r: any) => {
                const title = String(r[mod.titleField] ?? "");
                const subtitle =
                  mod.subtitleField === "categoryName"
                    ? r.category?.name
                    : mod.subtitleField === "dusunName"
                      ? r.dusun
                        ? dusunLabel(r.dusun.name)
                        : "Tingkat desa"
                      : mod.subtitleField
                        ? r[mod.subtitleField]
                        : null;
                return (
                  <tr key={r.id}>
                    <td>
                      <strong>{title}</strong>
                      {subtitle ? <small>{String(subtitle)}</small> : null}
                    </td>
                    <td>
                      <span className={`status-badge ${String(r.status).toLowerCase()}`}>{STATUS_LABEL[r.status]}</span>
                    </td>
                    <td>
                      {mod.requiresVerification
                        ? r.verifiedBy
                          ? `${r.verifiedBy}${r.verifiedAt ? ` · ${formatDate(r.verifiedAt)}` : ""}`
                          : "Belum ditinjau"
                        : mod.key === "galeri"
                          ? r.consentConfirmed
                            ? "Dikonfirmasi"
                            : "Belum"
                          : formatDate(r.updatedAt)}
                    </td>
                    <td>
                      <div className="table-actions">
                        <Link href={`/admin/${mod.key}/${r.id}`} aria-label={`Edit ${title}`} title="Edit">
                          <Icon name="edit" size={17} />
                        </Link>
                        {previewable && (
                          <Link href={`/admin/preview/${mod.key}/${r.id}`} target="_blank" aria-label={`Pratinjau ${title}`} title="Pratinjau">
                            <Icon name="search" size={17} />
                          </Link>
                        )}
                        {mayArchive && r.status !== "ARCHIVED" && (
                          <ConfirmAction
                            action={changeStatus}
                            fields={{ _module: mod.key, _id: r.id, _to: "ARCHIVED" }}
                            triggerLabel={`Arsipkan ${title}`}
                            icon="file"
                            title="Arsipkan konten?"
                            message="Konten akan disembunyikan dari website, tetapi datanya tetap tersimpan dan bisa dipulihkan."
                            confirmText="Ya, Arsipkan"
                          />
                        )}
                        {mayArchive && r.status === "ARCHIVED" && (
                          <>
                            <ConfirmAction
                              action={changeStatus}
                              fields={{ _module: mod.key, _id: r.id, _to: "DRAFT" }}
                              triggerLabel={`Pulihkan ${title}`}
                              icon="check"
                              title="Pulihkan sebagai draft?"
                              message="Konten kembali menjadi draft dan belum tampil di website sampai diterbitkan."
                              confirmText="Ya, Pulihkan"
                            />
                            {mayDelete && (
                            <ConfirmAction
                              action={deleteContent}
                              fields={{ _module: mod.key, _id: r.id }}
                              triggerLabel={`Hapus permanen ${title}`}
                              icon="trash"
                              title="Hapus permanen?"
                              message="Tindakan ini tidak dapat dibatalkan. Pastikan Anda sudah memiliki cadangan bila diperlukan."
                              confirmText="Ya, Hapus"
                            />
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className="empty-state">
              <Icon name="file" size={32} />
              <h3>Belum ada data</h3>
              <p>{q || status ? "Ubah pencarian atau filter Anda." : `Mulai dengan menekan “${mod.addLabel}”.`}</p>
            </div>
          )}
        </div>
        <div className="table-footer">
          {total} data · halaman {page} dari {pages}
          {pages > 1 && (
            <span className="table-pager">
              {page > 1 && <Link href={qs(page - 1) || "?"}>← Sebelumnya</Link>}
              {page < pages && <Link href={qs(page + 1)}>Berikutnya →</Link>}
            </span>
          )}
        </div>
      </div>
    </>
  );
}
