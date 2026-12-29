// Perhitungan statistik desa dari laporan DISETUJUI (fungsi murni, diuji di tests/stats.test.ts).
//
// Aturan:
// - STOCK  = nilai dari laporan APPROVED terbaru per dusun, lalu dijumlahkan antar dusun.
// - FLOW   = dijumlahkan pada jendela waktu yang diminta (default 4 minggu terakhir yang ada datanya).
// - Penduduk = data awal dusun + Σ(lahir + pindah masuk − meninggal − pindah keluar) dari laporan APPROVED
//              sejak tanggal data awal + koreksi resmi (PopulationAdjustment). Sama untuk laki-laki, perempuan, KK.
// - Dusun tanpa laporan disetujui dihitung ke cakupan, BUKAN dianggap nol.
// - Isian langsung (menu "Isi Data Desa", angka tingkat desa) MENGGANTIKAN hasil laporan dusun untuk indikator itu.
// - Publik: agregat tingkat desa, hanya indikator publicVisible, indikator sensitif bernilai 1–4 → "< 5".
//   Satu-satunya rincian per dusun yang dibuka ke publik adalah JUMLAH PENDUDUK (L/P/KK). Total desa = Σ dusun.
import { AID_KEYS, DISEASE_KEYS, POPULATION_KEYS } from "@/lib/indicators";
import { compareWeeks, shiftWeek, weekInfo, type IsoWeek } from "@/lib/week";

export type StatsIndicator = {
  key: string;
  label: string;
  unit: string;
  kind: "FLOW" | "STOCK";
  group: string;
  publicVisible: boolean;
  sensitive: boolean;
  isActive: boolean;
  sortOrder: number;
  /** Nama bagian buatan pengguna (bila ada), untuk pengelompokan di dashboard publik. */
  sectionName?: string | null;
};

export type StatsDusun = {
  id: string;
  name: string;
  isActive: boolean;
  baselineMale: number;
  baselineFemale: number;
  baselineHouseholds: number;
  baselineDate: Date | null;
};

/** Hanya laporan berstatus APPROVED yang boleh dimasukkan ke sini. */
export type StatsReport = {
  dusunId: string;
  year: number;
  week: number;
  weekStart: Date;
  approvedAt: Date | null;
  values: Record<string, number>;
};

export type StatsAdjustment = {
  dusunId: string;
  effectiveDate: Date;
  maleDelta: number;
  femaleDelta: number;
  householdDelta: number;
  createdAt?: Date;
};

/** Angka tingkat desa yang diisi langsung oleh pemerintah desa (tanpa laporan dusun). */
export type StatsDirect = { key: string; value: number; updatedAt: Date };

export type Population = { male: number; female: number; households: number; total: number };

export type DusunSummary = {
  id: string;
  name: string;
  population: Population | null;
  lastApproved: IsoWeek | null;
};

export type VillageStats = {
  hasData: boolean;
  version: string;
  updatedAt: Date | null;
  latestWeek: IsoWeek | null;
  coverage: { reporting: number; withData: number; total: number };
  population: Population | null;
  populationCoverage: number;
  /** Nilai STOCK terkini (jumlah antar dusun) per kunci indikator. */
  stock: Record<string, number>;
  /** Nilai FLOW dijumlahkan pada jendela 4 minggu terakhir. */
  flow4w: Record<string, number>;
  trend: { year: number; week: number; weekStart: Date; stunting: number | null; measured: number | null; disease: number; population: number | null }[];
  perDusun: DusunSummary[];
  /** Kunci indikator yang angkanya berasal dari isian langsung desa. */
  directKeys: string[];
};

const ZERO: Population = { male: 0, female: 0, households: 0, total: 0 };

