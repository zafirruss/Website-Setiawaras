"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, type IndicatorGroup, type IndicatorKind } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/utils";
import { GROUP_ORDER } from "@/lib/indicators";
import type { ActionState } from "@/lib/types";

function go(path: string, msg: string, isError = false): never {
  const qs = new URLSearchParams({ msg });
  if (isError) qs.set("err", "1");
  redirect(`${path}?${qs.toString()}`);
}

function refreshStats() {
  revalidateTag("village-stats");
  revalidatePath("/data-desa");
  revalidatePath("/");
}

const intField = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? 0 : Number(v)))
    .refine((v) => Number.isInteger(v), `${label} harus bilangan bulat.`)
    .refine((v) => v >= min && v <= max, `${label} harus antara ${min} dan ${max}.`);

const optionalInt = (label: string, max: number) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || (Number.isInteger(v) && v >= 0 && v <= max), `${label} harus bilangan bulat 0–${max}.`);

const dateField = z
  .string()
  .trim()
  .refine((v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), "Tanggal tidak valid.")
  .transform((v) => (v === "" ? null : new Date(`${v}T00:00:00+07:00`)));

/* ───────────── Dusun ───────────── */

const dusunSchema = z.object({
  name: z.string().trim().min(2, "Nama dusun minimal 2 karakter.").max(80),
  slug: z.string().trim().max(80),
  displayOrder: intField("Urutan", 0, 999),
  rtCount: optionalInt("Jumlah RT", 200),
  rwCount: optionalInt("Jumlah RW", 100),
  baselineMale: intField("Penduduk laki-laki awal", 0, 100000),
  baselineFemale: intField("Penduduk perempuan awal", 0, 100000),
  baselineHouseholds: intField("Jumlah KK awal", 0, 100000),
  baselineDate: dateField,
});

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? String(fd.get(k)) : "");

