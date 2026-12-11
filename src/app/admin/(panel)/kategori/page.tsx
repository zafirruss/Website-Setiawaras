import type { Metadata } from "next";
import Icon from "@/components/Icon";
import ConfirmAction from "@/components/admin/ConfirmAction";
import { createCategory, deleteCategory } from "@/actions/admin";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";

export const metadata: Metadata = { title: "Kategori" };

const GROUPS = [
  { type: "BUDAYA", label: "Kategori Sejarah & Budaya", example: "mis. Tradisi, Kesenian, Cerita Rakyat" },
  { type: "UMKM", label: "Kategori UMKM", example: "mis. Kuliner, Kerajinan, Pertanian" },
  { type: "WISATA", label: "Kategori Wisata", example: "mis. Wisata Alam, Agrowisata" },
] as const;

export default async function CategoriesPage() {
  const user = await requireUser("content.edit");
  const manage = can(user.role, "content.publish");
  const categories = await prisma.contentCategory.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { cultureArticles: true, umkms: true, tourismPlaces: true } } },
  });
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            PENGATURAN KONTEN
          </div>
          <h1>Kategori</h1>
          <p>Kategori dipakai sebagai filter di halaman publik. {manage ? "" : "Hanya Operator Desa, Kepala Desa, dan Super Admin yang dapat mengubah kategori."}</p>
        </div>
      </div>
      {GROUPS.map((g) => (
        <div className="admin-panel" key={g.type} style={{ marginBottom: 24 }}>
          <div className="panel-heading">
            <h2>{g.label}</h2>
          </div>
          <ul className="category-list">
            {categories
              .filter((c) => c.type === g.type)
              .map((c) => {
                const used = c._count.cultureArticles + c._count.umkms + c._count.tourismPlaces;
                return (
                  <li key={c.id}>
                    <span>
                      {c.name} <small>({used} konten)</small>
                    </span>
                    {manage && (
                      <ConfirmAction
                        action={deleteCategory}
                        fields={{ id: c.id }}
                        triggerLabel={`Hapus kategori ${c.name}`}
                        icon="trash"
                        title="Hapus kategori?"
                        message={used > 0 ? "Kategori masih dipakai konten dan tidak dapat dihapus." : "Kategori akan dihapus permanen."}
                        confirmText="Ya, Hapus"
                      />
                    )}
                  </li>
                );
              })}
            {categories.filter((c) => c.type === g.type).length === 0 && <li className="muted">Belum ada kategori.</li>}
          </ul>
          {manage && (
            <form action={createCategory} className="inline-form">
              <input type="hidden" name="type" value={g.type} />
              <input name="name" required minLength={2} maxLength={60} placeholder={`Nama kategori baru (${g.example})`} aria-label={`Nama kategori baru untuk ${g.label}`} />
              <button className="button" type="submit">
                <Icon name="plus" size={16} /> Tambah
              </button>
            </form>
          )}
        </div>
      ))}
    </>
  );
}
