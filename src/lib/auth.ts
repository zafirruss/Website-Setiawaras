import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE, SESSION_MAX_AGE, signToken, verifyToken } from "@/lib/jwt";
import { can, type Capability } from "@/lib/permissions";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  dusunId: string | null;
  mustChangePassword: boolean;
};

/** Membaca sesi dari cookie, lalu memeriksa ulang ke database (akun aktif + peran terbaru). */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await verifyToken(token);
  if (!session) return null;
  const user = await prisma.adminUser.findUnique({
    where: { id: session.sub },
    select: { id: true, name: true, email: true, role: true, isActive: true, dusunId: true, mustChangePassword: true },
  });
  if (!user || !user.isActive) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    dusunId: user.dusunId,
    mustChangePassword: user.mustChangePassword,
  };
});

type RequireOptions = {
  /** Dipakai hanya oleh halaman/aksi ganti password agar tidak terjadi pengalihan berulang. */
  allowPasswordChange?: boolean;
};

/**
 * Wajib login. Dipakai di layout, halaman, dan SETIAP server action (otorisasi di server).
 * Bila `capability` diisi, peran pengguna harus memilikinya (lihat `can()` di permissions.ts).
 */
export async function requireUser(capability?: Capability, options: RequireOptions = {}): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.mustChangePassword && !options.allowPasswordChange) redirect("/admin/ganti-password");
  if (capability && !can(user.role, capability)) {
    redirect("/admin?msg=" + encodeURIComponent("Anda tidak memiliki akses ke halaman itu.") + "&err=1");
  }
  return user;
}

/** Versi untuk route handler: mengembalikan null alih-alih redirect. */
export async function userWith(capability: Capability): Promise<SessionUser | null> {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword || !can(user.role, capability)) return null;
  return user;
}

export async function startSession(user: { id: string; role: Role; name: string }) {
  const token = await signToken(user);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function endSession() {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}
