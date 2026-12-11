/**
 * Migrasi peran satu kali (idempotent). Jalankan SETELAH `prisma db push` Tahap A dan SEBELUM Tahap B.
 *   npx tsx scripts/migrate-roles.ts
 * - ADMIN  → OPERATOR_DESA
 * - EDITOR → PERANGKAT_DESA
 * - SUPERADMIN tetap
 * - Akun lama (yang sudah ada sebelum fitur ini) diberi mustChangePassword=false, sekali saja
 *   (ditandai dengan entri riwayat ROLE_MIGRATION agar akun baru setelahnya tidak ikut terubah).
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Memakai SQL mentah karena setelah Tahap B nilai ADMIN/EDITOR tidak ada lagi di Prisma Client.
  const admin = await prisma.$executeRawUnsafe(`UPDATE "AdminUser" SET "role" = 'OPERATOR_DESA' WHERE "role"::text = 'ADMIN'`);
  const editor = await prisma.$executeRawUnsafe(`UPDATE "AdminUser" SET "role" = 'PERANGKAT_DESA' WHERE "role"::text = 'EDITOR'`);
  console.log(`✓ Peran dipetakan: ${admin} ADMIN → OPERATOR_DESA, ${editor} EDITOR → PERANGKAT_DESA.`);

  const done = await prisma.auditLog.findFirst({ where: { action: "ROLE_MIGRATION" } });
  if (done) {
    console.log("• mustChangePassword akun lama sudah diatur sebelumnya, dilewati.");
  } else {
    const res = await prisma.adminUser.updateMany({ where: { createdAt: { lt: new Date() } }, data: { mustChangePassword: false } });
    await prisma.auditLog.create({
      data: { action: "ROLE_MIGRATION", entityType: "users", summary: `Migrasi peran: ${admin} ADMIN, ${editor} EDITOR; ${res.count} akun lama tidak wajib ganti password` },
    });
    console.log(`✓ ${res.count} akun lama: mustChangePassword=false.`);
  }

  const left = await prisma.$queryRawUnsafe<{ n: bigint }[]>(`SELECT COUNT(*) AS n FROM "AdminUser" WHERE "role"::text IN ('ADMIN','EDITOR')`);
  console.log(Number(left[0]?.n ?? 0) === 0 ? "✓ Tidak ada lagi peran lama. Aman lanjut ke Tahap B." : "⚠ Masih ada peran lama!");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
