"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { endSession, getCurrentUser, startSession } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { homeFor } from "@/lib/permissions";
import type { ActionState } from "@/lib/types";

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
// Hash palsu agar waktu respons sama baik akun ada maupun tidak (mencegah user enumeration).
const DUMMY_HASH = bcrypt.hashSync(randomBytes(12).toString("hex"), 10);

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(200),
});

/** Hanya menerima tujuan internal /admin/... (mencegah open redirect). Kosong/"/admin" = halaman awal sesuai peran. */
function safeNext(value: FormDataEntryValue | null, role: string): string {
  const next = typeof value === "string" ? value : "";
  const valid = next.startsWith("/admin") && !next.startsWith("//") && !next.includes("\\") && !next.startsWith("/admin/login");
  return valid && next !== "/admin" ? next : homeFor(role);
}

export async function loginAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const generic = "Email atau password tidak sesuai.";
  const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { error: generic };
  const { email, password } = parsed.data;

  const user = await prisma.adminUser.findUnique({ where: { email } });
  const now = new Date();
  const locked = Boolean(user?.lockedUntil && user.lockedUntil > now);
  const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || locked || !passwordOk || !user.isActive) {
    if (user && !locked) {
      const attempts = user.failedAttempts + 1;
      const lock = attempts >= MAX_ATTEMPTS;
      await prisma.adminUser.update({
        where: { id: user.id },
        data: {
          failedAttempts: lock ? 0 : attempts,
          lockedUntil: lock ? new Date(now.getTime() + LOCK_MINUTES * 60_000) : null,
        },
      });
    }
    await audit({ action: "LOGIN_FAILED", entityType: "auth", summary: `Login gagal untuk ${email.slice(0, 3)}***` });
    // Pesan sama untuk semua kasus agar tidak membocorkan detail akun (T-06).
    return { error: generic };
  }

  await prisma.adminUser.update({
    where: { id: user.id },
    data: { failedAttempts: 0, lockedUntil: null, lastLoginAt: now },
  });
  await startSession({ id: user.id, role: user.role, name: user.name });
  await audit({ actor: user, action: "LOGIN", entityType: "auth", entityId: user.id, summary: "Login berhasil" });
  // Akun baru/hasil reset wajib ganti password sebelum mengakses halaman admin lain.
  if (user.mustChangePassword) redirect("/admin/ganti-password");
  redirect(safeNext(fd.get("next"), user.role));
}

export async function logoutAction(): Promise<void> {
  const user = await getCurrentUser();
  await endSession();
  if (user) await audit({ actor: user, action: "LOGOUT", entityType: "auth", entityId: user.id, summary: "Logout" });
  redirect("/admin/login");
}
