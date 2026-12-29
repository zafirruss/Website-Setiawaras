import "server-only";
import { prisma } from "@/lib/db";
import type { FieldDef, FieldOption, ModuleConfig } from "@/lib/modules";
import { dusunLabel, toDateInput } from "@/lib/utils";

/* eslint-disable @typescript-eslint/no-explicit-any */

export async function loadFormOptions(
  mod?: ModuleConfig,
): Promise<{ categories: FieldOption[]; healthIssues: FieldOption[]; dusuns: FieldOption[] }> {
  const [categories, issues, dusuns] = await Promise.all([
    mod?.categoryType
      ? prisma.contentCategory.findMany({ where: { type: mod.categoryType }, orderBy: { name: "asc" } })
      : Promise.resolve([]),
    mod?.key === "tanaman-obat" ? prisma.healthIssue.findMany({ orderBy: { name: "asc" } }) : Promise.resolve([]),
    mod?.fields.some((f) => f.optionsKey === "dusuns")
      ? prisma.dusun.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, isActive: true } })
      : Promise.resolve([]),
  ]);
  return {
    categories: categories.map((c) => ({ value: c.id, label: c.name })),
    healthIssues: issues.map((h) => ({ value: h.id, label: h.status === "PUBLISHED" ? h.name : `${h.name} (belum terbit)` })),
    dusuns: dusuns.map((d) => ({ value: d.id, label: d.isActive ? dusunLabel(d.name) : `${dusunLabel(d.name)} (nonaktif)` })),
  };
}

function toRepeaterValue(value: any, sub: FieldDef[]): Record<string, string>[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const out: Record<string, string> = {};
    for (const s of sub) {
      const v = item?.[s.name];
      out[s.name] = s.type === "date" ? (v instanceof Date ? toDateInput(v) : v ? String(v).slice(0, 10) : "") : v == null ? "" : String(v);
    }
    return out;
  });
}

/** Mengubah baris database menjadi nilai awal form (tanpa Date/null agar aman dikirim ke client). */
export function toInitial(fields: FieldDef[], row: any | null): Record<string, any> {
  const out: Record<string, any> = {};
  for (const f of fields) {
    let v = row?.[f.name];
    if (row) {
      if (f.name === "healthIssueIds") v = (row.healthIssues ?? []).map((h: any) => h.healthIssueId);
      if (f.name === "altText") v = row.media?.altText ?? "";
    }
    switch (f.type) {
      case "checkbox":
        out[f.name] = Boolean(v);
        break;
      case "date":
        out[f.name] = v instanceof Date ? toDateInput(v) : "";
        break;
      case "number":
        out[f.name] = v == null ? "" : String(v);
        break;
      case "lines":
        out[f.name] = Array.isArray(v) ? v.join("\n") : "";
        break;
      case "multiselect":
        out[f.name] = Array.isArray(v) ? v : [];
        break;
      case "repeater": {
        const source = f.name === "assemblyPoints" ? row?.assemblyPoints : v;
        out[f.name] = toRepeaterValue(source, f.fields ?? []);
        break;
      }
      default:
        out[f.name] = v ?? "";
    }
  }
  return out;
}

export function mediaMap(row: any | null): Record<string, { url: string; name: string }> {
  const map: Record<string, { url: string; name: string }> = {};
  if (row?.media) map[row.media.id] = { url: row.media.url, name: row.media.fileName };
  if (row?.downloadMedia) map[row.downloadMedia.id] = { url: row.downloadMedia.url, name: row.downloadMedia.fileName };
  return map;
}
