// Akses data untuk halaman publik. Hanya konten berstatus PUBLISHED yang pernah dikembalikan.
import { prisma, safe, critical } from "@/lib/db";
import { FALLBACK_IMAGE, dusunLabel, truncate, formatDate } from "@/lib/utils";
import type { EntryType } from "@/lib/site";

export type Entry = {
  id: string; // slug
  type: EntryType;
  title: string;
  category: string;
  image: string;
  description: string;
  meta: string;
  latin?: string;
};

export type Chip = { slug: string; name: string };

export const PAGE_SIZE = 12;

/** Nilai filter untuk berita tingkat desa (tidak terkait dusun tertentu). */
export const NEWS_GENERAL = "umum";

const PUBLISHED = { status: "PUBLISHED" } as const;

/* eslint-disable @typescript-eslint/no-explicit-any */

type Spec = {
  delegate: () => any;
  searchKeys: string[];
  orderBy: any;
  include?: any;
  filter?: (slug: string) => any;
  chips: () => Promise<Chip[]>;
  map: (row: any) => Entry;
};

const img = (row: any) => row.coverImage || FALLBACK_IMAGE;

const SPECS: Record<EntryType, Spec> = {
  wisata: {
    delegate: () => prisma.tourismPlace,
    searchKeys: ["name", "shortDescription"],
    orderBy: { createdAt: "desc" },
    include: { category: true },
    filter: (slug) => ({ category: { slug } }),
    chips: async () =>
      prisma.contentCategory.findMany({
        where: { type: "WISATA", tourismPlaces: { some: PUBLISHED } },
        orderBy: { name: "asc" },
        select: { slug: true, name: true },
      }),
    map: (r) => ({
      id: r.slug,
      type: "wisata",
      title: r.name,
      category: r.category?.name ?? "Wisata Desa",
      image: img(r),
      description: r.shortDescription,
      meta: r.address ? truncate(r.address, 60) : "Desa Setiawaras",
    }),
  },
  umkm: {
    delegate: () => prisma.umkm,
    searchKeys: ["name", "description", "products"],
    orderBy: { createdAt: "desc" },
    include: { category: true },
    filter: (slug) => ({ category: { slug } }),
    chips: async () =>
      prisma.contentCategory.findMany({
        where: { type: "UMKM", umkms: { some: PUBLISHED } },
        orderBy: { name: "asc" },
        select: { slug: true, name: true },
      }),
    map: (r) => ({
      id: r.slug,
      type: "umkm",
      title: r.name,
      category: r.category?.name ?? "UMKM Desa",
      image: img(r),
      description: truncate(r.description, 170),
      meta: r.products ? truncate(r.products, 60) : "Produk lokal warga",
    }),
  },
  budaya: {
    delegate: () => prisma.cultureArticle,
    searchKeys: ["title", "excerpt"],
    orderBy: { createdAt: "desc" },
    include: { category: true },
    filter: (slug) => ({ category: { slug } }),
    chips: async () =>
      prisma.contentCategory.findMany({
        where: { type: "BUDAYA", cultureArticles: { some: PUBLISHED } },
        orderBy: { name: "asc" },
        select: { slug: true, name: true },
      }),
    map: (r) => ({
      id: r.slug,
      type: "budaya",
      title: r.title,
      category: r.category?.name ?? "Budaya",
      image: img(r),
      description: r.excerpt,
      meta: r.eventTime ?? "Warisan & kearifan lokal",
    }),
  },
  "tanaman-obat": {
    delegate: () => prisma.medicinalPlant,
    searchKeys: ["localName", "commonName", "latinName", "shortDescription"],
    orderBy: { localName: "asc" },
    include: { healthIssues: { include: { healthIssue: true } } },
    filter: (slug) => ({ healthIssues: { some: { healthIssue: { slug, status: "PUBLISHED" } } } }),
    chips: async () =>
      prisma.healthIssue.findMany({
        where: { status: "PUBLISHED", plants: { some: { plant: PUBLISHED } } },
        orderBy: { name: "asc" },
        select: { slug: true, name: true },
      }),
    map: (r) => ({
      id: r.slug,
      type: "tanaman-obat",
      title: r.localName,
      category: r.healthIssues?.find((h: any) => h.healthIssue.status === "PUBLISHED")?.healthIssue.name ?? "Tanaman Obat",
      image: img(r),
      description: r.shortDescription,
      meta: r.partsUsed ? `Bagian yang dikenal: ${r.partsUsed}` : "Pengetahuan lokal",
      latin: r.latinName ?? undefined,
    }),
  },
  berita: {
    delegate: () => prisma.newsArticle,
    searchKeys: ["title", "excerpt"],
    orderBy: { publishedAt: "desc" },
    include: { dusun: { select: { name: true, slug: true } } },
    // Filter per dusun: slug dusun, atau "umum" untuk berita tingkat desa (tanpa dusun).
    filter: (slug) => (slug === NEWS_GENERAL ? { dusunId: null } : { dusun: { slug } }),
    chips: async () => {
      const [dusuns, general] = await Promise.all([
        prisma.dusun.findMany({
          where: { news: { some: PUBLISHED } },
          orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
          select: { slug: true, name: true },
        }),
        prisma.newsArticle.count({ where: { ...PUBLISHED, dusunId: null } }),
      ]);
      const chips = dusuns.map((d) => ({ slug: d.slug, name: dusunLabel(d.name) }));
      // Pilihan "Tingkat Desa" hanya berguna bila ada berita dusun juga.
      return chips.length && general ? [{ slug: NEWS_GENERAL, name: "Tingkat Desa" }, ...chips] : chips;
    },
    map: (r) => ({
      id: r.slug,
      type: "berita",
      title: r.title,
      category: r.dusun ? dusunLabel(r.dusun.name) : "Berita Desa",
      image: img(r),
      description: r.excerpt,
      meta: formatDate(r.publishedAt),
    }),
  },
};

