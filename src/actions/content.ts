"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, type Status } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { getModule, PROFILE_FIELDS, type ModuleConfig } from "@/lib/modules";
import { parseFields } from "@/lib/form";
import { checkPublishable } from "@/lib/publish";
import { can } from "@/lib/permissions";
import { slugify, tiktokAccount } from "@/lib/utils";
import type { ActionState } from "@/lib/types";

class UserError extends Error {}

const STATUSES: Status[] = ["DRAFT", "PUBLISHED", "ARCHIVED"];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function delegate(mod: ModuleConfig): any {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (prisma as any)[mod.model];
}

function toast(path: string, msg: string, isError = false): never {
  const qs = new URLSearchParams({ msg });
  if (isError) qs.set("err", "1");
  redirect(`${path}?${qs.toString()}`);
}

function refreshPublic() {
  // Invalidasi cache halaman publik agar perubahan langsung tampil tanpa deploy ulang.
  revalidatePath("/", "layout");
}

async function resolveSlug(
  mod: ModuleConfig,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Record<string, any>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  existing: any | null,
): Promise<string> {
  const d = delegate(mod);
  const manual = typeof data.slug === "string" ? slugify(data.slug) : "";
  if (manual) {
    const clash = await d.findFirst({
      where: { slug: manual, ...(existing ? { NOT: { id: existing.id } } : {}) },
      select: { id: true },
    });
    if (clash) throw new UserError(`Slug "${manual}" sudah dipakai konten lain. Gunakan slug yang berbeda.`);
    return manual;
  }
  if (existing?.slug) return existing.slug; // jangan ubah URL yang sudah ada
  const base = slugify(String(data[mod.slugSource ?? ""] ?? "")) || "konten";
  let candidate = base;
  for (let i = 2; i < 50; i++) {
    const clash = await d.findFirst({ where: { slug: candidate }, select: { id: true } });
    if (!clash) return candidate;
    candidate = `${base}-${i}`;
  }
  throw new UserError("Tidak dapat membuat slug otomatis. Isi slug secara manual.");
}

function friendlyError(error: unknown): string {
  if (error instanceof UserError) return error.message;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return "Data dengan slug yang sama sudah ada. Gunakan slug yang berbeda.";
    if (error.code === "P2003") return "Data referensi (kategori/foto/keluhan) tidak valid atau sudah dihapus.";
  }
  console.error("[content] gagal menyimpan:", error);
  return "Terjadi kesalahan saat menyimpan. Coba lagi beberapa saat.";
}

