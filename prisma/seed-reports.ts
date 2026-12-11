// Seed untuk fitur laporan dusun, data desa, dan struktur pemerintahan.
import type { PrismaClient } from "@prisma/client";
import { DEFAULT_INDICATORS, GROUP_ORDER } from "../src/lib/indicators";
import { currentWeek, shiftWeek } from "../src/lib/week";

/** Indikator bawaan. Hanya membuat yang belum ada; perubahan admin pada indikator yang sudah ada tidak ditimpa. */
export async function seedIndicators(prisma: PrismaClient) {
  let created = 0;
  for (const [i, ind] of DEFAULT_INDICATORS.entries()) {
    const exists = await prisma.indicator.findUnique({ where: { key: ind.key }, select: { id: true } });
    if (exists) {
      // Pastikan penanda bawaan tetap ada (kunci dipakai rumus statistik).
      await prisma.indicator.update({ where: { id: exists.id }, data: { isSystem: true } });
      continue;
    }
    await prisma.indicator.create({
      data: {
        key: ind.key,
        label: ind.label,
        description: ind.description ?? null,
        group: ind.group,
        kind: ind.kind,
        unit: ind.unit,
        publicVisible: ind.publicVisible,
        sensitive: ind.sensitive,
        required: true,
        minValue: 0,
        maxValue: ind.maxValue,
        sortOrder: GROUP_ORDER.indexOf(ind.group) * 100 + i,
        isActive: true,
        isSystem: true,
      },
    });
    created++;
  }
  console.log(`✓ Indikator laporan bawaan siap (${created} baru, ${DEFAULT_INDICATORS.length - created} sudah ada).`);
}

const PLACEHOLDER = "(belum diisi)";

/**
 * Kerangka jabatan struktur umum pemerintah desa sebagai DRAFT tanpa nama asli.
 * Susunan akhir WAJIB disesuaikan dengan Peraturan Desa/SOTK desa. Tidak mengarang nama orang.
 * Aman dijalankan ulang: kerangka hanya dibuat bila tabel kosong; jabatan Kepala Dusun ditambahkan untuk dusun yang belum punya.
 */
export async function seedOfficials(prisma: PrismaClient) {
  let head = await prisma.villageOfficial.findFirst({ where: { position: "Kepala Desa", parentId: null } });
  if ((await prisma.villageOfficial.count()) === 0) {
    const mk = (position: string, parentId: string | null, displayOrder: number) =>
      prisma.villageOfficial.create({ data: { name: PLACEHOLDER, position, parentId, displayOrder, status: "DRAFT" } });
    head = await mk("Kepala Desa", null, 0);
    const sekdes = await mk("Sekretaris Desa", head.id, 0);
    await mk("Kaur Tata Usaha dan Umum", sekdes.id, 0);
    await mk("Kaur Keuangan", sekdes.id, 1);
    await mk("Kaur Perencanaan", sekdes.id, 2);
    await mk("Kasi Pemerintahan", head.id, 1);
    await mk("Kasi Kesejahteraan", head.id, 2);
    await mk("Kasi Pelayanan", head.id, 3);
    console.log("✓ Kerangka struktur pemerintahan dibuat sebagai DRAFT (isi nama lewat dashboard, sesuaikan dengan SOTK).");
  }
  if (!head) return;
  const dusuns = await prisma.dusun.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }] });
  let added = 0;
  for (const [i, d] of dusuns.entries()) {
    const exists = await prisma.villageOfficial.findFirst({ where: { dusunId: d.id, position: { startsWith: "Kepala Dusun" } } });
    if (exists) continue;
    await prisma.villageOfficial.create({
      data: { name: PLACEHOLDER, position: "Kepala Dusun", dusunId: d.id, parentId: head.id, displayOrder: 10 + i, status: "DRAFT" },
    });
    added++;
  }
  if (added) console.log(`✓ ${added} jabatan Kepala Dusun ditambahkan (DRAFT).`);
}

/* ───────────── DATA CONTOH (SEED_DEMO_REPORTS=true) ─────────────
 * 3 dusun contoh + 8 minggu laporan DISETUJUI agar dashboard tampak hidup saat uji/demo.
 * Semua bertanda "DATA CONTOH" (nama dusun "Dusun Contoh …", slug "contoh-…").
 * Hapus sebelum peluncuran dengan: npx tsx scripts/clear-demo-reports.ts
 */
