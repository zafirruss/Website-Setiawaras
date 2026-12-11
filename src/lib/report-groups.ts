import { GROUP_LABEL, GROUP_ORDER, type GroupKey } from "@/lib/indicators";

/** Mengelompokkan indikator per kelompok sesuai urutan baku. */
export function groupIndicators<T extends { group: string }>(items: T[]): { key: string; label: string; items: T[] }[] {
  return GROUP_ORDER.map((g) => ({ key: g, label: GROUP_LABEL[g as GroupKey], items: items.filter((i) => i.group === g) })).filter(
    (g) => g.items.length > 0,
  );
}
