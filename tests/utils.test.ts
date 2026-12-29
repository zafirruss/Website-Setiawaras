import { describe, expect, it } from "vitest";
import { dusunLabel, tiktokAccount } from "@/lib/utils";

describe("tiktokAccount()", () => {
  it("menerima @nama, nama, atau tautan profil", () => {
    const want = { handle: "@desa.setiawaras", url: "https://www.tiktok.com/@desa.setiawaras" };
    expect(tiktokAccount("@desa.setiawaras")).toEqual(want);
    expect(tiktokAccount(" desa.setiawaras ")).toEqual(want);
    expect(tiktokAccount("https://www.tiktok.com/@desa.setiawaras?lang=id")).toEqual(want);
  });
  it("menolak isian kosong atau tidak valid", () => {
    expect(tiktokAccount("")).toBeNull();
    expect(tiktokAccount(null)).toBeNull();
    expect(tiktokAccount("desa setiawaras")).toBeNull();
    expect(tiktokAccount("https://evil.example/@x")).toBeNull();
  });
});

describe("dusunLabel()", () => {
  it("menambah awalan Dusun bila belum ada", () => {
    expect(dusunLabel("Sambawa")).toBe("Dusun Sambawa");
    expect(dusunLabel("Dusun Cipigan")).toBe("Dusun Cipigan");
  });
});
