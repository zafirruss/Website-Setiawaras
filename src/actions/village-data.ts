"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { IndicatorGroup } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { BUILT_IN_SECTIONS, RESERVED_SECTION_SLUGS } from "@/lib/data-sections";
import { POPULATION_KEYS } from "@/lib/indicators";
import { slugify } from "@/lib/utils";
import { crossValidate } from "@/lib/report-validation";
import { getInternalStats } from "@/lib/village-stats";
import type { ActionState } from "@/lib/types";

/** Batas atas wajar angka tingkat desa (bukan per dusun). */
const MAX_VALUE = 9_999_999;
const MAX_POPULATION = 100_000;
const POPULATION_KEY_SET = new Set<string>(Object.values(POPULATION_KEYS));

/**
 * Membaca angka dari isian. Kosong = null. Titik/spasi pemisah ribuan diabaikan ("1.250" → 1250).
 * Mengembalikan string galat bila bukan bilangan bulat dalam rentang.
 */
function readNumber(raw: FormDataEntryValue | null, label: string, max: number): number | null | string {
  const text = (typeof raw === "string" ? raw : "").replace(/[.\s]/g, "").trim();
  if (text === "") return null;
  if (!/^\d{1,8}$/.test(text)) return `${label}: isi dengan angka bulat 0 atau lebih (tanpa koma).`;
  const n = Number(text);
  if (n > max) return `${label}: angka terlalu besar (maks. ${max.toLocaleString("id-ID")}).`;
  return n;
}

/** Awal hari ini (00.00 WIB) sebagai tanggal data penduduk yang diisi langsung. */
function todayWib(): Date {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  return new Date(`${ymd}T00:00:00+07:00`);
}

/**
 * Simpan isian langsung angka tingkat desa (mis. KK penerima PKH) dan jumlah penduduk per dusun.
 * - Kolom angka dikosongkan = angka isian langsung dihapus, dashboard kembali memakai laporan dusun.
 * - Penduduk dusun hanya diperbarui bila angkanya berubah dari yang tampil sekarang;
 *   angka baru menjadi "data awal" per hari ini (laporan mutasi berikutnya tetap menambah/mengurangi).
 */
export async function saveVillageData(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser("data.input");

  const indicators = await prisma.indicator.findMany({
    where: { isActive: true },
    select: { id: true, key: true, label: true, directValue: { select: { value: true } } },
  });
  // Formulir per bagian: hanya kolom yang ada di formulir yang diproses, bagian lain tidak tersentuh.
  const editable = indicators.filter((i) => !POPULATION_KEY_SET.has(i.key) && fd.has(`v_${i.key}`));

  const values: Record<string, number | null> = {};
  for (const ind of editable) {
    const v = readNumber(fd.get(`v_${ind.key}`), ind.label, MAX_VALUE);
    if (typeof v === "string") return { error: v };
    values[ind.key] = v;
  }
  // Aturan silang (mis. stunting ≤ balita terdata) memakai angka tersimpan untuk kolom di luar formulir ini.
  const labels = Object.fromEntries(indicators.map((i) => [i.key, i.label]));
  const merged: Record<string, number | null> = Object.fromEntries(indicators.map((i) => [i.key, i.directValue?.value ?? null]));
  const cross = Object.values(crossValidate({ ...merged, ...values }, labels));
  if (cross.length) return { error: cross[0] };

  // Penduduk per dusun.
  const [dusuns, stats] = await Promise.all([
    prisma.dusun.findMany({ where: { isActive: true }, select: { id: true, name: true } }),
    getInternalStats(),
  ]);
  const currentPop = new Map(stats.perDusun.map((d) => [d.id, d.population]));
  const popUpdates: { id: string; name: string; male: number; female: number; households: number }[] = [];
  for (const d of dusuns) {
    if (!fd.has(`p_${d.id}_m`)) continue;
    const male = readNumber(fd.get(`p_${d.id}_m`), `${d.name} – laki-laki`, MAX_POPULATION);
    const female = readNumber(fd.get(`p_${d.id}_f`), `${d.name} – perempuan`, MAX_POPULATION);
    const kk = readNumber(fd.get(`p_${d.id}_kk`), `${d.name} – jumlah KK`, MAX_POPULATION);
    for (const v of [male, female, kk]) if (typeof v === "string") return { error: v };
    if (male === null && female === null && kk === null) continue;
    if (male === null || female === null || kk === null) {
      return { error: `${d.name}: isi ketiga kolom penduduk (laki-laki, perempuan, KK), atau kosongkan semuanya.` };
    }
    const cur = currentPop.get(d.id);
    if (cur && cur.male === male && cur.female === female && cur.households === kk) continue;
    popUpdates.push({ id: d.id, name: d.name, male: male as number, female: female as number, households: kk as number });
  }

  // Hanya simpan yang berubah, agar "terakhir diubah" tetap jujur.
  const changed = editable.filter((i) => (i.directValue?.value ?? null) !== values[i.key]);
  if (changed.length === 0 && popUpdates.length === 0) {
    return { ok: true, message: "Tidak ada angka yang berubah." };
  }

  try {
    const baselineDate = todayWib();
    await prisma.$transaction([
      ...changed.map((i) =>
        values[i.key] === null
          ? prisma.villageDataValue.deleteMany({ where: { indicatorId: i.id } })
          : prisma.villageDataValue.upsert({
              where: { indicatorId: i.id },
              update: { value: values[i.key] as number, updatedByName: user.name },
              create: { indicatorId: i.id, value: values[i.key] as number, updatedByName: user.name },
            }),
      ),
      ...popUpdates.map((p) =>
        prisma.dusun.update({
          where: { id: p.id },
          data: { baselineMale: p.male, baselineFemale: p.female, baselineHouseholds: p.households, baselineDate },
        }),
      ),
    ]);
  } catch (error) {
    console.error("[isi-data] gagal menyimpan:", error);
    return { error: "Gagal menyimpan. Periksa koneksi lalu coba lagi." };
  }

  const parts = [
    ...changed.map((i) => `${i.label}: ${values[i.key] === null ? "dikosongkan" : values[i.key]}`),
    ...popUpdates.map((p) => `Penduduk ${p.name}: L ${p.male}, P ${p.female}, KK ${p.households}`),
  ];
  await audit({
    actor: user,
    action: "DATA_INPUT",
    entityType: "data-desa",
    summary: `Mengisi data desa — ${parts.join("; ")}`,
  });

  revalidateTag("village-stats");
  revalidatePath("/data-desa");
  revalidatePath("/");
  revalidatePath("/admin/isi-data");
  const section = String(fd.get("_bagian") ?? "").slice(0, 60);
  const qs = new URLSearchParams({
    msg: `${section ? `Data ${section} tersimpan` : "Data tersimpan"} (${parts.length} angka diperbarui). Website langsung ikut berubah.`,
  });
  redirect(`/admin/isi-data?${qs.toString()}`);
}

