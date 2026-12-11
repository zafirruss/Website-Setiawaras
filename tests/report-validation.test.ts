import { describe, expect, it } from "vitest";
import { crossValidate, detectAnomalies, missingRequired, parseValues, validateForSubmit, type IndicatorRule } from "@/lib/report-validation";

const ind = (key: string, max = 100, required = true): IndicatorRule => ({ key, label: key, required, minValue: 0, maxValue: max });
const rules = [ind("balita_terdata", 500), ind("balita_stunting"), ind("balita_gizi_buruk"), ind("ibu_hamil"), ind("ibu_hamil_risiko_tinggi"), ind("opsional", 100, false)];

describe("validasi laporan", () => {
  it("parseValues: kosong = null, 0 sah, tolak desimal/negatif/teks, batas atas", () => {
    const { values, errors } = parseValues(rules, { balita_terdata: "0", balita_stunting: "", ibu_hamil: "1.5", ibu_hamil_risiko_tinggi: "-1", balita_gizi_buruk: "101" });
    expect(values.balita_terdata).toBe(0);
    expect(values.balita_stunting).toBeNull();
    expect(errors.ibu_hamil).toBeDefined();
    expect(errors.ibu_hamil_risiko_tinggi).toBeDefined();
    expect(errors.balita_gizi_buruk).toMatch(/batas wajar/);
    expect(errors.balita_terdata).toBeUndefined();
  });
  it("wajib diisi: kosong tidak sah, 0 sah, opsional boleh kosong", () => {
    const e = missingRequired(rules, { balita_terdata: 0, balita_stunting: null, balita_gizi_buruk: 0, ibu_hamil: 0, ibu_hamil_risiko_tinggi: 0, opsional: null });
    expect(Object.keys(e)).toEqual(["balita_stunting"]);
  });
  it("aturan silang: stunting/gizi ≤ balita terdata, risti ≤ ibu hamil", () => {
    const e = crossValidate({ balita_terdata: 10, balita_stunting: 11, balita_gizi_buruk: 10, ibu_hamil: 2, ibu_hamil_risiko_tinggi: 3 });
    expect(Object.keys(e).sort()).toEqual(["balita_stunting", "ibu_hamil_risiko_tinggi"]);
  });
  it("validateForSubmit menggabungkan semua pemeriksaan", () => {
    const ok = validateForSubmit(rules, { balita_terdata: 50, balita_stunting: 5, balita_gizi_buruk: 0, ibu_hamil: 4, ibu_hamil_risiko_tinggi: 1, opsional: null });
    expect(ok).toEqual({});
  });
  it("anomali: >50% dari minggu lalu, naik dari 0, mendekati batas — sebagai peringatan", () => {
    const w = detectAnomalies(rules, { balita_terdata: 200, balita_stunting: 12, ibu_hamil: 10, balita_gizi_buruk: 85, ibu_hamil_risiko_tinggi: 2 }, { balita_terdata: 100, balita_stunting: 0, ibu_hamil: 9, balita_gizi_buruk: 80, ibu_hamil_risiko_tinggi: 1 });
    expect(w.balita_terdata).toMatch(/\+100%/);
    expect(w.balita_stunting).toMatch(/Naik dari 0/);
    expect(w.ibu_hamil).toBeUndefined();
    expect(w.balita_gizi_buruk).toMatch(/batas atas/);
    expect(w.ibu_hamil_risiko_tinggi).toBeUndefined(); // selisih kecil (1 → 2) tidak berisik
  });
});