/** Hash string pendek (djb2) untuk penanda versi. */
function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** Mutasi penduduk dari satu laporan. */
export function populationDelta(values: Record<string, number>): Population {
  const v = (k: string) => values[k] ?? 0;
  const male = v(POPULATION_KEYS.bornMale) + v(POPULATION_KEYS.inMale) - v(POPULATION_KEYS.diedMale) - v(POPULATION_KEYS.outMale);
  const female = v(POPULATION_KEYS.bornFemale) + v(POPULATION_KEYS.inFemale) - v(POPULATION_KEYS.diedFemale) - v(POPULATION_KEYS.outFemale);
  const households = v(POPULATION_KEYS.kkUp) - v(POPULATION_KEYS.kkDown);
  return { male, female, households, total: male + female };
}

function addPop(a: Population, b: Population): Population {
  return { male: a.male + b.male, female: a.female + b.female, households: a.households + b.households, total: a.total + b.total };
}

/**
 * Jumlah penduduk satu dusun sampai batas waktu tertentu (default: semua data).
 * Hanya dusun yang punya tanggal data awal yang dihitung (tanpa data awal, angkanya menyesatkan).
 */
export function dusunPopulation(
  dusun: StatsDusun,
  reports: StatsReport[],
  adjustments: StatsAdjustment[],
  until?: { week: IsoWeek; date: Date },
): Population | null {
  if (!dusun.baselineDate) return null;
  const since = dusun.baselineDate.getTime();
  let pop: Population = {
    male: dusun.baselineMale,
    female: dusun.baselineFemale,
    households: dusun.baselineHouseholds,
    total: dusun.baselineMale + dusun.baselineFemale,
  };
  for (const r of reports) {
    if (r.dusunId !== dusun.id) continue;
    if (r.weekStart.getTime() < since) continue;
    if (until && compareWeeks(r, until.week) > 0) continue;
    pop = addPop(pop, populationDelta(r.values));
  }
  for (const a of adjustments) {
    if (a.dusunId !== dusun.id) continue;
    if (a.effectiveDate.getTime() < since) continue;
    if (until && a.effectiveDate.getTime() > until.date.getTime()) continue;
    pop = addPop(pop, { male: a.maleDelta, female: a.femaleDelta, households: a.householdDelta, total: a.maleDelta + a.femaleDelta });
  }
  return pop;
}

/** Nilai STOCK terbaru per dusun (laporan terbaru yang memuat indikator itu, sampai minggu `upTo`), dijumlahkan. */
export function latestStockSum(reports: StatsReport[], dusunIds: Set<string>, key: string, upTo?: IsoWeek): number | null {
  const latest = new Map<string, StatsReport>();
  for (const r of reports) {
    if (!dusunIds.has(r.dusunId) || r.values[key] === undefined) continue;
    if (upTo && compareWeeks(r, upTo) > 0) continue;
    const cur = latest.get(r.dusunId);
    if (!cur || compareWeeks(r, cur) > 0) latest.set(r.dusunId, r);
  }
  if (latest.size === 0) return null;
  let sum = 0;
  for (const r of latest.values()) sum += r.values[key];
  return sum;
}

/** Jumlah FLOW pada rentang minggu [from, to]. */
export function flowSum(reports: StatsReport[], dusunIds: Set<string>, key: string, from: IsoWeek, to: IsoWeek): number {
  let sum = 0;
  for (const r of reports) {
    if (!dusunIds.has(r.dusunId)) continue;
    if (compareWeeks(r, from) < 0 || compareWeeks(r, to) > 0) continue;
    sum += r.values[key] ?? 0;
  }
  return sum;
}