export async function saveContent(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser("content.edit");
  const mod = getModule(String(fd.get("_module") ?? ""));
  if (!mod) return { error: "Modul tidak dikenal." };

  const parsed = parseFields(mod.fields, fd);
  if (!parsed.ok) return { error: parsed.message, fieldErrors: parsed.errors };
  const data = parsed.data;

  const id = String(fd.get("_id") ?? "") || null;
  const d = delegate(mod);
  const existing = id ? await d.findUnique({ where: { id } }) : null;
  if (id && !existing) return { error: "Konten tidak ditemukan (mungkin sudah dihapus)." };

  // ── Status & hak akses (diperiksa di server, bukan hanya di UI) ──
  const requested = String(fd.get("status") ?? "DRAFT") as Status;
  let status: Status = STATUSES.includes(requested) ? requested : "DRAFT";
  let notice = "";
  if (!can(user.role, "content.publish")) {
    status = existing ? existing.status : "DRAFT";
    if (mod.requiresVerification && existing?.status === "PUBLISHED") {
      status = "DRAFT";
      notice = " Karena diubah oleh Perangkat Desa, konten ini kembali menjadi draft dan perlu diverifikasi ulang sebelum diterbitkan.";
    }
  }
  if (status === "PUBLISHED") {
    const problem = checkPublishable(mod, data);
    if (problem) return { error: problem };
  }

  try {
    const payload: Record<string, any> = {};
    for (const f of mod.fields) if (!f.virtual) payload[f.name] = data[f.name];
    payload.status = status;
    if (mod.hasSlug) payload.slug = await resolveSlug(mod, data, existing);
    if ("displayOrder" in payload && payload.displayOrder == null) payload.displayOrder = 0;
    if (mod.hasPublishedAt) {
      const manual = "publishedAt" in data ? data.publishedAt : null;
      payload.publishedAt =
        status === "PUBLISHED" ? manual ?? existing?.publishedAt ?? new Date() : manual ?? existing?.publishedAt ?? null;
    }

    const create: Record<string, any> = { ...payload };
    const update: Record<string, any> = { ...payload };
    if (mod.hasCreator && !existing) create.createdById = user.id;

    if (mod.key === "tanaman-obat") {
      const ids: string[] = data.healthIssueIds ?? [];
      const valid = await prisma.healthIssue.findMany({ where: { id: { in: ids } }, select: { id: true } });
      const rows = valid.map((v) => ({ healthIssueId: v.id }));
      create.healthIssues = { create: rows };
      update.healthIssues = { deleteMany: {}, create: rows };
    }

    if (mod.key === "evakuasi") {
      const points = (data.assemblyPoints as Record<string, any>[]).map((p, index) => ({
        name: p.name,
        description: p.description,
        address: p.address,
        mapsUrl: p.mapsUrl,
        latitude: p.latitude,
        longitude: p.longitude,
        capacityNote: p.capacityNote,
        verifiedAt: p.verifiedAt,
        displayOrder: index,
        status: "PUBLISHED" as Status,
      }));
      create.assemblyPoints = { create: points };
      update.assemblyPoints = { deleteMany: {}, create: points };
      if (payload.downloadMediaId) {
        const media = await prisma.media.findUnique({ where: { id: payload.downloadMediaId }, select: { id: true } });
        if (!media) throw new UserError("Berkas lembar evakuasi tidak ditemukan. Unggah ulang berkasnya.");
      }
    }

    if (mod.key === "galeri") {
      const media = await prisma.media.findUnique({ where: { id: payload.mediaId }, select: { id: true } });
      if (!media) throw new UserError("Foto tidak ditemukan. Unggah ulang fotonya.");
    }

    const saved = existing
      ? await d.update({ where: { id: existing.id }, data: update })
      : await d.create({ data: create });

    if (mod.key === "galeri" && data.altText) {
      await prisma.media.update({ where: { id: payload.mediaId }, data: { altText: data.altText } });
    }

    const title = String(data[mod.titleField] ?? "");
    await audit({
      actor: user,
      action: existing ? "UPDATE" : "CREATE",
      entityType: mod.key,
      entityId: saved.id,
      summary: `${existing ? "Mengubah" : "Menambah"} ${mod.singular} “${title}” (status ${status})`,
    });

    refreshPublic();
    toast(`/admin/${mod.key}`, `${existing ? "Perubahan disimpan" : "Konten ditambahkan"} (${status === "PUBLISHED" ? "diterbitkan" : status === "ARCHIVED" ? "diarsipkan" : "draft"}).${notice}`);
  } catch (error) {
    // redirect() melempar error khusus; teruskan.
    if (error && typeof error === "object" && "digest" in error && String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")) {
      throw error;
    }
    return { error: friendlyError(error) };
  }
  return { ok: true };
}

