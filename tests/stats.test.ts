import { describe, expect, it } from "vitest";
import { computeVillageStats, dusunPopulation, mask, toPublicStats, type StatsDusun, type StatsIndicator, type StatsReport } from "@/lib/stats";
import { weekInfo } from "@/lib/week";

const I = (key: string, kind: "FLOW" | "STOCK", opts: Partial<StatsIndicator> = {}): StatsIndicator => ({
  key,
  label: key,
  unit: "orang",
  kind,
  group: "KESEHATAN",
  publicVisible: true,
  sensitive: false,
  isActive: true,
  sortOrder: 0,
  ...opts,
});
const indicators: StatsIndicator[] = [
  I("lahir_laki", "FLOW"),
  I("lahir_perempuan", "FLOW"),
  I("meninggal_laki", "FLOW"),
  I("pindah_keluar_perempuan", "FLOW"),
  I("kk_bertambah", "FLOW"),
  I("balita_terdata", "STOCK"),
  I("balita_stunting", "STOCK", { sensitive: true }),
  I("ibu_hamil", "STOCK"),
  I("kasus_baru_ispa", "FLOW"),
  I("kasus_baru_diare", "FLOW"),
  I("rahasia", "STOCK", { publicVisible: false }),
  I("umkm_aktif", "STOCK"),
];

const base = weekInfo(2026, 40).weekStart;
const D = (id: string, opts: Partial<StatsDusun> = {}): StatsDusun => ({
  id,
  name: `Dusun ${id}`,
  isActive: true,
  baselineMale: 100,
  baselineFemale: 100,
  baselineHouseholds: 50,
  baselineDate: base,
  ...opts,
});
const R = (dusunId: string, week: number, values: Record<string, number>): StatsReport => ({
  dusunId,
  year: 2026,
  week,
  weekStart: weekInfo(2026, week).weekStart,
  approvedAt: new Date(weekInfo(2026, week).deadline.getTime()),
  values,
});