/* ───────────── Tambah / hapus data & bagian (menu Isi Data Desa) ───────────── */

function back(slug: string | null, msg: string, isError = false): never {
  const qs = new URLSearchParams();
  if (slug) qs.set("bagian", slug);
  qs.set("msg", msg);
  if (isError) qs.set("err", "1");
  redirect(`/admin/isi-data?${qs.toString()}`);
}

function refreshAll() {
  revalidateTag("village-stats");
  revalidatePath("/data-desa");
  revalidatePath("/");
  revalidatePath("/admin/isi-data");
}

const text = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? String(fd.get(k)).trim().replace(/\s+/g, " ") : "");

/** Kunci teknis indikator dari nama data, mis. "Petani Aktif" → "d_petani_aktif" (unik). */
async function uniqueKey(label: string): Promise<string> {
  const base = ("d_" + slugify(label).replace(/-/g, "_")).slice(0, 50).replace(/_+$/, "") || "d_data";
  for (let i = 1; i < 100; i++) {
    const key = i === 1 ? base : `${base}_${i}`;
    if (!(await prisma.indicator.findUnique({ where: { key }, select: { id: true } }))) return key;
  }
  return `${base}_${Date.now().toString(36)}`;
}

/** Menambah satu jenis data baru ke sebuah bagian (bawaan atau buatan desa). */
export async function addDataItem(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser("data.input");
  const slug = text(fd, "bagian");
  const label = text(fd, "label");
  const unit = text(fd, "unit") || "orang";
  if (label.length < 2 || label.length > 80) return { error: "Nama data wajib diisi (2–80 karakter)." };
  if (unit.length > 20) return { error: "Satuan maksimal 20 karakter." };

  const builtIn = BUILT_IN_SECTIONS.find((s) => s.slug === slug && s.group);
  const custom = builtIn ? null : await prisma.dataSection.findUnique({ where: { slug } });
  if (!builtIn && !custom) return { error: "Bagian tidak ditemukan. Muat ulang halaman." };
  const group = (builtIn?.group ?? "LAINNYA") as IndicatorGroup;
  const scope = custom ? { sectionId: custom.id } : { group, sectionId: null };

  const clash = await prisma.indicator.findFirst({
    where: { ...scope, isActive: true, label: { equals: label, mode: "insensitive" } },
    select: { id: true },
  });
  if (clash) return { error: `Data "${label}" sudah ada di bagian ini.` };

  const last = await prisma.indicator.findFirst({ where: scope, orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
  try {
    const created = await prisma.indicator.create({
      data: {
        key: await uniqueKey(label),
        label,
        unit,
        group,
        sectionId: custom?.id ?? null,
        kind: "STOCK",
        // Tidak wajib: laporan mingguan kepala dusun tidak tertahan oleh data baru ini.
        required: false,
        minValue: 0,
        maxValue: 1_000_000,
        publicVisible: fd.get("publicVisible") === "on",
        sensitive: false,
        isActive: true,
        isSystem: false,
        sortOrder: Math.min((last?.sortOrder ?? 100) + 10, 9999),
      },
    });
    await audit({
      actor: user,
      action: "INDICATOR_CREATE",
      entityType: "indikator",
      entityId: created.id,
      summary: `Menambah data "${label}" (${unit}) di bagian ${builtIn?.title ?? custom!.name}`,
    });
  } catch (error) {
    console.error("[isi-data] gagal menambah data:", error);
    return { error: "Gagal menambah data. Coba lagi." };
  }
  refreshAll();
  back(slug, `Data "${label}" ditambahkan. Silakan isi angkanya.`);
}

/** Menghapus data tambahan. Bila sudah pernah dipakai laporan dusun, cukup dinonaktifkan agar riwayat utuh. */
export async function deleteDataItem(fd: FormData): Promise<void> {
  const user = await requireUser("data.input");
  const slug = text(fd, "bagian") || null;
  const row = await prisma.indicator.findUnique({ where: { id: text(fd, "id") }, include: { _count: { select: { values: true } } } });
  if (!row) back(slug, "Data tidak ditemukan.", true);
  if (row!.isSystem) back(slug, "Data bawaan tidak dapat dihapus.", true);
  if (row!._count.values > 0) {
    await prisma.$transaction([
      prisma.indicator.update({ where: { id: row!.id }, data: { isActive: false } }),
      prisma.villageDataValue.deleteMany({ where: { indicatorId: row!.id } }),
    ]);
  } else {
    await prisma.indicator.delete({ where: { id: row!.id } });
  }
  await audit({ actor: user, action: "INDICATOR_DELETE", entityType: "indikator", entityId: row!.id, summary: `Menghapus data "${row!.label}"` });
  refreshAll();
  back(slug, `Data "${row!.label}" dihapus.`);
}

/** Membuat bagian data baru, mis. "Pertanian". */
export async function addDataSection(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser("data.input");
  const name = text(fd, "name");
  if (name.length < 2 || name.length > 60) return { error: "Nama bagian wajib diisi (2–60 karakter)." };
  const exists = await prisma.dataSection.findFirst({ where: { name: { equals: name, mode: "insensitive" } }, select: { slug: true } });
  if (exists || BUILT_IN_SECTIONS.some((s) => s.title.toLowerCase() === name.toLowerCase())) {
    return { error: `Bagian "${name}" sudah ada.` };
  }
  const base = slugify(name) || "bagian";
  let slug = base;
  for (let i = 2; RESERVED_SECTION_SLUGS.has(slug) || (await prisma.dataSection.findUnique({ where: { slug }, select: { id: true } })); i++) {
    slug = `${base}-${i}`;
  }
  const last = await prisma.dataSection.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
  try {
    const created = await prisma.dataSection.create({ data: { name, slug, sortOrder: (last?.sortOrder ?? 0) + 10 } });
    await audit({ actor: user, action: "SECTION_CREATE", entityType: "bagian-data", entityId: created.id, summary: `Membuat bagian data "${name}"` });
  } catch (error) {
    console.error("[isi-data] gagal membuat bagian:", error);
    return { error: "Gagal membuat bagian. Coba lagi." };
  }
  refreshAll();
  back(slug, `Bagian "${name}" dibuat. Sekarang tambahkan datanya.`);
}

/** Menghapus bagian buatan desa. Hanya bila sudah tidak berisi data aktif. */
export async function deleteDataSection(fd: FormData): Promise<void> {
  const user = await requireUser("data.input");
  const section = await prisma.dataSection.findUnique({
    where: { id: text(fd, "id") },
    include: { _count: { select: { indicators: { where: { isActive: true } } } } },
  });
  if (!section) back(null, "Bagian tidak ditemukan.", true);
  if (section!._count.indicators > 0) back(section!.slug, "Hapus dulu semua data di bagian ini, baru bagiannya bisa dihapus.", true);
  await prisma.dataSection.delete({ where: { id: section!.id } });
  await audit({ actor: user, action: "SECTION_DELETE", entityType: "bagian-data", entityId: section!.id, summary: `Menghapus bagian data "${section!.name}"` });
  refreshAll();
  back(null, `Bagian "${section!.name}" dihapus.`);
}
