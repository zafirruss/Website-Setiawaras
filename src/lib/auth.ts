import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE, SESSION_MAX_AGE, signToken, verifyToken } from "@/lib/jwt";
import { hasRole } from "@/lib/permissions";

export type SessionUser = { id: string; name: string; email: string; role: Role };

/** Membaca sesi dari cookie, lalu memeriksa ulang ke database (akun aktif + peran terbaru). */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await verifyToken(token);
  if (!session) return null;
  const user = await prisma.adminUser.findUnique({
    where: { id: session.sub },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });
  if (!user || !user.isActive) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
});

/** Wajib login. Dipakai di layout, halaman, dan SETIAP server action (otorisasi di server). */
export async function requireUser(minimum: Role = "EDITOR"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (!hasRole(user.role, minimum)) redirect("/admin?msg=" + encodeURIComponent("Anda tidak memiliki akses ke halaman itu."));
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