describe("stats.ts", () => {
  it("T-26: penduduk = data awal + mutasi disetujui + koreksi", () => {
    const reports = [R("A", 40, { lahir_laki: 2, lahir_perempuan: 1, meninggal_laki: 1, kk_bertambah: 1 }), R("A", 41, { pindah_keluar_perempuan: 3 })];
    const adj = [{ dusunId: "A", effectiveDate: weekInfo(2026, 42).weekStart, maleDelta: 5, femaleDelta: -2, householdDelta: 2 }];
    expect(dusunPopulation(D("A"), reports, adj)).toEqual({ male: 106, female: 96, households: 53, total: 202 });
    // Laporan sebelum tanggal data awal tidak dihitung.
    expect(dusunPopulation(D("A", { baselineDate: weekInfo(2026, 41).weekStart }), reports, [])).toEqual({ male: 100, female: 97, households: 50, total: 197 });
    // Tanpa data awal → tidak dihitung (bukan nol).
    expect(dusunPopulation(D("A", { baselineDate: null }), reports, [])).toBeNull();
  });

  it("STOCK = laporan terbaru per dusun lalu dijumlahkan; FLOW = jumlah 4 minggu", () => {
    const reports = [
      R("A", 40, { balita_terdata: 50, balita_stunting: 10, kasus_baru_ispa: 1 }),
      R("A", 42, { balita_terdata: 52, balita_stunting: 8, kasus_baru_ispa: 2 }),
      R("B", 41, { balita_terdata: 30, balita_stunting: 6, kasus_baru_ispa: 4, kasus_baru_diare: 1 }),
      R("A", 38, { kasus_baru_ispa: 100 }), // di luar jendela 4 minggu (39–42)
    ];
    const s = computeVillageStats({ dusuns: [D("A"), D("B"), D("C")], indicators, reports, adjustments: [] });
    expect(s.latestWeek).toEqual({ year: 2026, week: 42 });
    expect(s.stock.balita_terdata).toBe(82); // 52 (A, minggu 42) + 30 (B, minggu 41)
    expect(s.stock.balita_stunting).toBe(14);
    expect(s.flow4w.kasus_baru_ispa).toBe(7);
    expect(s.coverage).toEqual({ reporting: 1, withData: 2, total: 3 }); // C tanpa laporan: dihitung ke cakupan
    expect(s.trend).toHaveLength(12);
    expect(s.trend.at(-1)).toMatchObject({ week: 42, stunting: 14, measured: 82, disease: 2 });
  });

  it("dusun nonaktif tidak dihitung", () => {
    const s = computeVillageStats({ dusuns: [D("A", { isActive: false }), D("B")], indicators, reports: [R("A", 40, { balita_terdata: 9 })], adjustments: [] });
    expect(s.stock.balita_terdata).toBeUndefined();
    expect(s.coverage.total).toBe(1);
  });

  it("prevalensi stunting dan publik hanya indikator publicVisible tanpa rincian dusun", () => {
    const reports = [R("A", 42, { balita_terdata: 100, balita_stunting: 12, rahasia: 7, umkm_aktif: 3 })];
    const pub = toPublicStats(computeVillageStats({ dusuns: [D("A")], indicators, reports, adjustments: [] }), indicators);
    expect(pub.stunting?.prevalence).toBe(12);
    expect(pub.stunting?.prevalenceLabel).toBe("12,0%");
    expect(JSON.stringify(pub)).not.toContain("rahasia");
    // Rincian per dusun hanya berisi jumlah penduduk, bukan indikator kesehatan.
    expect(pub.dusuns).toEqual([{ id: "A", name: "Dusun A", population: { male: 100, female: 100, households: 50, total: 200 }, share: 100, lastApproved: { year: 2026, week: 42 } }]);
    expect(Object.keys(pub.dusuns[0])).not.toContain("stock");
    expect(pub.others.map((o) => o.key)).toEqual(["umkm_aktif"]);
  });

  it("T-27: angka sensitif 1–4 disamarkan '< 5', termasuk prevalensinya", () => {
    expect(mask(3, true)).toEqual({ value: null, label: "< 5" });
    expect(mask(0, true).value).toBe(0);
    expect(mask(5, true).value).toBe(5);
    expect(mask(3, false).value).toBe(3);
    const reports = [R("A", 42, { balita_terdata: 200, balita_stunting: 3 })];
    const pub = toPublicStats(computeVillageStats({ dusuns: [D("A")], indicators, reports, adjustments: [] }), indicators);
    expect(pub.stunting?.count.label).toBe("< 5");
    expect(pub.stunting?.prevalence).toBeNull();
    expect(pub.stunting?.prevalenceLabel).toBe("< 2,5%");
    expect(pub.trend.at(-1)?.stuntingPct).toBeNull();
  });

  it("T-25: laporan yang dibuka kembali (tidak lagi APPROVED) keluar dari perhitungan dan versi berubah", () => {
    const a = R("A", 41, { balita_terdata: 50 });
    const b = R("A", 42, { balita_terdata: 60 });
    const before = computeVillageStats({ dusuns: [D("A")], indicators, reports: [a, b], adjustments: [] });
    const after = computeVillageStats({ dusuns: [D("A")], indicators, reports: [a], adjustments: [] });
    expect(before.stock.balita_terdata).toBe(60);
    expect(after.stock.balita_terdata).toBe(50);
    expect(after.version).not.toBe(before.version);
  });

  it("penduduk per dusun: total desa = jumlah dusun, porsi per dusun, dusun tanpa data awal tidak dihitung", () => {
    const reports = [R("A", 42, { lahir_laki: 2 }), R("B", 42, { pindah_keluar_perempuan: 4 })];
    const pub = toPublicStats(
      computeVillageStats({ dusuns: [D("A"), D("B"), D("C", { baselineDate: null })], indicators, reports, adjustments: [] }),
      indicators,
    );
    expect(pub.population?.total).toBe(398); // 202 + 196
    expect(pub.dusuns.map((d) => d.population?.total ?? null)).toEqual([202, 196, null]);
    expect(pub.dusuns.reduce((s, d) => s + (d.population?.total ?? 0), 0)).toBe(pub.population?.total);
    expect(pub.dusuns.map((d) => d.share)).toEqual([50.8, 49.2, null]);
  });

  it("versi berubah saat data awal dusun diubah walau tanpa laporan baru", () => {
    const before = computeVillageStats({ dusuns: [D("A")], indicators, reports: [], adjustments: [] });
    const after = computeVillageStats({ dusuns: [D("A", { baselineMale: 120 })], indicators, reports: [], adjustments: [] });
    expect(after.version).not.toBe(before.version);
  });

  it("isian langsung desa menggantikan angka laporan dusun & tampil walau belum ada laporan", () => {
    const at = new Date("2026-12-01T03:00:00Z");
    const extra = [...indicators, I("kk_penerima_pkh", "STOCK")];
    // Tanpa laporan sama sekali: angka isian langsung tetap tampil.
    const only = computeVillageStats({
      dusuns: [D("A", { baselineDate: null })],
      indicators: extra,
      reports: [],
      adjustments: [],
      direct: [{ key: "kk_penerima_pkh", value: 312, updatedAt: at }, { key: "kasus_baru_ispa", value: 7, updatedAt: at }],
    });
    expect(only.hasData).toBe(true);
    expect(only.updatedAt).toEqual(at);
    const pub = toPublicStats(only, extra);
    expect(pub.aid).toEqual([{ key: "kk_penerima_pkh", label: "kk_penerima_pkh", value: { value: 312, label: "312" } }]);
    expect(pub.disease4w?.value).toBe(7);
    expect(pub.direct.sort()).toEqual(["kasus_baru_ispa", "kk_penerima_pkh"]);

    // Dengan laporan: isian langsung diutamakan; indikator lain tetap dari laporan.
    const reports = [R("A", 40, { balita_terdata: 50, umkm_aktif: 4 })];
    const both = computeVillageStats({
      dusuns: [D("A")],
      indicators,
      reports,
      adjustments: [],
      direct: [{ key: "umkm_aktif", value: 20, updatedAt: at }, { key: "tidak_ada", value: 1, updatedAt: at }],
    });
    expect(both.stock.umkm_aktif).toBe(20);
    expect(both.stock.balita_terdata).toBe(50);
    expect(both.directKeys).toEqual(["umkm_aktif"]);
    const without = computeVillageStats({ dusuns: [D("A")], indicators, reports, adjustments: [] });
    expect(without.version).not.toBe(both.version);
  });

  it("data tambahan membawa nama bagiannya ke dashboard publik", () => {
    const at = new Date("2026-12-01T03:00:00Z");
    const extra = [...indicators, I("d_petani", "STOCK", { group: "LAINNYA", sectionName: "Pertanian" })];
    const s = computeVillageStats({ dusuns: [D("A")], indicators: extra, reports: [], adjustments: [], direct: [{ key: "d_petani", value: 120, updatedAt: at }] });
    const pub = toPublicStats(s, extra);
    expect(pub.others.find((o) => o.key === "d_petani")).toMatchObject({ section: "Pertanian", direct: true, value: { value: 120 } });
  });

  it("tanpa data → hasData false", () => {
    const s = computeVillageStats({ dusuns: [D("A", { baselineDate: null })], indicators, reports: [], adjustments: [] });
    expect(s.hasData).toBe(false);
  });
});