export function computeVillageStats(input: {
  dusuns: StatsDusun[];
  indicators: StatsIndicator[];
  reports: StatsReport[];
  adjustments: StatsAdjustment[];
  direct?: StatsDirect[];
  trendWeeks?: number;
}): VillageStats {
  const { dusuns, indicators, adjustments } = input;
  const indicatorKeys = new Map(indicators.map((i) => [i.key, i]));
  const direct = (input.direct ?? []).filter((d) => indicatorKeys.has(d.key));
  const trendWeeks = input.trendWeeks ?? 12;
  const active = dusuns.filter((d) => d.isActive);
  const ids = new Set(active.map((d) => d.id));
  const reports = input.reports.filter((r) => ids.has(r.dusunId));

  let latestWeek: IsoWeek | null = null;
  let updatedAt: Date | null = null;
  for (const r of reports) {
    if (!latestWeek || compareWeeks(r, latestWeek) > 0) latestWeek = { year: r.year, week: r.week };
    if (r.approvedAt && (!updatedAt || r.approvedAt > updatedAt)) updatedAt = r.approvedAt;
  }
  const relevantAdjustments = adjustments.filter((a) => ids.has(a.dusunId));
  const lastAdjust = relevantAdjustments.reduce<number>((m, a) => Math.max(m, a.createdAt?.getTime() ?? a.effectiveDate.getTime()), 0);
  if (lastAdjust && (!updatedAt || lastAdjust > updatedAt.getTime())) updatedAt = new Date(lastAdjust);
  for (const d of direct) if (!updatedAt || d.updatedAt > updatedAt) updatedAt = d.updatedAt;

  const perDusun: DusunSummary[] = active.map((d) => {
    let last: IsoWeek | null = null;
    for (const r of reports) if (r.dusunId === d.id && (!last || compareWeeks(r, last) > 0)) last = { year: r.year, week: r.week };
    return { id: d.id, name: d.name, population: dusunPopulation(d, reports, relevantAdjustments), lastApproved: last };
  });

  // Versi berubah setiap kali ada persetujuan, pembukaan kembali (jumlah laporan berkurang), koreksi penduduk,
  // atau perubahan data awal/nama dusun (tanda tangan penduduk per dusun ikut di-hash).
  const popSignature = perDusun
    .map((d) => `${d.id}:${d.name}:${d.population ? `${d.population.male},${d.population.female},${d.population.households}` : "-"}`)
    .join(";");
  const directSignature = direct.map((d) => `${d.key}=${d.value}`).sort().join(";");
  const version = [
    updatedAt?.toISOString() ?? "0",
    reports.length,
    relevantAdjustments.length,
    active.length,
    hash(popSignature),
    hash(directSignature),
  ].join("|");

  const withPop = perDusun.filter((d) => d.population);
  const population = withPop.length ? withPop.reduce((acc, d) => addPop(acc, d.population!), ZERO) : null;

  const stock: Record<string, number> = {};
  const flow4w: Record<string, number> = {};
  const trend: VillageStats["trend"] = [];

  if (latestWeek) {
    const from4 = shiftWeek(latestWeek.year, latestWeek.week, -3);
    for (const ind of indicators) {
      if (ind.kind === "STOCK") {
        const s = latestStockSum(reports, ids, ind.key);
        if (s !== null) stock[ind.key] = s;
      } else {
        flow4w[ind.key] = flowSum(reports, ids, ind.key, from4, latestWeek);
      }
    }
    for (let i = trendWeeks - 1; i >= 0; i--) {
      const w = shiftWeek(latestWeek.year, latestWeek.week, -i);
      const stunting = latestStockSum(reports, ids, "balita_stunting", w);
      const measured = latestStockSum(reports, ids, "balita_terdata", w);
      const disease = DISEASE_KEYS.reduce((s, k) => s + flowSum(reports, ids, k, w, w), 0);
      const pops = active.map((d) => dusunPopulation(d, reports, relevantAdjustments, { week: w, date: weekInfo(w.year, w.week).weekEnd }));
      const known = pops.filter((p): p is Population => p !== null);
      trend.push({
        year: w.year,
        week: w.week,
        weekStart: w.weekStart,
        stunting,
        measured,
        disease,
        population: known.length ? known.reduce((s, p) => s + p.total, 0) : null,
      });
    }
  }

  // Isian langsung desa menggantikan hasil laporan dusun.
  for (const d of direct) {
    if (indicatorKeys.get(d.key)!.kind === "STOCK") stock[d.key] = d.value;
    else flow4w[d.key] = d.value;
  }

  const reporting = latestWeek ? new Set(reports.filter((r) => r.year === latestWeek!.year && r.week === latestWeek!.week).map((r) => r.dusunId)).size : 0;
  const withData = new Set(reports.map((r) => r.dusunId)).size;

  return {
    hasData: reports.length > 0 || population !== null || direct.length > 0,
    version,
    updatedAt,
    latestWeek,
    coverage: { reporting, withData, total: active.length },
    population,
    populationCoverage: withPop.length,
    stock,
    flow4w,
    trend,
    perDusun,
    directKeys: direct.map((d) => d.key),
  };
}

