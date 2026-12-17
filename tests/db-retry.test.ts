import { describe, expect, it, vi } from "vitest";

vi.mock("@prisma/client", () => ({ PrismaClient: class {} }));
const { isTransientDbError, withRetry, safe } = await import("@/lib/db");

const unreachable = Object.assign(new Error("Can't reach database server at `x.neon.tech:5432`"), { code: "P1001" });

describe("koneksi database sementara", () => {
  it("mengenali galat koneksi, bukan galat data", () => {
    expect(isTransientDbError(unreachable)).toBe(true);
    expect(isTransientDbError(new Error("Connection reset by peer (ECONNRESET)"))).toBe(true);
    expect(isTransientDbError(Object.assign(new Error("Unique constraint"), { code: "P2002" }))).toBe(false);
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

  it("safe() memakai cadangan setelah semua percobaan gagal", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.useFakeTimers();
    const run = vi.fn().mockRejectedValue(unreachable);
    const p = safe(run, "cadangan");
    await vi.runAllTimersAsync();
    await expect(p).resolves.toBe("cadangan");
    expect(run).toHaveBeenCalledTimes(3);
    vi.useRealTimers();
  });
});
