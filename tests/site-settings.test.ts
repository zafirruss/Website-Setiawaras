import { describe, expect, it } from "vitest";
import { parseFields } from "@/lib/form";
import { isAllowedLink, PAGE_KEYS, SETTING_DEFAULTS, SETTING_FIELDS } from "@/lib/site-settings";
import { pageInfo } from "@/lib/site";
import { isLocalImage } from "@/lib/utils";

function formWith(overrides: Record<string, string> = {}): FormData {
  const fd = new FormData();
  for (const f of SETTING_FIELDS) fd.set(f.name, f.type === "image" ? "" : SETTING_DEFAULTS[f.name]);
  for (const [k, v] of Object.entries(overrides)) fd.set(k, v);
  return fd;
}

describe("tampilan website", () => {
  it("nama isian unik", () => {
    const names = SETTING_FIELDS.map((f) => f.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("tulisan bawaan tidak melebihi batas karakter", () => {
    for (const f of SETTING_FIELDS) if (f.max) expect(f.def.length, f.name).toBeLessThanOrEqual(f.max);
  });

  it("formulir dengan tulisan bawaan lolos validasi", () => {
    const r = parseFields(SETTING_FIELDS, formWith());
    expect(r.ok).toBe(true);
  });

  it("foto hasil unggahan (/media/...) diterima", () => {
    const r = parseFields(SETTING_FIELDS, formWith({ heroImage: "/media/cmxoee1e90005u4ccq52lubiv.png", logoImage: "/media/abcdefghij1234.webp" }));
    expect(r.ok).toBe(true);
    expect(isLocalImage("/media/cmxoee1e90005u4ccq52lubiv.png")).toBe(true);
    expect(isLocalImage("/media/../etc/passwd")).toBe(false);
  });

  it("foto dari alamat http (tidak aman) ditolak", () => {
    const r = parseFields(SETTING_FIELDS, formWith({ heroImage: "http://contoh.com/a.jpg" }));
    expect(r.ok).toBe(false);
  });

  it("tujuan tombol hanya halaman sendiri atau https", () => {
    expect(isAllowedLink("/wisata")).toBe(true);
    expect(isAllowedLink("https://wa.me/628123")).toBe(true);
    expect(isAllowedLink("//jahat.com")).toBe(false);
    expect(isAllowedLink("javascript:alert(1)")).toBe(false);
    expect(isAllowedLink("http://contoh.com")).toBe(false);
    for (const f of SETTING_FIELDS) if (f.link) expect(isAllowedLink(f.def), f.name).toBe(true);
  });

  it("judul halaman bawaan satu sumber dengan pageInfo", () => {
    for (const p of PAGE_KEYS) expect(pageInfo[p.key]).toEqual({ title: p.title, eyebrow: p.eyebrow, desc: p.desc });
  });
});
