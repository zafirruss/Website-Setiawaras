import { afterEach, describe, expect, it, vi } from "vitest";

// Tiruan PrismaClient: menangkap ekstensi $allOperations agar aturan pengulangannya bisa diuji.
type AllOps = (p: { operation: string; args: unknown; query: (a: unknown) => Promise<unknown> }) => Promise<unknown>;
const captured: { allOps?: AllOps; options?: Record<string, unknown> } = {};
vi.mock("@prisma/client", () => ({
  PrismaClient: class {
    constructor(options: Record<string, unknown>) {
      captured.options = options;
    }
    $extends(ext: { query: { $allOperations: AllOps } }) {
      captured.allOps = ext.query.$allOperations;
      return this;
    }
  },
}));
const { isTransientDbError, isConnectError, withRetry, retryTransaction, safe } = await import("@/lib/db");

const unreachable = Object.assign(new Error("Can't reach database server at `x.neon.tech:5432`"), { code: "P1001" });
const closed = Object.assign(new Error("Server has closed the connection."), { code: "P1017" });
const txStart = Object.assign(new Error("Transaction API error: Unable to start a transaction in the given time."), { code: "P2028" });

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Menjalankan p sambil memajukan timer palsu (jeda antar-percobaan). */
async function flush<T>(p: Promise<T>): Promise<T> {
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const settled = p.then(
    (v) => ({ ok: true as const, v }),
    (e) => ({ ok: false as const, e }),
  );
  await vi.runAllTimersAsync();
  const r = await settled;
  if (r.ok) return r.v;
  throw r.e;
}

describe("koneksi database sementara", () => {
  it("mengenali galat koneksi, bukan galat data", () => {
    expect(isTransientDbError(unreachable)).toBe(true);
    expect(isTransientDbError(closed)).toBe(true);
    expect(isTransientDbError(new Error("Connection reset by peer (ECONNRESET)"))).toBe(true);
    expect(isTransientDbError(Object.assign(new Error("Unique constraint"), { code: "P2002" }))).toBe(false);
  });

  it("membedakan koneksi gagal dibuat (aman untuk operasi tulis) dari koneksi putus di tengah", () => {
    expect(isConnectError(unreachable)).toBe(true);
    expect(isConnectError(Object.assign(new Error("init"), { name: "PrismaClientInitializationError" }))).toBe(true);
    expect(isConnectError(closed)).toBe(false);
  });

  it("mengulang query saat koneksi terputus lalu berhasil", async () => {
    const run = vi.fn().mockRejectedValueOnce(unreachable).mockResolvedValue(42);
    await expect(withRetry(run, [0, 0])).resolves.toBe(42);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("tidak mengulang galat non-koneksi", async () => {
    const run = vi.fn().mockRejectedValue(new Error("bug"));
    await expect(withRetry(run, [0, 0])).rejects.toThrow("bug");
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("safe() memakai cadangan bila query gagal", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const run = vi.fn().mockRejectedValue(unreachable);
    await expect(safe(run, "cadangan")).resolves.toBe("cadangan");
  });
});

describe("pengulangan otomatis di Prisma client", () => {
  it("memperlonggar batas waktu transaksi", () => {
    expect(captured.options?.transactionOptions).toEqual({ maxWait: 10_000, timeout: 20_000 });
  });

  it("query baca diulang saat koneksi putus di tengah jalan", async () => {
    const query = vi.fn().mockRejectedValueOnce(closed).mockResolvedValue([1]);
    await expect(flush(captured.allOps!({ operation: "findMany", args: {}, query }))).resolves.toEqual([1]);
    expect(query).toHaveBeenCalledTimes(2);
  });

  it("query tulis diulang bila koneksi belum terbentuk", async () => {
    const query = vi.fn().mockRejectedValueOnce(unreachable).mockResolvedValue({ id: "a" });
    await expect(flush(captured.allOps!({ operation: "create", args: {}, query }))).resolves.toEqual({ id: "a" });
    expect(query).toHaveBeenCalledTimes(2);
  });

  it("query tulis TIDAK diulang bila koneksi putus di tengah (mencegah data ganda)", async () => {
    const query = vi.fn().mockRejectedValue(closed);
    await expect(flush(captured.allOps!({ operation: "create", args: {}, query }))).rejects.toBe(closed);
    expect(query).toHaveBeenCalledTimes(1);
  });

  it("menyerah setelah 4 percobaan", async () => {
    const query = vi.fn().mockRejectedValue(unreachable);
    await expect(flush(captured.allOps!({ operation: "findFirst", args: {}, query }))).rejects.toBe(unreachable);
    expect(query).toHaveBeenCalledTimes(4);
  });

  it("transaksi diulang hanya bila gagal dimulai", async () => {
    const run = vi.fn().mockRejectedValueOnce(txStart).mockResolvedValue("ok");
    await expect(flush(retryTransaction(run))).resolves.toBe("ok");
    expect(run).toHaveBeenCalledTimes(2);

    const broken = vi.fn().mockRejectedValue(closed);
    await expect(flush(retryTransaction(broken))).rejects.toBe(closed);
    expect(broken).toHaveBeenCalledTimes(1);
  });
});
