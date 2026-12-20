import { PrismaClient } from "@prisma/client";

// Kode Prisma untuk koneksi yang gagal/terputus (server tak terjangkau, timeout, koneksi ditutup).
const TRANSIENT_CODES = new Set(["P1001", "P1002", "P1008", "P1017", "P2024"]);
const TRANSIENT_TEXT = /can't reach database server|connection.*(closed|reset|terminated)|timed out|ECONNRESET|ETIMEDOUT/i;

// Galat yang pasti terjadi SEBELUM query dijalankan (koneksi belum terbentuk / antrean pool penuh).
// Hanya galat jenis ini yang aman diulang untuk operasi tulis: tidak ada risiko data tersimpan dua kali.
const CONNECT_CODES = new Set(["P1001", "P2024"]);
const CONNECT_TEXT = /can't reach database server|timed out fetching a new connection/i;

// Operasi baca: aman diulang untuk semua jenis galat koneksi sementara.
const READ_OPERATIONS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
]);

type ErrorLike = { code?: unknown; errorCode?: unknown; name?: unknown; message?: unknown };

function errorCode(e: ErrorLike): string {
  return typeof e.code === "string" ? e.code : typeof e.errorCode === "string" ? e.errorCode : "";
}

/** Galat koneksi sementara, misalnya Neon yang sedang "bangun" setelah tidur karena lama tidak dipakai. */
export function isTransientDbError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as ErrorLike;
  if (TRANSIENT_CODES.has(errorCode(e))) return true;
  if (e.name === "PrismaClientInitializationError") return true;
  return typeof e.message === "string" && TRANSIENT_TEXT.test(e.message);
}

/** Koneksi gagal dibuat, jadi query belum sempat dijalankan sama sekali. */
export function isConnectError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as ErrorLike;
  if (CONNECT_CODES.has(errorCode(e))) return true;
  if (e.name === "PrismaClientInitializationError") return true;
  return typeof e.message === "string" && CONNECT_TEXT.test(e.message);
}

/**
 * Menjalankan fungsi dan mengulang (maks. 4 kali percobaan) hanya bila galatnya lolos `retryable`.
 * Database Neon tidur saat tidak dipakai; koneksi pertama setelahnya bisa butuh beberapa detik atau ditolak,
 * terutama di jaringan yang kurang stabil. Jeda bertahap (0,5 + 1,5 + 3 dtk) memberi waktu Neon bangun.
 */
export async function withRetry<T>(
  run: () => Promise<T>,
  delays: number[] = [500, 1500, 3000],
  retryable: (error: unknown) => boolean = isTransientDbError,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      if (attempt >= delays.length || !retryable(error)) throw error;
      console.warn(`[db] koneksi database terputus, mencoba lagi (${attempt + 1}/${delays.length})...`);
      await new Promise((r) => setTimeout(r, delays[attempt]));
    }
  }
}

/**
 * Untuk `prisma.$transaction(...)`, yang tidak ikut diulang otomatis. Diulang hanya bila transaksi
 * gagal DIMULAI (koneksi belum ada), jadi isi transaksi tidak pernah dijalankan dua kali.
 * `run` harus membuat transaksi baru setiap dipanggil: `retryTransaction(() => prisma.$transaction(...))`.
 */
export function retryTransaction<T>(run: () => Promise<T>): Promise<T> {
  return withRetry(run, undefined, (error) => {
    if (isConnectError(error)) return true;
    const message = error && typeof error === "object" ? (error as ErrorLike).message : undefined;
    return typeof message === "string" && /unable to start a transaction/i.test(message);
  });
}

function createClient() {
  const base = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    // Bawaan Prisma (tunggu 2 dtk, transaksi 5 dtk) terlalu ketat untuk Neon yang baru bangun
    // atau unggahan foto beberapa MB; galat P2028 "Transaction already closed" berasal dari sini.
    transactionOptions: { maxWait: 10_000, timeout: 20_000 },
  });
  // Setiap query (halaman admin, server action, API) otomatis diulang bila koneksi tersendat,
  // jadi tidak perlu membungkus pemanggilan satu per satu.
  return base.$extends({
    name: "ulang-saat-koneksi-gagal",
    query: {
      async $allOperations({ operation, args, query }) {
        const retryable = READ_OPERATIONS.has(operation) ? isTransientDbError : isConnectError;
        return withRetry(() => query(args), undefined, retryable);
      },
    },
  });
}

type Db = ReturnType<typeof createClient>;
// Nama kunci diganti saat konfigurasi client berubah, agar dev server tidak memakai client lama.
const globalForPrisma = globalThis as unknown as { prismaRetry?: Db };

export const prisma: Db = globalForPrisma.prismaRetry ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prismaRetry = prisma;

/**
 * Pembungkus aman untuk query halaman publik. Jika database tetap tidak bisa dihubungi
 * (setelah percobaan ulang otomatis di atas), halaman tetap tampil dengan data kosong
 * dan kesalahan dicatat di log, bukan membuat halaman/build gagal.
 */
export async function safe<T>(run: () => Promise<T>, fallback: NoInfer<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    console.error("[db] query gagal:", error instanceof Error ? error.message : error);
    return fallback;
  }
}

/** Sedang `next build` (prerender halaman statis). */
const isBuildPhase = () => process.env.NEXT_PHASE === "phase-production-build";

/**
 * Untuk query ISI UTAMA halaman (daftar konten, detail, galeri, panduan, struktur, profil).
 * Saat database tetap gagal setelah percobaan ulang:
 * - ketika `next build`: memakai `fallback` agar build tidak gagal;
 * - ketika website berjalan: galat diteruskan. Untuk halaman statis (ISR) Next.js tetap menyajikan versi
 *   terakhir yang berhasil (bukan halaman kosong yang tersimpan 5 menit); untuk halaman dinamis muncul
 *   tampilan "Halaman belum dapat dimuat" dengan tombol "Coba lagi", bukan "tidak ditemukan" atau
 *   "konten sedang disiapkan" yang menyesatkan.
 */
export async function critical<T>(run: () => Promise<T>, fallback: NoInfer<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (!isBuildPhase()) throw error;
    console.error("[db] query gagal saat build, memakai data kosong:", error instanceof Error ? error.message : error);
    return fallback;
  }
}
