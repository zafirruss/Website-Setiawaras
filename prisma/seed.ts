/**
 * Seed awal database.
 *   npm run db:seed
 * - Selalu: membuat akun Superadmin pertama (dari SEED_ADMIN_*), profil desa minimal, dan kategori dasar.
 * - Bila SEED_DEMO_CONTENT=true: menambahkan contoh konten dari mockup (wisata, UMKM, budaya, berita) sebagai
 *   DITERBITKAN agar tampilan tidak kosong saat uji coba. Ganti/hapus sebelum peluncuran resmi.
 * - Contoh tanaman obat dan panduan evakuasi (hanya bila SEED_DEMO_CONTENT=true) SELALU masuk sebagai DRAFT
 *   karena wajib diverifikasi (nama peninjau + tanggal) sebelum boleh diterbitkan.
 */
import { PrismaClient, type CategoryType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { entries, landscape } from "./demo-data";
import { seedDemoReports, seedIndicators, seedOfficials } from "./seed-reports";

const prisma = new PrismaClient();

function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " dan ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const STEPS: Record<string, { before: string[]; during: string[]; after: string[] }> = {
  "Gempa Bumi": {
    before: [
      "Kenali tempat berlindung yang kokoh dan jauh dari kaca.",
      "Siapkan tas siaga berisi kebutuhan dasar dan dokumen penting.",
      "Pelajari rencana komunikasi keluarga dan panduan resmi BPBD.",
    ],
    during: [
      "Merunduk, berlindung, dan berpegangan pada pelindung yang kokoh.",
      "Jauhi kaca, lemari, atau benda yang berpotensi jatuh.",
      "Jika di luar ruangan, jauhi bangunan, pohon, dan tiang listrik.",
    ],
    after: [
      "Tetap waspada terhadap gempa susulan.",
      "Periksa kondisi diri dan sekitar tanpa memasuki bangunan rusak.",
      "Ikuti arahan petugas dan informasi resmi setempat.",
    ],
  },
  Banjir: {
    before: [
      "Kenali informasi risiko dari pemerintah setempat.",
      "Siapkan tas siaga dan simpan dokumen penting dengan aman.",
      "Pantau informasi cuaca serta arahan resmi.",
    ],
    during: [
      "Jangan menerobos genangan atau arus banjir.",
      "Jauhi instalasi listrik dan laporkan bahaya kepada petugas.",
      "Ikuti instruksi evakuasi resmi ke lokasi yang telah ditentukan.",
    ],
    after: [
      "Kembali hanya setelah dinyatakan aman oleh petugas.",
      "Hindari air yang berpotensi tercemar dan kabel terputus.",
      "Periksa kondisi bangunan dengan bantuan pihak berwenang.",
    ],
  },
  "Tanah Longsor": {
    before: [
      "Kenali informasi kerawanan lereng dari petugas setempat.",
      "Laporkan retakan tanah atau perubahan aliran air yang mencurigakan.",
      "Siapkan komunikasi keluarga dan ikuti sosialisasi kebencanaan.",
    ],
    during: [
      "Jauhi area longsoran dan jangan mendekati tebing.",
      "Ikuti petunjuk petugas untuk meninggalkan area berbahaya.",
      "Bantu kelompok rentan hanya bila kondisi memungkinkan dan aman.",
    ],
    after: [
      "Hindari area longsoran karena potensi pergerakan susulan.",
      "Laporkan kondisi kepada petugas dan ikuti pembatasan akses.",
      "Jangan kembali sebelum ada pernyataan aman dari pihak berwenang.",
    ],
  },
};

async function ensureCategory(type: CategoryType, name: string): Promise<string> {
  const slug = slugify(name);
  const row = await prisma.contentCategory.upsert({
    where: { type_slug: { type, slug } },
    update: {},
    create: { type, slug, name },
  });
  return row.id;
}