function whereFor(type: EntryType, opts: { category?: string; q?: string }) {
  const spec = SPECS[type];
  const where: any = { ...PUBLISHED };
  if (opts.category && spec.filter) Object.assign(where, spec.filter(opts.category));
  if (opts.q) {
    where.OR = spec.searchKeys.map((key) => ({ [key]: { contains: opts.q, mode: "insensitive" } }));
  }
  return where;
}

export async function listEntries(
  type: EntryType,
  opts: { category?: string; q?: string; page?: number } = {},
): Promise<{ items: Entry[]; total: number; page: number; pages: number; chips: Chip[] }> {
  const spec = SPECS[type];
  const page = Math.max(1, opts.page ?? 1);
  const where = whereFor(type, opts);
  return critical(
    async () => {
      const [rows, total, chips] = await Promise.all([
        spec.delegate().findMany({
          where,
          orderBy: spec.orderBy,
          include: spec.include,
          skip: (page - 1) * PAGE_SIZE,
          take: PAGE_SIZE,
        }),
        spec.delegate().count({ where }),
        spec.chips(),
      ]);
      return { items: rows.map(spec.map), total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), chips };
    },
    { items: [], total: 0, page, pages: 1, chips: [] },
  );
}

export async function latestEntries(type: EntryType, take: number): Promise<Entry[]> {
  const spec = SPECS[type];
  return critical(
    async () =>
      (
        await spec.delegate().findMany({ where: PUBLISHED, orderBy: spec.orderBy, include: spec.include, take })
      ).map(spec.map),
    [],
  );
}

/** Konten lain dari jenis yang sama untuk bagian "Lanjutkan Penjelajahan". */
export async function relatedEntries(type: EntryType, slug: string, take = 3): Promise<Entry[]> {
  const spec = SPECS[type];
  return safe(
    async () =>
      (
        await spec.delegate().findMany({
          where: { ...PUBLISHED, NOT: { slug } },
          orderBy: spec.orderBy,
          include: spec.include,
          take,
        })
      ).map(spec.map),
    [],
  );
}

const DETAIL_INCLUDE: Record<EntryType, any> = {
  wisata: { category: true },
  umkm: { category: true },
  budaya: { category: true },
  "tanaman-obat": { healthIssues: { include: { healthIssue: true } } },
  berita: { dusun: { select: { name: true, slug: true } } },
};

export async function getDetail(type: EntryType, slug: string): Promise<any | null> {
  return critical(
    () => SPECS[type].delegate().findFirst({ where: { slug, ...PUBLISHED }, include: DETAIL_INCLUDE[type] }),
    null,
  );
}

/** Dipakai pratinjau admin: tanpa filter status. */
export async function getDetailForPreview(type: EntryType, id: string): Promise<any | null> {
  return SPECS[type].delegate().findUnique({ where: { id }, include: DETAIL_INCLUDE[type] });
}

export function toEntry(type: EntryType, row: any): Entry {
  return SPECS[type].map(row);
}

export type FeaturedRow = {
  slug: string;
  status: string;
  name: string;
  coverImage: string | null;
  address: string | null;
  shortDescription?: string | null;
  operatingHours?: string | null;
  ticketInfo?: string | null;
};

/**
 * Baris admin (semua status) untuk konten unggulan Wisata/UMKM, agar perubahan di admin ikut tampil
 * dan entri yang diarsipkan tersembunyi. Bila database tidak terjangkau, hasilnya kosong (konten bawaan tetap tampil).
 */
export async function featuredRows(type: "wisata" | "umkm", slugs: string[]): Promise<Record<string, FeaturedRow>> {
  const rows = await safe<FeaturedRow[]>(
    () =>
      type === "wisata"
        ? prisma.tourismPlace.findMany({
            where: { slug: { in: slugs } },
            select: { slug: true, status: true, name: true, coverImage: true, address: true, shortDescription: true, operatingHours: true, ticketInfo: true },
          })
        : prisma.umkm.findMany({
            where: { slug: { in: slugs } },
            select: { slug: true, status: true, name: true, coverImage: true, address: true },
          }),
    [],
  );
  return Object.fromEntries(rows.map((r) => [r.slug, r]));
}