export async function seedDemoReports(prisma: PrismaClient, approverId: string | null) {
  const indicators = await prisma.indicator.findMany();
  const byKey = new Map(indicators.map((i) => [i.key, i]));
  const weeks = Array.from({ length: 8 }, (_, i) => shiftWeek(currentWeek().year, currentWeek().week, -(8 - i)));
  const baselineDate = weeks[0].weekStart;

  // Pseudo-acak deterministik agar hasil seed sama setiap kali.
  let seed = 42;
  const rnd = (min: number, max: number) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return min + (seed % (max - min + 1));
  };

  const demo = [
    { slug: "contoh-1", name: "Dusun Contoh 1 (DATA CONTOH)", male: 612, female: 598, kk: 402, balita: 96 },
    { slug: "contoh-2", name: "Dusun Contoh 2 (DATA CONTOH)", male: 488, female: 501, kk: 331, balita: 74 },
    { slug: "contoh-3", name: "Dusun Contoh 3 (DATA CONTOH)", male: 377, female: 369, kk: 250, balita: 58 },
  ];
  for (const [order, d] of demo.entries()) {
    const dusun = await prisma.dusun.upsert({
      where: { slug: d.slug },
      update: {},
      create: {
        slug: d.slug,
        name: d.name,
        displayOrder: 900 + order,
        baselineMale: d.male,
        baselineFemale: d.female,
        baselineHouseholds: d.kk,
        baselineDate,
      },
    });
    let stunting = Math.round(d.balita * 0.18);
    for (const w of weeks) {
      const exists = await prisma.weeklyReport.findUnique({ where: { dusunId_year_week: { dusunId: dusun.id, year: w.year, week: w.week } } });
      if (exists) continue;
      stunting = Math.max(0, stunting - rnd(0, 1));
      const values: Record<string, number> = {
        lahir_laki: rnd(0, 2),
        lahir_perempuan: rnd(0, 2),
        meninggal_laki: rnd(0, 1),
        meninggal_perempuan: rnd(0, 1),
        pindah_masuk_laki: rnd(0, 2),
        pindah_masuk_perempuan: rnd(0, 2),
        pindah_keluar_laki: rnd(0, 2),
        pindah_keluar_perempuan: rnd(0, 1),
        kk_bertambah: rnd(0, 1),
        kk_berkurang: rnd(0, 1),
        balita_terdata: d.balita + rnd(-2, 2),
        balita_stunting: stunting,
        balita_gizi_kurang: rnd(2, 6),
        balita_gizi_buruk: rnd(0, 1),
        ibu_hamil: rnd(8, 14),
        ibu_hamil_risiko_tinggi: rnd(1, 3),
        kasus_baru_ispa: rnd(2, 9),
        kasus_baru_diare: rnd(0, 4),
        kasus_baru_dbd: rnd(0, 1),
        kasus_baru_lainnya: rnd(1, 5),
        kegiatan_posyandu: rnd(0, 1),
        kk_penerima_pkh: Math.round(d.kk * 0.12),
        kk_penerima_bpnt: Math.round(d.kk * 0.18),
        kk_penerima_blt: Math.round(d.kk * 0.06),
        umkm_aktif: Math.round(d.kk * 0.09),
        umkm_baru: rnd(0, 1),
        anak_tidak_bersekolah: rnd(0, 3),
        jalan_rusak_titik: rnd(1, 4),
        lampu_jalan_mati: rnd(0, 5),
        air_bersih_bermasalah_titik: rnd(0, 2),
        sampah_liar_titik: rnd(0, 3),
        kegiatan_gotong_royong: rnd(0, 2),
        kejadian_bencana: rnd(0, 6) === 0 ? 1 : 0,
        warga_terdampak_bencana: 0,
        kejadian_keamanan: rnd(0, 5) === 0 ? 1 : 0,
      };
      if (values.kejadian_bencana) values.warga_terdampak_bencana = rnd(3, 20);
      const approvedAt = new Date(w.deadline.getTime() - 6 * 3600_000);
      await prisma.weeklyReport.create({
        data: {
          dusunId: dusun.id,
          year: w.year,
          week: w.week,
          weekStart: w.weekStart,
          weekEnd: w.weekEnd,
          status: "APPROVED",
          notes: "DATA CONTOH: dibuat otomatis oleh seed untuk uji coba.",
          submittedAt: new Date(w.weekEnd.getTime() + 3600_000),
          approvedAt,
          approvedById: approverId,
          createdById: approverId,
          values: {
            create: Object.entries(values)
              .filter(([k]) => byKey.has(k))
              .map(([k, value]) => ({ indicatorId: byKey.get(k)!.id, value })),
          },
        },
      });
    }
  }
  console.log("✓ DATA CONTOH: 3 dusun contoh + 8 minggu laporan DISETUJUI. Hapus sebelum peluncuran (scripts/clear-demo-reports.ts).");
}
