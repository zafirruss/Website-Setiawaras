// Skrip BACA SAJA: menampilkan ringkasan akun admin sebelum migrasi peran.
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const users = await prisma.adminUser.findMany({
    select: { email: true, role: true, isActive: true, lastLoginAt: true },
    orderBy: { createdAt: "asc" },
  });
  console.log(`Total akun: ${users.length}`);
  for (const u of users) {
    const masked = u.email.replace(/^(.{2}).*(@.*)$/, "$1***$2");
    console.log(`- ${masked} · ${u.role} · ${u.isActive ? "aktif" : "nonaktif"} · login terakhir: ${u.lastLoginAt?.toISOString() ?? "belum"}`);
  }
}
main().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => prisma.$disconnect());
