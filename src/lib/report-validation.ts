// Validasi angka laporan mingguan (fungsi murni, diuji di tests/report-validation.test.ts).
import { CROSS_LIMITS } from "@/lib/indicators";

export type IndicatorRule = {
  key: string;
  label: string;
  required: boolean;
  minValue: number;
  maxValue: number;
};

export type Values = Record<string, number | null>;
export type FieldMessages = Record<string, string>;

/** Membaca teks isian menjadi angka. Kosong = null (belum diisi); 0 itu sah. */
export function parseValues(indicators: IndicatorRule[], raw: Record<string, string | undefined>): { values: Values; errors: FieldMessages } {
  const values: Values = {};
  const errors: FieldMessages = {};
  for (const ind of indicators) {
    const text = (raw[ind.key] ?? "").trim();
    if (text === "") {
      values[ind.key] = null;
      continue;
    }
    if (!/^\d{1,7}$/.test(text)) {
      errors[ind.key] = `${ind.label}: isi dengan bilangan bulat 0 atau lebih (tanpa titik/koma).`;
      values[ind.key] = null;
      continue;
    }
    const n = Number(text);
    if (n < ind.minValue) errors[ind.key] = `${ind.label}: minimal ${ind.minValue}.`;
    else if (n > ind.maxValue) errors[ind.key] = `${ind.label}: melebihi batas wajar (${ind.maxValue}). Periksa kembali angkanya.`;
    values[ind.key] = n;
  }
  return { values, errors };
}

/** Indikator wajib harus terisi sebelum laporan dikirim/disetujui. */
export function missingRequired(indicators: IndicatorRule[], values: Values): FieldMessages {
  const errors: FieldMessages = {};
  for (const ind of indicators) {
    if (ind.required && (values[ind.key] === null || values[ind.key] === undefined)) {
      errors[ind.key] = `${ind.label} wajib diisi (isi 0 bila tidak ada).`;
    }
  }
  return errors;
}

/** Aturan silang, mis. balita stunting ≤ balita terdata. Hanya diperiksa bila kedua nilai terisi. */
export function crossValidate(values: Values, labels: Record<string, string> = {}): FieldMessages {
  const errors: FieldMessages = {};
  for (const rule of CROSS_LIMITS) {
    const v = values[rule.key];
    const max = values[rule.max];
    if (v == null || max == null) continue;
    if (v > max) {
      errors[rule.key] = `${labels[rule.key] ?? rule.key} (${v}) tidak boleh melebihi ${labels[rule.max] ?? rule.max} (${max}).`;
    }
  }
  return errors;
}

/** Semua pemeriksaan untuk pengiriman: rentang + wajib + silang. */
export function validateForSubmit(indicators: IndicatorRule[], values: Values): FieldMessages {
  const labels = Object.fromEntries(indicators.map((i) => [i.key, i.label]));
  const range: FieldMessages = {};
  for (const ind of indicators) {
    const v = values[ind.key];
    if (v == null) continue;
    if (v < ind.minValue) range[ind.key] = `${ind.label}: minimal ${ind.minValue}.`;
    else if (v > ind.maxValue) range[ind.key] = `${ind.label}: melebihi batas wajar (${ind.maxValue}).`;
  }
  return { ...crossValidate(values, labels), ...missingRequired(indicators, values), ...range };
}

/**
 * Peringatan anomali untuk pemeriksa (BUKAN galat):
 * - berubah lebih dari 50% dibanding minggu lalu (dan selisih minimal 3, agar angka kecil tidak berisik),
 * - naik dari 0 menjadi 10 atau lebih,
 * - mendekati batas atas wajar (≥ 80% dari nilai maksimum).
 */
export function detectAnomalies(indicators: IndicatorRule[], values: Values, previous: Values): FieldMessages {
  const warnings: FieldMessages = {};
  for (const ind of indicators) {
    const v = values[ind.key];
    if (v == null) continue;
    const prev = previous[ind.key];
    if (prev != null) {
      const diff = v - prev;
      if (prev > 0 && Math.abs(diff) / prev > 0.5 && Math.abs(diff) >= 3) {
        const pct = Math.round((diff / prev) * 100);
        warnings[ind.key] = `Berubah ${pct > 0 ? "+" : ""}${pct}% dari minggu lalu (${prev} → ${v}).`;
        continue;
      }
      if (prev === 0 && v >= 10) {
        warnings[ind.key] = `Naik dari 0 menjadi ${v} dalam seminggu.`;
        continue;
      }
    }
    if (ind.maxValue > 0 && v >= ind.maxValue * 0.8) {
      warnings[ind.key] = `Mendekati batas atas wajar (${v} dari maks. ${ind.maxValue}).`;
    }
  }
  return warnings;
}