/* ───────────── Versi publik (disamarkan) ───────────── */

export type Masked = { value: number | null; label: string };

const nf = new Intl.NumberFormat("id-ID");

/** Penyamaran angka kecil: indikator sensitif dengan total 1–4 ditampilkan "< 5". */
export function mask(value: number, sensitive: boolean): Masked {
  if (sensitive && value >= 1 && value <= 4) return { value: null, label: "< 5" };
  return { value, label: nf.format(value) };
}

function pct(n: number): string {
  return `${n.toLocaleString("id-ID", { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
}

export type PublicMetric = {
  key: string;
  label: string;
  unit: string;
  kind: "FLOW" | "STOCK";
  value: Masked;
  direct?: boolean;
  /** Nama bagian buatan pengguna; kosong = "Data lainnya". */
  section?: string;
};

export type PublicDusun = {
  id: string;
  name: string;
  population: Population | null;
  /** Porsi terhadap total penduduk desa (persen, 1 desimal). */
  share: number | null;
  lastApproved: { year: number; week: number } | null;
};

export type PublicStats = {
  hasData: boolean;
  version: string;
  updatedAt: string | null;
  latestWeek: { year: number; week: number; start: string; end: string } | null;
  coverage: { reporting: number; withData: number; total: number };
  population: (Population & { coverage: number }) | null;
  /** Penduduk per dusun (urut sesuai urutan dusun). `population` null = dusun belum punya data awal. */
  dusuns: PublicDusun[];
  stunting: { count: Masked; measured: number; prevalence: number | null; prevalenceLabel: string } | null;
  toddlers: Masked | null;
  pregnant: Masked | null;
  disease4w: Masked | null;
  aid: { key: string; label: string; value: Masked }[];
  disasters4w: Masked | null;
  affected4w: Masked | null;
  others: PublicMetric[];
  /** Kunci indikator publik yang angkanya diisi langsung oleh pemerintah desa (bukan jumlah 4 minggu laporan dusun). */
  direct: string[];
  trend: { label: string; start: string; stuntingPct: number | null; disease: number | null; population: number | null }[];
};

const FEATURED = new Set([
  ...Object.values(POPULATION_KEYS),
  ...DISEASE_KEYS,
  ...AID_KEYS,
  "balita_stunting",
  "balita_terdata",
  "ibu_hamil",
  "kejadian_bencana",
  "warga_terdampak_bencana",
]);

export function emptyPublicStats(): PublicStats {
  return {
    hasData: false,
    version: "0",
    updatedAt: null,
    latestWeek: null,
    coverage: { reporting: 0, withData: 0, total: 0 },
    population: null,
    dusuns: [],
    stunting: null,
    toddlers: null,
    pregnant: null,
    disease4w: null,
    aid: [],
    disasters4w: null,
    affected4w: null,
    others: [],
    direct: [],
    trend: [],
  };
}

/**
 * Mengubah statistik internal menjadi data yang aman untuk publik.
 * Rincian per dusun HANYA untuk jumlah penduduk; indikator kesehatan/bantuan/bencana tetap agregat desa.
 */
export function toPublicStats(stats: VillageStats, indicators: StatsIndicator[]): PublicStats {
  const pub = new Map(indicators.filter((i) => i.publicVisible && i.isActive).map((i) => [i.key, i]));
  const stockOf = (key: string): Masked | null => {
    const ind = pub.get(key);
    if (!ind || stats.stock[key] === undefined) return null;
    return mask(stats.stock[key], ind.sensitive);
  };
  const flowOf = (keys: string[]): Masked | null => {
    const inds = (keys.map((k) => pub.get(k)).filter(Boolean) as StatsIndicator[]).filter((i) => stats.flow4w[i.key] !== undefined);
    if (inds.length === 0) return null;
    const total = inds.reduce((s, i) => s + stats.flow4w[i.key], 0);
    return mask(total, inds.some((i) => i.sensitive));
  };
  const directSet = new Set(stats.directKeys ?? []);

  let stunting: PublicStats["stunting"] = null;
  const stuntInd = pub.get("balita_stunting");
  const measuredInd = pub.get("balita_terdata");
  if (stuntInd && measuredInd && stats.stock.balita_stunting !== undefined && stats.stock.balita_terdata !== undefined) {
    const count = stats.stock.balita_stunting;
    const measured = stats.stock.balita_terdata;
    const masked = mask(count, stuntInd.sensitive);
    const prevalence = measured > 0 ? Math.round((count / measured) * 1000) / 10 : null;
    let prevalenceLabel = prevalence === null ? "–" : pct(prevalence);
    // Bila jumlah kasus disamarkan, prevalensi juga hanya ditampilkan sebagai batas atas.
    if (masked.value === null && measured > 0) prevalenceLabel = `< ${pct(Math.round((5 / measured) * 1000) / 10)}`;
    stunting = { count: masked, measured, prevalence: masked.value === null ? null : prevalence, prevalenceLabel };
  }

  const trend = stats.trend.map((t) => {
    let stuntingPct: number | null = null;
    if (stuntInd && measuredInd && t.stunting !== null && t.measured) {
      const hidden = stuntInd.sensitive && t.stunting >= 1 && t.stunting <= 4;
      stuntingPct = hidden ? null : Math.round((t.stunting / t.measured) * 1000) / 10;
    }
    const diseaseInds = DISEASE_KEYS.map((k) => pub.get(k)).filter(Boolean) as StatsIndicator[];
    const diseaseHidden = diseaseInds.some((i) => i.sensitive) && t.disease >= 1 && t.disease <= 4;
    return {
      label: `M${t.week}`,
      start: t.weekStart.toISOString(),
      stuntingPct,
      disease: diseaseInds.length && !diseaseHidden ? t.disease : null,
      population: t.population,
    };
  });

  const others: PublicMetric[] = [...pub.values()]
    .filter((i) => !FEATURED.has(i.key))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .flatMap((i) => {
      const raw = i.kind === "STOCK" ? stats.stock[i.key] : stats.flow4w[i.key];
      if (raw === undefined) return [];
      return [
        {
          key: i.key,
          label: i.label,
          unit: i.unit,
          kind: i.kind,
          value: mask(raw, i.sensitive),
          direct: directSet.has(i.key),
          ...(i.sectionName ? { section: i.sectionName } : {}),
        },
      ];
    });

  const lw = stats.latestWeek ? weekInfo(stats.latestWeek.year, stats.latestWeek.week) : null;
  return {
    hasData: stats.hasData,
    version: stats.version,
    updatedAt: stats.updatedAt?.toISOString() ?? null,
    latestWeek: lw ? { year: lw.year, week: lw.week, start: lw.weekStart.toISOString(), end: lw.weekEnd.toISOString() } : null,
    coverage: stats.coverage,
    population: stats.population ? { ...stats.population, coverage: stats.populationCoverage } : null,
    dusuns: stats.perDusun.map((d) => ({
      id: d.id,
      name: d.name,
      population: d.population,
      share:
        d.population && stats.population && stats.population.total > 0
          ? Math.round((d.population.total / stats.population.total) * 1000) / 10
          : null,
      lastApproved: d.lastApproved ? { year: d.lastApproved.year, week: d.lastApproved.week } : null,
    })),
    stunting,
    toddlers: stockOf("balita_terdata"),
    pregnant: stockOf("ibu_hamil"),
    disease4w: flowOf(DISEASE_KEYS),
    aid: AID_KEYS.flatMap((k) => {
      const m = stockOf(k);
      return m ? [{ key: k, label: pub.get(k)!.label, value: m }] : [];
    }),
    disasters4w: flowOf(["kejadian_bencana"]),
    affected4w: flowOf(["warga_terdampak_bencana"]),
    others,
    direct: [...directSet].filter((k) => pub.has(k)),
    trend,
  };
}
