"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/lib/types";

const delta = (label: string) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? 0 : Number(v)))
    .refine((v) => Number.isInteger(v) && Math.abs(v) <= 10000, `${label} harus bilangan bulat antara -10.000 dan 10.000.`);

const schema = z.object({
  dusunId: z.string().trim().min(1, "Pilih dusun."),
  effectiveDate: z
    .string()
    .trim()
    .refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)), "Tanggal berlaku tidak valid.")
    .transform((v) => new Date(`${v}T00:00:00+07:00`)),
  maleDelta: delta("Koreksi laki-laki"),
  femaleDelta: delta("Koreksi perempuan"),
  householdDelta: delta("Koreksi KK"),
  reason: z.string().trim().min(10, "Alasan koreksi wajib diisi (minimal 10 karakter), mis. hasil pemutakhiran data kependudukan.").max(500),
});

/** Koreksi resmi jumlah penduduk oleh Kepala Desa. Tercatat di riwayat dan langsung memperbarui dashboard. */
export async function addAdjustment(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireUser("population.adjust");
  const parsed = schema.safeParse(Object.fromEntries(["dusunId", "effectiveDate", "maleDelta", "femaleDelta", "householdDelta", "reason"].map((k) => [k, String(fd.get(k) ?? "")])));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const d = parsed.data;
  if (d.maleDelta === 0 && d.femaleDelta === 0 && d.householdDelta === 0) return { error: "Isi minimal satu angka koreksi (boleh negatif)." };
  if (d.effectiveDate.getTime() > Date.now() + 86_400_000) return { error: "Tanggal berlaku tidak boleh di masa depan." };
  const dusun = await prisma.dusun.findUnique({ where: { id: d.dusunId }, select: { id: true, name: true, baselineDate: true } });
  if (!dusun) return { error: "Dusun tidak ditemukan." };
  if (!dusun.baselineDate) return { error: "Isi data awal penduduk dusun ini terlebih dahulu (menu Dusun)." };
  if (d.effectiveDate < dusun.baselineDate) return { error: "Tanggal berlaku tidak boleh sebelum tanggal data awal dusun." };
  const row = await prisma.populationAdjustment.create({ data: { ...d, createdById: actor.id } });
  const sign = (n: number) => (n > 0 ? `+${n}` : String(n));
  await audit({
    actor,
    action: "POPULATION_ADJUST",
    entityType: "penduduk",
    entityId: row.id,
    summary: `Koreksi penduduk ${dusun.name}: L ${sign(d.maleDelta)}, P ${sign(d.femaleDelta)}, KK ${sign(d.householdDelta)}`,
  });
  revalidateTag("village-stats");
  revalidatePath("/data-desa");
  revalidatePath("/");
  redirect("/admin/penduduk?msg=" + encodeURIComponent("Koreksi disimpan dan dashboard diperbarui."));
}
