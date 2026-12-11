import type { MetadataRoute } from "next";
import { allPublishedSlugs } from "@/lib/queries";
import { siteUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const fixed = ["", "/profil", "/sejarah", "/struktur-pemerintahan", "/data-desa", "/budaya", "/umkm", "/wisata", "/tanaman-obat", "/evakuasi", "/berita", "/galeri", "/kontak"];
  const slugs = await allPublishedSlugs();
  const dynamic = Object.entries(slugs).flatMap(([section, rows]) =>
    rows.map((r) => ({ url: `${base}/${section}/${r.slug}`, lastModified: r.updatedAt })),
  );
  return [...fixed.map((p) => ({ url: `${base}${p}`, lastModified: new Date() })), ...dynamic];
}
