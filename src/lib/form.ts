// Membaca FormData dan memvalidasinya dengan Zod berdasarkan definisi field.
// Dipakai di server (validasi ulang semua input, PRD 11.1 dan 13.1).
import { z } from "zod";
import type { FieldDef } from "@/lib/modules";
import { isAllowedMapsUrl, isHttpsUrl, isLocalImage } from "@/lib/utils";

// Minimal 3 karakter agar nomor darurat pendek (112, 119, 113) bisa disimpan di kontak darurat.
const PHONE = /^[+0-9()\-\s]{3,20}$/;

function str(label: string, max: number) {
  return z
    .string({ invalid_type_error: `${label} tidak valid.` })
    .trim()
    .max(max, `${label} maksimal ${max} karakter.`);
}

function blankToNull(v: string): string | null {
  return v === "" ? null : v;
}

function fieldSchema(f: FieldDef): z.ZodTypeAny {
  const label = f.label.replace(/\s*\(.*?\)\s*/g, " ").trim();
  switch (f.type) {
    case "text":
    case "textarea": {
      const max = f.max ?? (f.type === "textarea" ? 5000 : 200);
      return f.required
        ? str(label, max).min(1, `${label} wajib diisi.`)
        : str(label, max).transform(blankToNull);
    }
    case "tel": {
      const base = str(label, 20).refine((v) => v === "" || PHONE.test(v), `${label} tidak valid (hanya angka, +, spasi, tanda hubung).`);
      return f.required ? base.refine((v) => v !== "", `${label} wajib diisi.`) : base.transform(blankToNull);
    }
    case "url":
      return str(label, 500)
        .refine((v) => v === "" || isHttpsUrl(v), `${label} harus berupa tautan HTTPS yang valid.`)
        .transform(blankToNull);
    case "maps":
      return str(label, 500)
        .refine((v) => v === "" || isAllowedMapsUrl(v), `${label} harus tautan HTTPS dari Google Maps (maps.app.goo.gl atau google.com/maps).`)
        .transform(blankToNull);
    case "image":
      return str(label, 500)
        .refine((v) => v === "" || isHttpsUrl(v) || isLocalImage(v), `${label} harus berupa tautan HTTPS atau hasil unggahan.`)
        .transform(blankToNull);
    case "media": {
      const base = str(label, 60);
      return f.required ? base.min(1, `${label} wajib diunggah.`) : base.transform(blankToNull);
    }
    case "date": {
      return str(label, 10)
        .refine((v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), `${label} tidak valid.`)
        .refine((v) => {
          if (!f.noFuture || v === "") return true;
          const limit = Date.now() + 24 * 60 * 60 * 1000;
          return Date.parse(v) <= limit;
        }, `${label} tidak boleh di masa depan.`)
        .transform((v) => (v === "" ? null : new Date(`${v}T00:00:00.000Z`)));
    }
    case "number": {
      return str(label, 20)
        .transform((v) => (v === "" ? null : Number(v.replace(",", "."))))
        .refine((v) => v === null || Number.isFinite(v), `${label} harus berupa angka.`)
        .refine((v) => v === null || !f.int || Number.isInteger(v), `${label} harus berupa bilangan bulat.`)
        .refine((v) => v === null || f.min === undefined || v >= f.min, `${label} minimal ${f.min}.`)
        .refine((v) => v === null || f.max === undefined || v <= f.max, `${label} maksimal ${f.max}.`);
    }
    case "checkbox":
      return z.boolean();
    case "select": {
      const base = str(label, 80).refine(
        (v) => !f.options || v === "" || f.options.some((o) => o.value === v),
        `${label} tidak valid.`,
      );
      return f.required ? base.refine((v) => v !== "", `${label} wajib dipilih.`) : base.transform(blankToNull);
    }
    case "multiselect":
      return z.array(str(label, 60)).max(50, `${label} terlalu banyak.`);
    case "lines":
      return str(label, 12000)
        .transform((v) => v.split(/\r?\n/).map((s) => s.trim()).filter(Boolean))
        .pipe(z.array(z.string().max(400, `${label}: satu langkah maksimal 400 karakter.`)).max(30, `${label}: maksimal 30 langkah.`));
    case "repeater": {
      const sub: Record<string, z.ZodTypeAny> = {};
      for (const s of f.fields ?? []) sub[s.name] = withDefault(fieldSchema(s));
      return z.preprocess(
        (v) =>
          Array.isArray(v)
            ? v.filter((item) => item && typeof item === "object" && Object.values(item).some((x) => String(x ?? "").trim() !== ""))
            : v,
        z.array(z.object(sub)).max(f.maxItems ?? 20, `${label} maksimal ${f.maxItems ?? 20} item.`),
      );
    }
  }
}

function withDefault(schema: z.ZodTypeAny): z.ZodTypeAny {
  return z.preprocess((v) => (v === undefined || v === null ? "" : typeof v === "number" ? String(v) : v), schema);
}

export function buildSchema(fields: FieldDef[]) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const f of fields) shape[f.name] = fieldSchema(f);
  return z.object(shape);
}

function asString(v: FormDataEntryValue | null): string {
  return typeof v === "string" ? v : "";
}

export function readForm(fields: FieldDef[], fd: FormData): Record<string, unknown> {
  const raw: Record<string, unknown> = {};
  for (const f of fields) {
    switch (f.type) {
      case "checkbox":
        raw[f.name] = fd.get(f.name) === "on";
        break;
      case "multiselect":
        raw[f.name] = fd.getAll(f.name).map((v) => asString(v));
        break;
      case "repeater": {
        try {
          raw[f.name] = JSON.parse(asString(fd.get(f.name)) || "[]");
        } catch {
          raw[f.name] = "__invalid__";
        }
        break;
      }
      default:
        raw[f.name] = asString(fd.get(f.name));
    }
  }
  return raw;
}

export type ParseResult =
  | { ok: true; data: Record<string, any> }
  | { ok: false; errors: Record<string, string>; message: string };

export function parseFields(fields: FieldDef[], fd: FormData): ParseResult {
  const schema = buildSchema(fields);
  const result = schema.safeParse(readForm(fields, fd));
  if (result.success) return { ok: true, data: result.data };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const name = String(issue.path[0] ?? "form");
    let message = issue.message;
    if (issue.path.length > 1 && typeof issue.path[1] === "number") {
      const def = fields.find((f) => f.name === name);
      message = `${def?.itemLabel ?? def?.label ?? name} #${issue.path[1] + 1}: ${issue.message}`;
    }
    if (!errors[name]) errors[name] = message;
  }
  const first = Object.values(errors)[0] ?? "Periksa kembali isian formulir.";
  return { ok: false, errors, message: first };
}
