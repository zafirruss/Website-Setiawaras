"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import type { CategoryType, Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { hasRole } from "@/lib/permissions";
import { slugify } from "@/lib/utils";
import type { ActionState } from "@/lib/types";

function go(path: string, msg: string, isError = false): never {
  const qs = new URLSearchParams({ msg });
  if (isError) qs.set("err", "1");
  redirect(`${path}?${qs.toString()}`);
}

const passwordSchema = z
  .string()
  .min(10, "Password minimal 10 karakter.")
  .max(72, "Password maksimal 72 karakter.")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Password harus mengandung huruf dan angka.");

/* ───────────── Akun pengguna (ADM-12) ───────────── */

const newUserSchema = z.object({
  name: z.string().trim().min(2, "Nama wajib diisi.").max(100),
  email: z.string().trim().toLowerCase().email("Email tidak valid.").max(200),
  role: z.enum(["SUPERADMIN", "ADMIN", "EDITOR"]),
  password: passwordSchema,
});

export async function createUser(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireUser("ADMIN");
  const parsed = newUserSchema.safeParse({
    name: fd.get("name"),
    email: fd.get("email"),
    role: fd.get("role"),
    password: fd.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const { name, email, role, password } = parsed.data;
  // Admin hanya boleh membuat akun Editor; Superadmin boleh semua peran.
  if (!hasRole(actor.role, "SUPERADMIN") && role !== "EDITOR") {
    return { error: "Anda hanya dapat membuat akun dengan peran Editor." };
  }
  const exists = await prisma.adminUser.findUnique({ where: { email }, select: { id: true } });
  if (exists) return { error: "Email tersebut sudah terdaftar." };
  const created = await prisma.adminUser.create({
    data: { name, email, role: role as Role, passwordHash: await bcrypt.hash(password, 12) },
  });
  await audit({ actor, action: "USER_CREATE", entityType: "users", entityId: created.id, summary: `Membuat akun ${role} untuk ${email}` });
  go("/admin/users", "Akun berhasil dibuat.");
}

async function loadManageableTarget(actorRole: Role, actorId: string, id: string) {
  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) go("/admin/users", "Akun tidak ditemukan.", true);
  if (!hasRole(actorRole, "SUPERADMIN") && target!.role !== "EDITOR") {
    go("/admin/users", "Anda hanya dapat mengelola akun Editor.", true);
  }
  void actorId;
  return target!;
}

export async function setUserActive(fd: FormData): Promise<void> {
  const actor = await requireUser("ADMIN");
  const id = String(fd.get("id") ?? "");
  const active = String(fd.get("active") ?? "") === "1";
  const target = await loadManageableTarget(actor.role, actor.id, id);
  if (target.id === actor.id) go("/admin/users", "Anda tidak dapat menonaktifkan akun Anda sendiri.", true);
  if (!active && target.role === "SUPERADMIN") {
    const others = await prisma.adminUser.count({ where: { role: "SUPERADMIN", isActive: true, NOT: { id: target.id } } });
    if (others === 0) go("/admin/users", "Minimal harus ada satu Superadmin aktif.", true);
  }
  await prisma.adminUser.update({ where: { id }, data: { isActive: active, failedAttempts: 0, lockedUntil: null } });
  await audit({ actor, action: "USER_UPDATE", entityType: "users", entityId: id, summary: `${active ? "Mengaktifkan" : "Menonaktifkan"} akun ${target.email}` });
  go("/admin/users", active ? "Akun diaktifkan." : "Akun dinonaktifkan.");
}

export async function resetUserPassword(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireUser("ADMIN");
  const id = String(fd.get("id") ?? "");
  const parsed = passwordSchema.safeParse(fd.get("password"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Password tidak valid." };
  const target = await loadManageableTarget(actor.role, actor.id, id);
  await prisma.adminUser.update({
    where: { id },
    data: { passwordHash: await bcrypt.hash(parsed.data, 12), failedAttempts: 0, lockedUntil: null },
  });
  await audit({ actor, action: "PASSWORD_RESET", entityType: "users", entityId: id, summary: `Mengatur ulang password ${target.email}` });
  go("/admin/users", "Password berhasil diatur ulang.");
}

/* ───────────── Ganti password sendiri ───────────── */

export async function changeOwnPassword(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireUser();
  const current = String(fd.get("current") ?? "");
  const next = passwordSchema.safeParse(fd.get("next"));
  if (!next.success) return { error: next.error.issues[0]?.message ?? "Password baru tidak valid." };
  if (fd.get("next") !== fd.get("confirm")) return { error: "Konfirmasi password baru tidak sama." };
  const user = await prisma.adminUser.findUnique({ where: { id: actor.id } });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) return { error: "Password saat ini tidak sesuai." };
  await prisma.adminUser.update({ where: { id: actor.id }, data: { passwordHash: await bcrypt.hash(next.data, 12) } });
  await audit({ actor, action: "PASSWORD_CHANGE", entityType: "users", entityId: actor.id, summary: "Mengganti password sendiri" });
  return { ok: true, message: "Password berhasil diganti." };
}

/* ───────────── Kategori konten ───────────── */

const categorySchema = z.object({
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter.").max(60),
  type: z.enum(["BUDAYA", "UMKM", "WISATA"]),
});

export async function createCategory(fd: FormData): Promise<void> {
  const actor = await requireUser("ADMIN");
  const parsed = categorySchema.safeParse({ name: fd.get("name"), type: fd.get("type") });
  if (!parsed.success) go("/admin/kategori", parsed.error.issues[0]?.message ?? "Data tidak valid.", true);
  const { name, type } = parsed.data!;
  const slug = slugify(name) || "kategori";
  const exists = await prisma.contentCategory.findUnique({ where: { type_slug: { type: type as CategoryType, slug } } });
  if (exists) go("/admin/kategori", "Kategori itu sudah ada.", true);
  const created = await prisma.contentCategory.create({ data: { name, slug, type: type as CategoryType } });
  await audit({ actor, action: "CREATE", entityType: "kategori", entityId: created.id, summary: `Menambah kategori ${type}: ${name}` });
  revalidatePath("/", "layout");
  go("/admin/kategori", "Kategori ditambahkan.");
}

export async function deleteCategory(fd: FormData): Promise<void> {
  const actor = await requireUser("ADMIN");
  const id = String(fd.get("id") ?? "");
  const category = await prisma.contentCategory.findUnique({
    where: { id },
    include: { _count: { select: { cultureArticles: true, umkms: true, tourismPlaces: true } } },
  });
  if (!category) go("/admin/kategori", "Kategori tidak ditemukan.", true);
  const used = category!._count.cultureArticles + category!._count.umkms + category!._count.tourismPlaces;
  if (used > 0) go("/admin/kategori", "Kategori masih dipakai oleh konten. Pindahkan kontennya terlebih dahulu.", true);
  await prisma.contentCategory.delete({ where: { id } });
  await audit({ actor, action: "DELETE", entityType: "kategori", entityId: id, summary: `Menghapus kategori ${category!.name}` });
  revalidatePath("/", "layout");
  go("/admin/kategori", "Kategori dihapus.");
}
