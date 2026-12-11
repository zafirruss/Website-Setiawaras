import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ActionForm from "@/components/admin/ActionForm";
import { ImageField } from "@/components/admin/UploadFields";
import { saveOfficial } from "@/actions/officials";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { buildTree, descendantIds, POSITION_SUGGESTIONS, type Tree } from "@/lib/officials";
import { ROLE_LABEL } from "@/lib/permissions";

export const metadata: Metadata = { title: "Ubah Jabatan" };

function dateInput(d: Date | null | undefined): string {
  return d ? new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10) : "";
}

type Opt = { id: string; parentId: string | null; displayOrder: number; name: string; position: string };

function flatten(nodes: Tree<Opt>[], depth = 0): { id: string; label: string }[] {
  return nodes.flatMap((n) => [{ id: n.id, label: `${"— ".repeat(depth)}${n.position} (${n.name})` }, ...flatten(n.children, depth + 1)]);
}

export default async function OfficialFormPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ atasan?: string }> }) {
  await requireUser("struktur.manage");
  const { id } = await params;
  const isNew = id === "baru";
  const [row, all, dusuns, users] = await Promise.all([
    isNew ? null : prisma.villageOfficial.findUnique({ where: { id } }),
    prisma.villageOfficial.findMany({ select: { id: true, parentId: true, displayOrder: true, name: true, position: true } }),
    prisma.dusun.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
    prisma.adminUser.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, role: true } }),
  ]);
  if (!isNew && !row) notFound();
  // Pilihan atasan: bukan diri sendiri dan bukan bawahannya (mencegah siklus).
  const blocked = row ? descendantIds(all, row.id).add(row.id) : new Set<string>();
  const parentOptions = flatten(buildTree(all)).filter((o) => !blocked.has(o.id));
  const defaultParent = row?.parentId ?? (await searchParams).atasan ?? "";

  return (
    <>
      <div className="admin-heading">
        <div>
          <div className="eyebrow">
            <span />
            STRUKTUR PEMERINTAHAN
          </div>
          <h1>{isNew ? "Tambah Jabatan" : `Ubah: ${row!.position}`}</h1>
        </div>
        <Link className="text-link" href="/admin/struktur">
          ← Kembali ke bagan
        </Link>
      </div>
      <ActionForm action={saveOfficial} submitLabel={isNew ? "Tambah Jabatan" : "Simpan Perubahan"}>
        {row && <input type="hidden" name="id" value={row.id} />}
        <div className="form-row">
          <label>
            Jabatan *
            <input name="position" required maxLength={120} defaultValue={row?.position} list="position-suggestions" />
            <datalist id="position-suggestions">
              {POSITION_SUGGESTIONS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </label>
          <label>
            Nama *
            <input name="name" required maxLength={120} defaultValue={row?.name} />
            <small className="field-help">Isi nama resmi sesuai SK. Gunakan “(belum diisi)” bila jabatan masih kosong.</small>
          </label>
        </div>
        <div className="form-row">
          <label>
            Atasan langsung
            <select name="parentId" defaultValue={defaultParent}>
              <option value="">— Tanpa atasan (akar bagan / lembaga lain) —</option>
              {parentOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
            <small className="field-help">Maksimal 6 tingkat. Akar selain Kepala Desa (mis. BPD) tampil sebagai “Lembaga lain”.</small>
          </label>
          <label>
            Urutan tampil
            <input name="displayOrder" type="number" min={0} max={9999} defaultValue={row?.displayOrder ?? 0} />
          </label>
        </div>
        <div className="form-row">
          <label>
            Dusun (untuk Kepala Dusun)
            <select name="dusunId" defaultValue={row?.dusunId ?? ""}>
              <option value="">—</option>
              {dusuns.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Akun pengguna (opsional)
            <select name="userId" defaultValue={row?.userId ?? ""}>
              <option value="">—</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} · {ROLE_LABEL[u.role] ?? u.role}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-row">
          <label>
            Awal masa jabatan
            <input name="termStart" type="date" defaultValue={dateInput(row?.termStart)} />
          </label>
          <label>
            Akhir masa jabatan
            <input name="termEnd" type="date" defaultValue={dateInput(row?.termEnd)} />
          </label>
        </div>
        <ImageField name="photoUrl" defaultValue={row?.photoUrl ?? ""} label="Foto" help="Tampil di publik hanya bila persetujuan foto dicentang." />
        <label>
          Teks alternatif foto
          <input name="photoAlt" maxLength={200} defaultValue={row?.photoAlt ?? ""} placeholder="mis. Foto resmi Kepala Desa berseragam dinas" />
        </label>
        <label className="checkbox-label" style={{ marginTop: 14 }}>
          <input type="checkbox" name="photoConsent" defaultChecked={row?.photoConsent ?? false} />
          <span>Yang bersangkutan setuju fotonya ditampilkan di website</span>
        </label>
        <div className="form-row">
          <label>
            Telepon
            <input name="phone" type="tel" maxLength={20} defaultValue={row?.phone ?? ""} />
          </label>
          <label>
            Email
            <input name="email" type="email" maxLength={200} defaultValue={row?.email ?? ""} />
          </label>
        </div>
        <label className="checkbox-label" style={{ marginTop: 14 }}>
          <input type="checkbox" name="contactConsent" defaultChecked={row?.contactConsent ?? false} />
          <span>Yang bersangkutan setuju kontaknya ditampilkan di website</span>
        </label>
        <label>
          Profil singkat
          <textarea name="bio" rows={3} maxLength={1500} defaultValue={row?.bio ?? ""} />
        </label>
        <label>
          Status
          <select name="status" defaultValue={row?.status ?? "DRAFT"}>
            <option value="DRAFT">Draft (belum tampil)</option>
            <option value="PUBLISHED">Terbit (tampil di website)</option>
            <option value="ARCHIVED">Arsip (disembunyikan)</option>
          </select>
        </label>
      </ActionForm>
    </>
  );
}
