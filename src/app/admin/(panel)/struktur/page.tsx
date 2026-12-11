import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import ConfirmAction from "@/components/admin/ConfirmAction";
import { deleteOfficial } from "@/actions/officials";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { buildTree, type Tree } from "@/lib/officials";

export const metadata: Metadata = { title: "Struktur Pemerintahan" };

const STATUS: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: "Draft", cls: "" },
  PUBLISHED: { label: "Terbit", cls: "published" },
  ARCHIVED: { label: "Arsip", cls: "archived" },
};

type Row = { id: string; parentId: string | null; displayOrder: number; name: string; position: string; status: string; dusun: { name: string } | null };

function Branch({ nodes, level }: { nodes: Tree<Row>[]; level: number }) {
  return (
    <ul className={level === 0 ? "admin-tree" : undefined}>
      {nodes.map((n) => (
        <li key={n.id}>
          <div className="admin-tree-row">
            <span>
              <strong>{n.position}</strong>
              <small>
                {n.name}
                {n.dusun ? ` · ${n.dusun.name}` : ""}
              </small>
            </span>
            <span className={`status-badge ${STATUS[n.status].cls}`}>{STATUS[n.status].label}</span>
            <span className="table-actions">
              <Link href={`/admin/struktur/${n.id}`} aria-label={`Ubah ${n.position}`} title="Ubah">
                <Icon name="edit" size={16} />
              </Link>
              <Link href={`/admin/struktur/baru?atasan=${n.id}`} aria-label={`Tambah bawahan ${n.position}`} title="Tambah bawahan">
                <Icon name="plus" size={16} />
              </Link>
              {n.status === "ARCHIVED" && (
                <ConfirmAction
                  action={deleteOfficial}
                  fields={{ id: n.id }}
                  triggerLabel={`Hapus ${n.position}`}
                  icon="trash"
                  title="Hapus jabatan?"
                  message="Data dihapus permanen. Bawahannya dipindah ke atasan jabatan ini."
                  confirmText="Ya, Hapus"
                />
              )}
            </span>
          </div>
          {n.children.length > 0 && <Branch nodes={n.children} level={level + 1} />}
        </li>
      ))}
    </ul>
  );
}

export default async function StructureAdminPage() {
  await requireUser("struktur.manage");
  const rows = await prisma.villageOfficial.findMany({
    select: { id: true, parentId: true, displayOrder: true, name: true, position: true, status: true, dusun: { select: { name: true } } },
  });
  const tree = buildTree(rows);
  const published = rows.filter((r) => r.status === "PUBLISHED").length;
  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            PROFIL DESA
          </div>
          <h1>Struktur Pemerintahan</h1>
          <p>
            Bagan dari Kepala Desa ke bawah, tampil di halaman publik “Struktur Pemerintahan” (hanya yang berstatus Terbit). Sesuaikan
            dengan Peraturan Desa/SOTK. Foto dan kontak hanya tampil bila ada persetujuan yang bersangkutan.
          </p>
        </div>
        <div className="table-actions">
          <Link className="button outline" href="/struktur-pemerintahan" target="_blank">
            Lihat halaman publik
          </Link>
          <Link className="button" href="/admin/struktur/baru">
            <Icon name="plus" size={17} />
            Tambah Jabatan
          </Link>
        </div>
      </div>
      <div className="admin-panel">
        <div className="panel-heading">
          <h2>Pratinjau Bagan</h2>
          <small className="muted">
            {rows.length} jabatan · {published} terbit
          </small>
        </div>
        {tree.length ? (
          <Branch nodes={tree} level={0} />
        ) : (
          <div className="empty-state">
            <Icon name="tree" size={32} />
            <h3>Belum ada data</h3>
            <p>Jalankan seed untuk membuat kerangka jabatan, atau tambahkan jabatan secara manual.</p>
          </div>
        )}
      </div>
    </>
  );
}
