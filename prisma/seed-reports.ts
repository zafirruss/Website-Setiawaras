// Seed untuk fitur laporan dusun, data desa, dan struktur pemerintahan.
import type { PrismaClient } from "@prisma/client";
import { DEFAULT_INDICATORS, GROUP_ORDER } from "../src/lib/indicators";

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
