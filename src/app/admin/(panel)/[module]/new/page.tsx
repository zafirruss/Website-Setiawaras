import Link from "next/link";
import { notFound } from "next/navigation";
import AdminForm from "@/components/admin/AdminForm";
import { saveContent } from "@/actions/content";
import { requireUser } from "@/lib/auth";
import { loadFormOptions, toInitial } from "@/lib/admin-data";
import { getModule } from "@/lib/modules";

export default async function NewContentPage({ params }: { params: Promise<{ module: string }> }) {
  const user = await requireUser("content.edit");
  const mod = getModule((await params).module);
  if (!mod) notFound();
  const options = await loadFormOptions(mod);
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            TAMBAH BARU
          </div>
          <h1>{mod.addLabel}</h1>
        </div>
        <Link className="text-link" href={`/admin/${mod.key}`}>
          ← Kembali ke daftar
        </Link>
      </div>
      <AdminForm
        fields={mod.fields}
        initial={toInitial(mod.fields, null)}
        action={saveContent}
        hidden={{ _module: mod.key }}
        role={user.role}
        options={options}
        media={{}}
        status="DRAFT"
        cancelHref={`/admin/${mod.key}`}
        intro={mod.intro}
        safety={mod.safety}
      />
    </>
  );
}