/**
 * Profil desa. `strict` untuk halaman yang isinya memang profil (Profil, Sejarah, Kontak, Beranda): galat
 * database diteruskan alih-alih menampilkan "informasi belum tersedia". Header/footer memakai mode biasa.
 */
export async function getProfile(opts: { strict?: boolean } = {}) {
  const run = () => prisma.villageProfile.findFirst({ where: PUBLISHED });
  return opts.strict ? critical(run, null) : safe(run, null);
}

export type GalleryPhoto = { id: string; title: string; category: string; image: string; alt: string; description: string | null };

export async function getGallery(opts: { take?: number; featuredFirst?: boolean } = {}): Promise<GalleryPhoto[]> {
  return critical(async () => {
    const rows = await prisma.galleryItem.findMany({
      where: { ...PUBLISHED, consentConfirmed: true },
      include: { media: true },
      orderBy: opts.featuredFirst
        ? [{ featured: "desc" }, { displayOrder: "asc" }, { createdAt: "desc" }]
        : [{ displayOrder: "asc" }, { createdAt: "desc" }],
      take: opts.take,
    });
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      image: r.media.url,
      alt: r.media.altText || r.title,
      description: r.description,
    }));
  }, []);
}

export type EmergencyContact = { name: string; phone: string; note?: string | null };

export async function getGuides() {
  return critical(
    () =>
      prisma.disasterGuide.findMany({
        where: PUBLISHED,
        orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
        include: {
          assemblyPoints: { where: PUBLISHED, orderBy: { displayOrder: "asc" } },
          downloadMedia: true,
        },
      }),
    [],
  );
}

export async function getGuideForPreview(id: string) {
  return prisma.disasterGuide.findUnique({
    where: { id },
    include: { assemblyPoints: { orderBy: { displayOrder: "asc" } }, downloadMedia: true },
  });
}

export async function searchContent(q: string, take = 8): Promise<Entry[]> {
  const term = q.trim();
  const types: EntryType[] = ["wisata", "umkm", "budaya", "tanaman-obat", "berita"];
  const batches = await Promise.all(
    types.map((type) =>
      safe(async () => {
        const spec = SPECS[type];
        const rows = await spec.delegate().findMany({
          where: whereFor(type, { q: term || undefined }),
          orderBy: spec.orderBy,
          include: spec.include,
          take,
        });
        return rows.map(spec.map) as Entry[];
      }, [] as Entry[]),
    ),
  );
  // Selang-seling antar jenis agar hasil beragam.
  const merged: Entry[] = [];
  for (let i = 0; merged.length < take && i < take; i++) {
    for (const batch of batches) if (batch[i] && merged.length < take) merged.push(batch[i]);
  }
  return merged;
}

export async function allPublishedSlugs() {
  return safe<Record<string, { slug: string; updatedAt: Date }[]>>(async () => {
    const [wisata, umkm, budaya, plants, news, guides] = await Promise.all([
      prisma.tourismPlace.findMany({ where: PUBLISHED, select: { slug: true, updatedAt: true } }),
      prisma.umkm.findMany({ where: PUBLISHED, select: { slug: true, updatedAt: true } }),
      prisma.cultureArticle.findMany({ where: PUBLISHED, select: { slug: true, updatedAt: true } }),
      prisma.medicinalPlant.findMany({ where: PUBLISHED, select: { slug: true, updatedAt: true } }),
      prisma.newsArticle.findMany({ where: PUBLISHED, select: { slug: true, updatedAt: true } }),
      prisma.disasterGuide.findMany({ where: PUBLISHED, select: { slug: true, updatedAt: true } }),
    ]);
    return { wisata, umkm, budaya, "tanaman-obat": plants, berita: news, evakuasi: guides };
  }, { wisata: [], umkm: [], budaya: [], "tanaman-obat": [], berita: [], evakuasi: [] });
}

/** Saran & masukan pengunjung yang tampil di halaman Kontak (terbaru dahulu). */
export async function getPublicFeedback(take = 30): Promise<{ items: import("@/lib/feedback").PublicFeedback[]; total: number }> {
  return safe(
    async () => {
      const where = { status: "PUBLISHED" as const };
      const [rows, total] = await Promise.all([
        prisma.feedback.findMany({
          where,
          orderBy: { createdAt: "desc" },
          take,
          select: { id: true, name: true, topic: true, page: true, message: true, reply: true, repliedAt: true, createdAt: true },
        }),
        prisma.feedback.count({ where }),
      ]);
      return {
        items: rows.map((r) => ({ ...r, repliedAt: r.repliedAt?.toISOString() ?? null, createdAt: r.createdAt.toISOString() })),
        total,
      };
    },
    { items: [], total: 0 },
  );
}
