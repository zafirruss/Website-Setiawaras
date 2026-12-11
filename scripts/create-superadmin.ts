/**
 * Membuat akun Super Admin dari baris perintah (password TIDAK disimpan di berkas mana pun).
 *   NEW_ADMIN_EMAIL=... NEW_ADMIN_PASSWORD=... NEW_ADMIN_NAME="..." npx tsx scripts/create-superadmin.ts
 * Memakai SQL langsung agar berfungsi sebelum maupun sesudah `prisma db push` fitur laporan dusun.
 */
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.NEW_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.NEW_ADMIN_PASSWORD ?? "";
  const name = process.env.NEW_ADMIN_NAME?.trim() || "Super Admin";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("NEW_ADMIN_EMAIL tidak valid.");
  if (password.length < 10 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error("Password minimal 10 karakter dan mengandung huruf serta angka.");
  }
  const exists = await prisma.$queryRaw<{ id: string }[]>`SELECT "id" FROM "AdminUser" WHERE "email" = ${email}`;
  if (exists.length) throw new Error(`Akun ${email} sudah ada. Tidak ada yang diubah.`);

  const id = "c" + randomBytes(12).toString("hex");
  const hash = await bcrypt.hash(password, 12);
  await prisma.$executeRaw`
    INSERT INTO "AdminUser" ("id", "name", "email", "passwordHash", "role", "isActive", "failedAttempts", "createdAt", "updatedAt")
    VALUES (${id}, ${name}, ${email}, ${hash}, 'SUPERADMIN', true, 0, NOW(), NOW())`;
  // Bila kolom fitur baru sudah ada: password dipilih sendiri oleh pemilik, jadi tidak wajib diganti.
  const col = await prisma.$queryRaw<{ n: bigint }[]>`
    SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_name = 'AdminUser' AND column_name = 'mustChangePassword'`;
  if (Number(col[0]?.n ?? 0) > 0) await prisma.$executeRaw`UPDATE "AdminUser" SET "mustChangePassword" = false WHERE "id" = ${id}`;
  await prisma.$executeRaw`
    INSERT INTO "AuditLog" ("id", "action", "entityType", "entityId", "summary", "createdAt")
    VALUES (${"c" + randomBytes(12).toString("hex")}, 'USER_CREATE', 'users', ${id}, ${`Membuat akun SUPERADMIN untuk ${email} (skrip)`}, NOW())`;
  console.log(`✓ Akun Super Admin dibuat: ${email}`);
}

main()
  .catch((e) => {
    console.error("✗", e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
