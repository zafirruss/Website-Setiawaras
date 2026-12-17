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
    return await withRetry(run);
  } catch (error) {
    console.error("[db] query gagal:", error instanceof Error ? error.message : error);
    return fallback;
  }
}

// Kode Prisma untuk koneksi yang gagal/terputus (server tak terjangkau, timeout, koneksi ditutup).
const TRANSIENT_CODES = new Set(["P1001", "P1002", "P1008", "P1017", "P2024"]);
const TRANSIENT_TEXT = /can't reach database server|connection.*(closed|reset|terminated)|timed out|ECONNRESET|ETIMEDOUT/i;

/** Galat koneksi sementara, misalnya Neon yang sedang "bangun" setelah tidur karena lama tidak dipakai. */
export function isTransientDbError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: unknown; errorCode?: unknown; name?: unknown; message?: unknown };
  const code = typeof e.code === "string" ? e.code : typeof e.errorCode === "string" ? e.errorCode : "";
  if (TRANSIENT_CODES.has(code)) return true;
  if (e.name === "PrismaClientInitializationError") return true;
  return typeof e.message === "string" && TRANSIENT_TEXT.test(e.message);
}

/**
 * Menjalankan query dan mengulang (maks. 3 kali percobaan) hanya bila koneksi database
 * gagal sementara. Database Neon tidur saat tidak dipakai; koneksi pertama setelahnya
 * sering ditolak, dan tanpa pengulangan halaman publik tampil kosong seolah tidak terhubung.
 */
export async function withRetry<T>(run: () => Promise<T>, delays: number[] = [600, 1800]): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      if (attempt >= delays.length || !isTransientDbError(error)) throw error;
      console.warn(`[db] koneksi terputus, mencoba lagi (${attempt + 1}/${delays.length})...`);
      await new Promise((r) => setTimeout(r, delays[attempt]));
    }
  }
}
