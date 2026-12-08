import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/**
 * Pembungkus aman untuk query halaman publik. Jika database belum siap
 * (misalnya saat build pertama di Vercel), halaman tetap tampil dengan
 * data kosong dan kesalahan dicatat di log, bukan membuat build gagal.
 */
export async function safe<T>(run: () => Promise<T>, fallback: NoInfer<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    console.error("[db] query gagal:", error instanceof Error ? error.message : error);
    return fallback;
  }
}
