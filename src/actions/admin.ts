"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import type { CategoryType, Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { homeFor, ROLE_LABEL, ROLES, type AppRole } from "@/lib/permissions";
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

/* ───────────── Akun pengguna (ADM-12): HANYA Super Admin ───────────── */

const PHONE = /^[+0-9()\-\s]{6,20}$/;

const accountSchema = z.object({
  name: z.string().trim().min(2, "Nama wajib diisi.").max(100),
  role: z.enum(ROLES, { errorMap: () => ({ message: "Peran tidak valid." }) }),
  dusunId: z.string().trim().max(40).transform((v) => v || null),
  phone: z
    .string()
    .trim()
    .max(20)
    .refine((v) => v === "" || PHONE.test(v), "Nomor telepon tidak valid (angka, +, spasi, tanda hubung).")
    .transform((v) => v || null),
});

const newUserSchema = accountSchema.extend({
  email: z.string().trim().toLowerCase().email("Email tidak valid.").max(200),
  password: passwordSchema,
});

function readAccount(fd: FormData) {
  return {
    name: fd.get("name") ?? "",
    role: fd.get("role") ?? "",
    dusunId: fd.get("dusunId") ?? "",
    phone: fd.get("phone") ?? "",
  };
}

/** Kepala Dusun wajib terhubung ke satu dusun aktif; peran lain tidak terikat dusun. */
async function resolveDusun(role: AppRole, dusunId: string | null): Promise<{ ok: true; dusunId: string | null } | { ok: false; error: string }> {
  if (role !== "KEPALA_DUSUN") return { ok: true, dusunId: null };
  if (!dusunId) return { ok: false, error: "Akun Kepala Dusun wajib dihubungkan ke satu dusun." };
  const dusun = await prisma.dusun.findUnique({ where: { id: dusunId }, select: { id: true, isActive: true } });
  if (!dusun || !dusun.isActive) return { ok: false, error: "Dusun tidak ditemukan atau tidak aktif." };
  return { ok: true, dusunId: dusun.id };
}

/** Super Admin aktif terakhir tidak boleh diturunkan perannya atau dinonaktifkan. */
async function isLastActiveSuperadmin(id: string): Promise<boolean> {
  const others = await prisma.adminUser.count({ where: { role: "SUPERADMIN", isActive: true, NOT: { id } } });
  return others === 0;
}