export async function saveDusun(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireUser("master.manage");
  const id = str(fd, "id") || null;
  const parsed = dusunSchema.safeParse({
    name: str(fd, "name"),
    slug: str(fd, "slug"),
    displayOrder: str(fd, "displayOrder"),
    rtCount: str(fd, "rtCount"),
    rwCount: str(fd, "rwCount"),
    baselineMale: str(fd, "baselineMale"),
    baselineFemale: str(fd, "baselineFemale"),
    baselineHouseholds: str(fd, "baselineHouseholds"),
    baselineDate: str(fd, "baselineDate"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const d = parsed.data;
  const isActive = fd.get("isActive") === "on";
  const slug = slugify(d.slug || d.name) || "dusun";
  const hasBaseline = d.baselineMale + d.baselineFemale + d.baselineHouseholds > 0;
  if (hasBaseline && !d.baselineDate) return { error: "Isi tanggal data awal bila jumlah penduduk awal diisi." };

  const existing = id ? await prisma.dusun.findUnique({ where: { id } }) : null;
  if (id && !existing) return { error: "Dusun tidak ditemukan." };
  const data = {
    name: d.name,
    slug,
    displayOrder: d.displayOrder,
    isActive,
    rtCount: d.rtCount,
    rwCount: d.rwCount,
    baselineMale: d.baselineMale,
    baselineFemale: d.baselineFemale,
    baselineHouseholds: d.baselineHouseholds,
    baselineDate: d.baselineDate,
  };
  try {
    const saved = existing ? await prisma.dusun.update({ where: { id: existing.id }, data }) : await prisma.dusun.create({ data });
    const baselineChanged =
      existing &&
      (existing.baselineMale !== d.baselineMale ||
        existing.baselineFemale !== d.baselineFemale ||
        existing.baselineHouseholds !== d.baselineHouseholds ||
        existing.baselineDate?.getTime() !== d.baselineDate?.getTime());
    await audit({
      actor,
      action: existing ? "DUSUN_UPDATE" : "DUSUN_CREATE",
      entityType: "dusun",
      entityId: saved.id,
      summary: `${existing ? "Mengubah" : "Menambah"} dusun ${d.name}${baselineChanged ? " (data awal penduduk diubah)" : ""}${!isActive ? " (nonaktif)" : ""}`,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: `Slug "${slug}" sudah dipakai dusun lain.` };
    }
    console.error("[master] gagal menyimpan dusun:", error);
    return { error: "Gagal menyimpan. Coba lagi." };
  }
  refreshStats();
  revalidatePath("/admin/dusun");
  go("/admin/dusun", existing ? "Dusun diperbarui." : "Dusun ditambahkan.");
}

/* ───────────── Indikator ───────────── */

const KEY = /^[a-z][a-z0-9_]{1,59}$/;

const indicatorSchema = z.object({
  key: z.string().trim().toLowerCase().regex(KEY, "Kunci hanya huruf kecil, angka, dan garis bawah (2–60 karakter)."),
  label: z.string().trim().min(2, "Label wajib diisi.").max(120),
  description: z.string().trim().max(300).transform((v) => v || null),
  group: z.enum(GROUP_ORDER as [IndicatorGroup, ...IndicatorGroup[]]),
  kind: z.enum(["FLOW", "STOCK"]),
  unit: z.string().trim().min(1, "Satuan wajib diisi.").max(20),
  minValue: intField("Nilai minimum", 0, 1000000),
  maxValue: intField("Nilai maksimum", 1, 1000000),
  sortOrder: intField("Urutan", 0, 9999),
});

export async function saveIndicator(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireUser("master.manage");
  const id = str(fd, "id") || null;
  const existing = id ? await prisma.indicator.findUnique({ where: { id } }) : null;
  if (id && !existing) return { error: "Indikator tidak ditemukan." };
  const parsed = indicatorSchema.safeParse({
    // Kunci dan jenis indikator bawaan dipakai rumus statistik: tidak boleh diubah.
    key: existing?.isSystem ? existing.key : str(fd, "key"),
    label: str(fd, "label"),
    description: str(fd, "description"),
    group: existing?.isSystem ? existing.group : str(fd, "group"),
    kind: existing?.isSystem ? existing.kind : str(fd, "kind"),
    unit: str(fd, "unit"),
    minValue: str(fd, "minValue"),
    maxValue: str(fd, "maxValue"),
    sortOrder: str(fd, "sortOrder"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const d = parsed.data;
  if (d.minValue >= d.maxValue) return { error: "Nilai maksimum harus lebih besar dari nilai minimum." };
  if (existing && !existing.isSystem && existing.key !== d.key) {
    const used = await prisma.weeklyReportValue.count({ where: { indicatorId: existing.id } });
    if (used > 0) return { error: "Kunci indikator yang sudah dipakai laporan tidak dapat diubah." };
  }
  const data = {
    key: d.key,
    label: d.label,
    description: d.description,
    group: d.group as IndicatorGroup,
    kind: d.kind as IndicatorKind,
    unit: d.unit,
    minValue: d.minValue,
    maxValue: d.maxValue,
    sortOrder: d.sortOrder,
    publicVisible: fd.get("publicVisible") === "on",
    sensitive: fd.get("sensitive") === "on",
    required: fd.get("required") === "on",
    isActive: fd.get("isActive") === "on",
  };
  try {
    const saved = existing
      ? await prisma.indicator.update({ where: { id: existing.id }, data })
      : await prisma.indicator.create({ data: { ...data, isSystem: false } });
    await audit({
      actor,
      action: existing ? "INDICATOR_UPDATE" : "INDICATOR_CREATE",
      entityType: "indikator",
      entityId: saved.id,
      summary: `${existing ? "Mengubah" : "Menambah"} indikator ${d.key} (${d.label})`,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: `Kunci "${d.key}" sudah dipakai indikator lain.` };
    }
    console.error("[master] gagal menyimpan indikator:", error);
    return { error: "Gagal menyimpan. Coba lagi." };
  }
  refreshStats();
  revalidatePath("/admin/indikator");
  go("/admin/indikator", existing ? "Indikator diperbarui." : "Indikator ditambahkan.");
}

/** Hapus hanya indikator tambahan yang belum pernah dipakai laporan; selain itu nonaktifkan saja. */
export async function deleteIndicator(fd: FormData): Promise<void> {
  const actor = await requireUser("master.manage");
  const id = str(fd, "id");
  const row = await prisma.indicator.findUnique({ where: { id }, include: { _count: { select: { values: true } } } });
  if (!row) go("/admin/indikator", "Indikator tidak ditemukan.", true);
  if (row!.isSystem) go("/admin/indikator", "Indikator bawaan tidak dapat dihapus. Nonaktifkan bila tidak dipakai.", true);
  if (row!._count.values > 0) go("/admin/indikator", "Indikator sudah dipakai laporan. Nonaktifkan saja agar riwayat tetap utuh.", true);
  await prisma.indicator.delete({ where: { id } });
  await audit({ actor, action: "INDICATOR_DELETE", entityType: "indikator", entityId: id, summary: `Menghapus indikator ${row!.key}` });
  refreshStats();
  go("/admin/indikator", "Indikator dihapus.");
}