/** Arsipkan / pulihkan (soft delete). Butuh hak menerbitkan. */
export async function changeStatus(fd: FormData): Promise<void> {
  const user = await requireUser("content.publish");
  const mod = getModule(String(fd.get("_module") ?? ""));
  const id = String(fd.get("_id") ?? "");
  const to = String(fd.get("_to") ?? "");
  if (!mod || !id || !["ARCHIVED", "DRAFT"].includes(to)) toast("/admin", "Permintaan tidak valid.", true);
  const d = delegate(mod!);
  const row = await d.findUnique({ where: { id } });
  if (!row) toast(`/admin/${mod!.key}`, "Konten tidak ditemukan.", true);
  await d.update({ where: { id }, data: { status: to as Status } });
  await audit({
    actor: user,
    action: "STATUS",
    entityType: mod!.key,
    entityId: id,
    summary: `${to === "ARCHIVED" ? "Mengarsipkan" : "Memulihkan ke draft"} ${mod!.singular} “${String(row[mod!.titleField] ?? "")}”`,
  });
  refreshPublic();
  toast(`/admin/${mod!.key}`, to === "ARCHIVED" ? "Konten diarsipkan dan disembunyikan dari website." : "Konten dipulihkan sebagai draft.");
}

/** Penghapusan permanen dibatasi: Super Admin/Kepala Desa, dan hanya untuk konten yang sudah diarsipkan. */
export async function deleteContent(fd: FormData): Promise<void> {
  const user = await requireUser("content.delete");
  const mod = getModule(String(fd.get("_module") ?? ""));
  const id = String(fd.get("_id") ?? "");
  if (!mod || !id) toast("/admin", "Permintaan tidak valid.", true);
  const d = delegate(mod!);
  const row = await d.findUnique({ where: { id } });
  if (!row) toast(`/admin/${mod!.key}`, "Konten tidak ditemukan.", true);
  if (row.status !== "ARCHIVED") {
    toast(`/admin/${mod!.key}`, "Arsipkan konten terlebih dahulu sebelum menghapus permanen.", true);
  }
  try {
    await d.delete({ where: { id } });
  } catch (error) {
    console.error("[content] gagal menghapus:", error);
    toast(`/admin/${mod!.key}`, "Konten tidak dapat dihapus karena masih dipakai data lain.", true);
  }
  await audit({
    actor: user,
    action: "DELETE",
    entityType: mod!.key,
    entityId: id,
    summary: `Menghapus permanen ${mod!.singular} “${String(row[mod!.titleField] ?? "")}”`,
  });
  refreshPublic();
  toast(`/admin/${mod!.key}`, "Konten dihapus permanen.");
}

/** Profil desa: satu record utama (PRD 9.1). */
export async function saveProfile(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser("content.edit");
  const parsed = parseFields(PROFILE_FIELDS, fd);
  if (!parsed.ok) return { error: parsed.message, fieldErrors: parsed.errors };
  const existing = await prisma.villageProfile.findFirst();

  const requested = String(fd.get("status") ?? "DRAFT") as Status;
  let status: Status = STATUSES.includes(requested) ? requested : "DRAFT";
  if (!can(user.role, "content.publish")) status = existing?.status ?? "DRAFT";
  if (status === "PUBLISHED" && !parsed.data.villageName) {
    return { error: "Nama resmi desa wajib diisi sebelum profil diterbitkan." };
  }
  if (parsed.data.tiktokAccount) {
    const tiktok = tiktokAccount(parsed.data.tiktokAccount);
    if (!tiktok) {
      return {
        error: "Akun TikTok tidak valid. Tulis seperti @desasetiawaras (huruf, angka, titik, atau garis bawah).",
        fieldErrors: { tiktokAccount: "Contoh: @desasetiawaras" },
      };
    }
    parsed.data.tiktokAccount = tiktok.handle;
  }

  try {
    const data = { ...parsed.data, status };
    if (existing) await prisma.villageProfile.update({ where: { id: existing.id }, data });
    else await prisma.villageProfile.create({ data });
    await audit({
      actor: user,
      action: "UPDATE",
      entityType: "profil",
      summary: `Memperbarui profil desa (status ${status})`,
    });
  } catch (error) {
    return { error: friendlyError(error) };
  }
  refreshPublic();
  toast("/admin/profil", `Profil desa disimpan (${status === "PUBLISHED" ? "diterbitkan" : status === "ARCHIVED" ? "diarsipkan" : "draft"}).`);
}
