// Menghapus DATA CONTOH dari seed SEED_DEMO_REPORTS=true: dusun ber-slug "contoh-…" beserta laporan dan jabatannya.
//   npx tsx scripts/clear-demo-reports.ts
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const dusuns = await prisma.dusun.findMany({ where: { slug: { startsWith: "contoh-" } }, select: { id: true, name: true } });
  if (dusuns.length === 0) return console.log("Tidak ada DATA CONTOH.");
  const ids = dusuns.map((d) => d.id);
  const users = await prisma.adminUser.count({ where: { dusunId: { in: ids } } });
  if (users > 0) {
    console.error(`Batal: ${users} akun masih terhubung ke dusun contoh. Ubah dusun akun tersebut terlebih dahulu.`);
    process.exit(1);
  }
  await prisma.$transaction([
    prisma.weeklyReport.deleteMany({ where: { dusunId: { in: ids } } }),
    prisma.villageOfficial.deleteMany({ where: { dusunId: { in: ids }, name: "(belum diisi)" } }),
    prisma.dusun.deleteMany({ where: { id: { in: ids } } }),
  ]);
  console.log(`✓ DATA CONTOH dihapus: ${dusuns.map((d) => d.name).join(", ")}.`);
}
main().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => prisma.$disconnect());
