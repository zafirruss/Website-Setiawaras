import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@prisma/client", () => ({
  PrismaClient: class {
    $extends() {
      return this;
    }
  },
}));

const { critical, safe } = await import("@/lib/db");

describe("critical(): isi utama halaman", () => {
  afterEach(() => {
    delete process.env.NEXT_PHASE;
    vi.restoreAllMocks();
  });

  it("mengembalikan hasil bila query berhasil", async () => {
    await expect(critical(async () => [1, 2], [])).resolves.toEqual([1, 2]);
  });

  it("saat website berjalan, galat diteruskan (bukan halaman kosong / 404 palsu)", async () => {
    const boom = new Error("Can't reach database server");
    await expect(critical<number[]>(async () => Promise.reject(boom), [])).rejects.toBe(boom);
  });

  it("saat next build, memakai data cadangan agar build tidak gagal", async () => {
    process.env.NEXT_PHASE = "phase-production-build";
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(critical<string[]>(async () => Promise.reject(new Error("x")), ["cadangan"])).resolves.toEqual(["cadangan"]);
  });

  it("safe() tetap memakai cadangan untuk bagian pelengkap (header/footer)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(safe<string | null>(async () => Promise.reject(new Error("x")), null)).resolves.toBeNull();
  });
});