export async function createUser(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireUser("users.manage");
  const parsed = newUserSchema.safeParse({ ...readAccount(fd), email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const { name, email, role, phone, password } = parsed.data;
  const dusun = await resolveDusun(role, parsed.data.dusunId);
  if (!dusun.ok) return { error: dusun.error };
  const exists = await prisma.adminUser.findUnique({ where: { email }, select: { id: true } });
  if (exists) return { error: "Email tersebut sudah terdaftar." };
  const created = await prisma.adminUser.create({
    data: {
      name,
      email,
      role: role as Role,
      phone,
      dusunId: dusun.dusunId,
      mustChangePassword: true,
      passwordHash: await bcrypt.hash(password, 12),
    },
  });
  // Password sementara TIDAK pernah dicatat di log.
  await audit({ actor, action: "USER_CREATE", entityType: "users", entityId: created.id, summary: `Membuat akun ${ROLE_LABEL[role]} untuk ${email}` });
  revalidatePath("/admin/users");
  go("/admin/users", "Akun berhasil dibuat. Pengguna wajib mengganti password saat login pertama.");
}

export async function updateUser(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireUser("users.manage");
  const id = String(fd.get("id") ?? "");
  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) return { error: "Akun tidak ditemukan." };
  const parsed = accountSchema.safeParse(readAccount(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const { name, role, phone } = parsed.data;
  const dusun = await resolveDusun(role, parsed.data.dusunId);
  if (!dusun.ok) return { error: dusun.error };
  if (target.role === "SUPERADMIN" && role !== "SUPERADMIN" && target.isActive && (await isLastActiveSuperadmin(target.id))) {
    return { error: "Minimal harus ada satu Super Admin aktif. Jadikan akun lain Super Admin terlebih dahulu." };
  }
  await prisma.adminUser.update({ where: { id }, data: { name, role: role as Role, phone, dusunId: dusun.dusunId } });
  const changes: string[] = [];
  if (target.role !== role) changes.push(`peran ${ROLE_LABEL[target.role] ?? target.role} → ${ROLE_LABEL[role]}`);
  if (target.dusunId !== dusun.dusunId) changes.push("dusun");
  if (target.name !== name) changes.push("nama");
  if (target.phone !== phone) changes.push("telepon");
  await audit({
    actor,
    action: target.role !== role ? "USER_ROLE_CHANGE" : "USER_UPDATE",
    entityType: "users",
    entityId: id,
    summary: `Mengubah akun ${target.email}${changes.length ? ` (${changes.join(", ")})` : ""}`,
  });
  revalidatePath("/admin/users");
  go("/admin/users", "Akun diperbarui.");
}

export async function setUserActive(fd: FormData): Promise<void> {
  const actor = await requireUser("users.manage");
  const id = String(fd.get("id") ?? "");
  const active = String(fd.get("active") ?? "") === "1";
  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) go("/admin/users", "Akun tidak ditemukan.", true);
  if (target!.id === actor.id) go("/admin/users", "Anda tidak dapat menonaktifkan akun Anda sendiri.", true);
  if (!active && target!.role === "SUPERADMIN" && (await isLastActiveSuperadmin(target!.id))) {
    go("/admin/users", "Minimal harus ada satu Super Admin aktif.", true);
  }
  await prisma.adminUser.update({ where: { id }, data: { isActive: active, failedAttempts: 0, lockedUntil: null } });
  await audit({ actor, action: "USER_UPDATE", entityType: "users", entityId: id, summary: `${active ? "Mengaktifkan" : "Menonaktifkan"} akun ${target!.email}` });
  go("/admin/users", active ? "Akun diaktifkan." : "Akun dinonaktifkan.");
}

export async function resetUserPassword(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireUser("users.manage");
  const id = String(fd.get("id") ?? "");
  const parsed = passwordSchema.safeParse(fd.get("password"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Password tidak valid." };
  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) return { error: "Akun tidak ditemukan." };
  await prisma.adminUser.update({
    where: { id },
    data: { passwordHash: await bcrypt.hash(parsed.data, 12), failedAttempts: 0, lockedUntil: null, mustChangePassword: true },
  });
  await audit({ actor, action: "PASSWORD_RESET", entityType: "users", entityId: id, summary: `Mengatur ulang password ${target.email} (wajib diganti saat login)` });
  go("/admin/users", "Password sementara diatur. Pengguna wajib menggantinya saat login berikutnya.");
}

/* ───────────── Ganti password sendiri ───────────── */

export async function changeOwnPassword(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireUser(undefined, { allowPasswordChange: true });
  const current = String(fd.get("current") ?? "");
  const next = passwordSchema.safeParse(fd.get("next"));
  if (!next.success) return { error: next.error.issues[0]?.message ?? "Password baru tidak valid." };
  if (fd.get("next") !== fd.get("confirm")) return { error: "Konfirmasi password baru tidak sama." };
  if (current === next.data) return { error: "Password baru harus berbeda dari password saat ini." };
  const user = await prisma.adminUser.findUnique({ where: { id: actor.id } });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) return { error: "Password saat ini tidak sesuai." };
  await prisma.adminUser.update({
    where: { id: actor.id },
    data: { passwordHash: await bcrypt.hash(next.data, 12), mustChangePassword: false },
  });
  await audit({ actor, action: "PASSWORD_CHANGE", entityType: "users", entityId: actor.id, summary: "Mengganti password sendiri" });
  if (actor.mustChangePassword) {
    go(homeFor(actor.role), "Password berhasil diganti. Selamat datang!");
  }
  return { ok: true, message: "Password berhasil diganti." };
}

/* ───────────── Kategori konten ───────────── */

const categorySchema = z.object({
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter.").max(60),
  type: z.enum(["BUDAYA", "UMKM", "WISATA"]),
});

export async function createCategory(fd: FormData): Promise<void> {
  const actor = await requireUser("content.publish");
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
  const actor = await requireUser("content.publish");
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