async function main() {
  const demo = process.env.SEED_DEMO_CONTENT === "true";

  // ── Superadmin pertama ──
  const email = (process.env.SEED_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "";
  const name = process.env.SEED_ADMIN_NAME?.trim() || "Admin Desa Setiawaras";
  let admin = email ? await prisma.adminUser.findUnique({ where: { email } }) : null;
  if (!email || password.length < 12) {
    console.warn("⚠ SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD (min. 12 karakter) belum diisi: akun admin TIDAK dibuat.");
  } else if (!admin) {
    admin = await prisma.adminUser.create({
      // Password dipilih sendiri oleh pengelola lewat .env, jadi tidak wajib diganti saat login pertama.
      data: { name, email, role: "SUPERADMIN", mustChangePassword: false, passwordHash: await bcrypt.hash(password, 12) },
    });
    console.log(`✓ Superadmin dibuat: ${email}`);
  } else {
    console.log(`• Akun ${email} sudah ada, tidak diubah.`);
  }

  // ── Profil desa minimal (hanya fakta yang sudah pasti) ──
  if (!(await prisma.villageProfile.findFirst())) {
    await prisma.villageProfile.create({
      data: { villageName: "Setiawaras", tagline: "Harmoni Alam, Hangatnya Kebersamaan", status: "PUBLISHED" },
    });
    console.log("✓ Profil desa dasar dibuat (lengkapi lewat dashboard admin).");
  }

  // ── Kategori dasar ──
  const categoryIds: Record<string, string> = {};
  const base: [CategoryType, string][] = [
    ["WISATA", "Wisata Alam"],
    ["WISATA", "Agrowisata"],
    ["UMKM", "Kuliner"],
    ["UMKM", "Kerajinan"],
    ["UMKM", "Hasil Bumi"],
    ["BUDAYA", "Tradisi"],
    ["BUDAYA", "Kesenian"],
  ];
  for (const [type, label] of base) categoryIds[`${type}:${label}`] = await ensureCategory(type, label);
  console.log("✓ Kategori dasar siap.");

  // ── Indikator laporan mingguan bawaan ──
  await seedIndicators(prisma);

  // ── DATA CONTOH laporan dusun (opsional, SEED_DEMO_REPORTS=true) ──
  if (process.env.SEED_DEMO_REPORTS === "true") await seedDemoReports(prisma, admin?.id ?? null);

  // ── Kerangka struktur pemerintahan (DRAFT, tanpa nama asli) ──
  await seedOfficials(prisma);

  // ── Contoh konten (opsional) ──
  if (demo) {
    for (const e of entries) {
      const slug = e.id;
      const img = e.image.startsWith("/") ? e.image : e.image;
      if (e.type === "wisata") {
        const categoryId = categoryIds[`WISATA:${e.category}`] ?? (await ensureCategory("WISATA", e.category));
        await prisma.tourismPlace.upsert({
          where: { slug },
          update: {},
          create: { slug, name: e.title, categoryId, shortDescription: e.description, description: e.description, coverImage: img, coverAlt: e.title, status: "PUBLISHED", publishedAt: new Date() },
        });
      } else if (e.type === "umkm") {
        const categoryId = categoryIds[`UMKM:${e.category}`] ?? (await ensureCategory("UMKM", e.category));
        await prisma.umkm.upsert({
          where: { slug },
          update: {},
          create: { slug, name: e.title, categoryId, description: e.description, products: e.meta, coverImage: img, coverAlt: e.title, status: "PUBLISHED", publishedAt: new Date() },
        });
      } else if (e.type === "budaya") {
        const categoryId = categoryIds[`BUDAYA:${e.category}`] ?? (await ensureCategory("BUDAYA", e.category));
        await prisma.cultureArticle.upsert({
          where: { slug },
          update: {},
          create: {
            slug,
            title: e.title,
            categoryId,
            excerpt: e.description,
            body: `${e.description}\n\n(Contoh konten — ganti dengan narasi resmi hasil wawancara dan verifikasi tokoh masyarakat.)`,
            coverImage: img,
            coverAlt: e.title,
            sourceNote: "Contoh demo — belum ada narasumber",
            verifiedBy: "Contoh demo",
            verifiedAt: new Date(),
            status: "PUBLISHED",
            publishedAt: new Date(),
          },
        });
      } else if (e.type === "berita") {
        await prisma.newsArticle.upsert({
          where: { slug },
          update: {},
          create: {
            slug,
            title: e.title,
            excerpt: e.description,
            body: `${e.description}\n\n(Contoh berita — ganti dengan kabar resmi dari pemerintah desa.)`,
            author: "Pemerintah Desa Setiawaras",
            coverImage: img,
            coverAlt: e.title,
            status: "PUBLISHED",
            publishedAt: new Date(),
          },
        });
      }
    }
    // Foto galeri contoh dari gambar lokal.
    const local = ["/images/setiawaras-landscape.webp", "/images/kebun.webp", "/images/anyaman.webp", "/images/gotong-royong.webp"];
    const labels = ["Alam & Wisata", "Alam & Wisata", "UMKM", "Kegiatan"];
    for (let i = 0; i < local.length; i++) {
      const url = local[i];
      let media = await prisma.media.findFirst({ where: { url } });
      if (!media) {
        media = await prisma.media.create({
          data: { url, fileName: url.split("/").pop() ?? "foto.webp", altText: `Foto contoh ${i + 1}`, mimeType: "image/webp", sizeBytes: 0 },
        });
      }
      if (!(await prisma.galleryItem.findFirst({ where: { mediaId: media.id } }))) {
        await prisma.galleryItem.create({
          data: { title: `Foto contoh ${i + 1}`, category: labels[i], mediaId: media.id, displayOrder: i, featured: true, consentConfirmed: true, status: "PUBLISHED" },
        });
      }
    }
    console.log("✓ Contoh konten (wisata, UMKM, budaya, berita, galeri) dimasukkan sebagai DITERBITKAN.");
  }

  // ── Tanaman obat & evakuasi contoh: SELALU draft (wajib verifikasi) ──
  if (demo) {
    for (const e of entries.filter((x) => x.type === "tanaman-obat")) {
      const issueSlug = slugify(e.category);
      const issue = await prisma.healthIssue.upsert({
        where: { slug: issueSlug },
        update: {},
        create: { name: e.category, slug: issueSlug, description: "Contoh pengelompokan — belum dari hasil survei desa.", status: "DRAFT" },
      });
      const plant = await prisma.medicinalPlant.upsert({
        where: { slug: e.id },
        update: {},
        create: {
          slug: e.id,
          localName: e.title,
          latinName: e.latin ?? null,
          shortDescription: e.description,
          partsUsed: e.meta.replace("Bagian yang dikenal: ", ""),
          coverImage: e.image,
          coverAlt: e.title,
          status: "DRAFT",
          createdById: admin?.id ?? null,
        },
      });
      await prisma.medicinalPlantHealthIssue.upsert({
        where: { plantId_healthIssueId: { plantId: plant.id, healthIssueId: issue.id } },
        update: {},
        create: { plantId: plant.id, healthIssueId: issue.id },
      });
    }
    let order = 0;
    for (const [hazard, steps] of Object.entries(STEPS)) {
      const slug = slugify(hazard);
      await prisma.disasterGuide.upsert({
        where: { slug },
        update: {},
        create: {
          hazardType: hazard,
          title: `Kesiapsiagaan ${hazard}`,
          slug,
          summary: "Pengenalan langkah umum (contoh). Wajib dilengkapi titik kumpul dan kontak resmi serta diverifikasi desa/BPBD sebelum diterbitkan.",
          beforeSteps: steps.before,
          duringSteps: steps.during,
          afterSteps: steps.after,
          displayOrder: order++,
          status: "DRAFT",
          createdById: admin?.id ?? null,
        },
      });
    }
    console.log("✓ Contoh tanaman obat dan panduan evakuasi dimasukkan sebagai DRAFT (belum tampil di website).");
  }
  void landscape;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
