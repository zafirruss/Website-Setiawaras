"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, type Status } from "@prisma/client";
import { z } from "zod";
import { prisma, retryTransaction } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { exceedsDepth, MAX_DEPTH, wouldCreateCycle } from "@/lib/officials";
import { isHttpsUrl, isLocalImage } from "@/lib/utils";
import type { ActionState } from "@/lib/types";

function go(path: string, msg: string, isError = false): never {
  const qs = new URLSearchParams({ msg });
  if (isError) qs.set("err", "1");
  redirect(`${path}?${qs.toString()}`);
}

const PHONE = /^[+0-9()\-\s]{6,20}$/;
const opt = (max: number) => z.string().trim().max(max).transform((v) => v || null);
const date = z
  .string()
  .trim()
  .refine((v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), "Tanggal tidak valid.")
  .transform((v) => (v === "" ? null : new Date(`${v}T00:00:00+07:00`)));

const schema = z.object({
  name: z.string().trim().min(2, "Nama wajib diisi.").max(120),
  position: z.string().trim().min(2, "Jabatan wajib diisi.").max(120),
  parentId: opt(40),
  displayOrder: z.coerce.number().int().min(0).max(9999),
  photoUrl: opt(500).refine((v) => v === null || isHttpsUrl(v) || isLocalImage(v), "Foto harus tautan HTTPS atau hasil unggahan."),
  photoAlt: opt(200),
  termStart: date,
  termEnd: date,
  phone: opt(20).refine((v) => v === null || PHONE.test(v), "Nomor telepon tidak valid."),
  email: opt(200).refine((v) => v === null || z.string().email().safeParse(v).success, "Email tidak valid."),
  bio: opt(1500),
  dusunId: opt(40),
  userId: opt(40),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
});

const s = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? String(fd.get(k)) : "");

export async function saveOfficial(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireUser("struktur.manage");
  const id = s(fd, "id") || null;
  const parsed = schema.safeParse({
    name: s(fd, "name"),
    position: s(fd, "position"),
    parentId: s(fd, "parentId"),
    displayOrder: s(fd, "displayOrder") || "0",
    photoUrl: s(fd, "photoUrl"),
    photoAlt: s(fd, "photoAlt"),
    termStart: s(fd, "termStart"),
    termEnd: s(fd, "termEnd"),
    phone: s(fd, "phone"),
    email: s(fd, "email"),
    bio: s(fd, "bio"),
    dusunId: s(fd, "dusunId"),
    userId: s(fd, "userId"),
    status: s(fd, "status") || "DRAFT",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const d = parsed.data;
  if (d.termStart && d.termEnd && d.termEnd < d.termStart) return { error: "Akhir masa jabatan tidak boleh sebelum awal masa jabatan." };
  const photoConsent = fd.get("photoConsent") === "on";
  const contactConsent = fd.get("contactConsent") === "on";
  if (d.photoUrl && !d.photoAlt) return { error: "Isi teks alternatif foto (deskripsi singkat untuk pembaca layar)." };

  const existing = id ? await prisma.villageOfficial.findUnique({ where: { id } }) : null;
  if (id && !existing) return { error: "Data tidak ditemukan." };

  // Cegah siklus dan batasi kedalaman bagan.
  const nodes = await prisma.villageOfficial.findMany({ select: { id: true, parentId: true, displayOrder: true } });
  if (d.parentId) {
    if (!nodes.some((n) => n.id === d.parentId)) return { error: "Atasan tidak ditemukan." };
    if (id && wouldCreateCycle(nodes, id, d.parentId)) return { error: "Atasan tidak boleh diri sendiri atau bawahannya sendiri." };
  }
  if (exceedsDepth(nodes, id, d.parentId)) return { error: `Bagan maksimal ${MAX_DEPTH} tingkat. Pilih atasan yang lebih tinggi.` };

  if (d.dusunId && !(await prisma.dusun.findUnique({ where: { id: d.dusunId }, select: { id: true } }))) {
    return { error: "Dusun tidak ditemukan." };
  }
  if (d.userId) {
    const taken = await prisma.villageOfficial.findFirst({ where: { userId: d.userId, NOT: id ? { id } : undefined }, select: { id: true } });
    if (taken) return { error: "Akun tersebut sudah terhubung ke jabatan lain." };
  }

  const data = { ...d, status: d.status as Status, photoConsent, contactConsent };
  try {
    const saved = existing
      ? await prisma.villageOfficial.update({ where: { id: existing.id }, data })
      : await prisma.villageOfficial.create({ data });
    await audit({
      actor,
      action: existing ? "UPDATE" : "CREATE",
      entityType: "struktur",
      entityId: saved.id,
      summary: `${existing ? "Mengubah" : "Menambah"} jabatan ${d.position}: ${d.name} (status ${d.status})`,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { error: "Akun tersebut sudah terhubung ke jabatan lain." };
    console.error("[struktur] gagal menyimpan:", error);
    return { error: "Gagal menyimpan. Coba lagi." };
  }
  revalidatePath("/struktur-pemerintahan");
  revalidatePath("/admin/struktur");
  go("/admin/struktur", existing ? "Perubahan disimpan." : "Jabatan ditambahkan.");
}

/** Hapus permanen hanya untuk yang sudah diarsipkan; bawahannya naik menjadi tanpa atasan (lalu bisa diatur ulang). */
export async function deleteOfficial(fd: FormData): Promise<void> {
  const actor = await requireUser("struktur.manage");
  const id = s(fd, "id");
  const row = await prisma.villageOfficial.findUnique({ where: { id }, include: { _count: { select: { children: true } } } });
  if (!row) go("/admin/struktur", "Data tidak ditemukan.", true);
  if (row!.status !== "ARCHIVED") go("/admin/struktur", "Arsipkan terlebih dahulu sebelum menghapus.", true);
  // Bawahan dipindah ke atasan dari jabatan yang dihapus agar bagan tidak terputus.
  await retryTransaction(() =>
    prisma.$transaction([
      prisma.villageOfficial.updateMany({ where: { parentId: id }, data: { parentId: row!.parentId } }),
      prisma.villageOfficial.delete({ where: { id } }),
    ]),
  );
  await audit({ actor, action: "DELETE", entityType: "struktur", entityId: id, summary: `Menghapus jabatan ${row!.position}: ${row!.name}` });
  revalidatePath("/struktur-pemerintahan");
  go("/admin/struktur", "Jabatan dihapus. Bawahannya dipindah ke atasan sebelumnya.");
}
