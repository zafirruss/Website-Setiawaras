import Link from "next/link";
import { notFound } from "next/navigation";
import AdminForm from "@/components/admin/AdminForm";
import { saveContent } from "@/actions/content";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { loadFormOptions, mediaMap, toInitial } from "@/lib/admin-data";
import { getModule } from "@/lib/modules";

/* eslint-disable @typescript-eslint/no-explicit-any */

const INCLUDE: Record<string, any> = {
  "tanaman-obat": { healthIssues: true },
  evakuasi: { assemblyPoints: { orderBy: { displayOrder: "asc" } }, downloadMedia: true },
  galeri: { media: true },
};

export default async function EditContentPage({ params }: { params: Promise<{ module: string; id: string }> }) {
  const user = await requireUser("content.edit");
  const { module, id } = await params;
  const mod = getModule(module);
  if (!mod) notFound();
  const row = await (prisma as any)[mod.model].findUnique({ where: { id }, include: INCLUDE[mod.key] });
  if (!row) notFound();
  const options = await loadFormOptions(mod);
  const title = String(row[mod.titleField] ?? "");
  const previewable = Boolean(mod.publicPath) && mod.key !== "galeri";
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            EDIT {mod.singular.toUpperCase()}
          </div>
          <h1>{title}</h1>
        </div>
        <div className="table-actions">
          {previewable && (
            <Link className="button outline" href={`/admin/preview/${mod.key}/${id}`} target="_blank">
              Pratinjau
            </Link>
          )}
          <Link className="text-link" href={`/admin/${mod.key}`}>
            ← Kembali ke daftar
          </Link>
        </div>
      </div>
      <AdminForm
        fields={mod.fields}
        initial={toInitial(mod.fields, row)}
        action={saveContent}
        hidden={{ _module: mod.key, _id: id }}
        role={user.role}
        options={options}
        media={mediaMap(row)}
        status={row.status}
        cancelHref={`/admin/${mod.key}`}
        intro={mod.intro}
        safety={mod.safety}
      />
    </>
  );
}
