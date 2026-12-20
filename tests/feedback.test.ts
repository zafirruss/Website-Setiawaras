import { describe, expect, it } from "vitest";
import { feedbackSchema } from "@/lib/feedback";

const base = { name: "Ujang", topic: "Saran", page: "Umum", message: "Mohon tambahkan jadwal posyandu di website desa." };
const err = (input: Partial<typeof base>) => {
  const r = feedbackSchema.safeParse({ ...base, ...input });
  return r.success ? null : r.error.issues[0]?.message;
};

describe("validasi saran & masukan", () => {
  it("menerima masukan yang wajar dan merapikan spasi", () => {
    const r = feedbackSchema.parse({ ...base, name: "  Ujang  ", message: "  Mohon tambahkan jadwal posyandu.\n\n\n\nTerima kasih  " });
    expect(r.name).toBe("Ujang");
    expect(r.message).toBe("Mohon tambahkan jadwal posyandu.\n\nTerima kasih");
  });
  it("nama boleh kosong", () => {
    expect(err({ name: "" })).toBeNull();
  });
  it("menolak pesan terlalu pendek", () => {
    expect(err({ message: "halo" })).toMatch(/minimal/);
  });
  it("menolak tautan", () => {
    expect(err({ message: "Promo murah cek https://contoh.xyz sekarang" })).toMatch(/tautan/);
    expect(err({ message: "Kunjungi situs judi-online.com sekarang juga" })).toMatch(/tautan/);
  });
  it("menolak nomor HP / NIK agar data pribadi tidak tampil publik", () => {
    expect(err({ message: "Hubungi saya di 0812-3456-7890 ya pak" })).toMatch(/nomor/);
    expect(err({ message: "NIK saya 3206123456780001 mohon dicek" })).toMatch(/nomor/);
  });
  it("menolak topik atau halaman di luar daftar", () => {
    expect(err({ topic: "Iklan" })).toMatch(/jenis/);
    expect(err({ page: "Lainnya" })).toMatch(/halaman/);
  });
  it("menolak pesan acak", () => {
    expect(err({ message: "aaaaaaaaaaaaaaaaaaaa" })).not.toBeNull();
  });
});
