import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Icon from "@/components/Icon";
import { ListingView } from "@/components/public/Interactive";
import ListingSearch from "@/components/public/ListingSearch";
import FeaturedShowcase from "@/components/public/FeaturedShowcase";
import { Card, EmptyState, PageHero, Pagination, SafetyNote } from "@/components/public/ui";
import { featuredRows, listEntries } from "@/lib/queries";
import { ENTRY_TYPES, menuItems, pageInfo, type EntryType } from "@/lib/site";
import { pageText } from "@/lib/site-settings";
import { getSiteSettings } from "@/lib/site-settings-server";
import { FEATURED, featuredSlugs, isFeaturedSection, isHiddenByAdmin, withAdmin } from "@/lib/featured";

export const revalidate = 300;

function asType(section: string): EntryType | null {
  return (ENTRY_TYPES as string[]).includes(section) ? (section as EntryType) : null;
}

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params;
  const type = asType(section);
  if (!type) return {};
  return { title: pageInfo[type].eyebrow, description: pageInfo[type].desc };
}

export default async function ListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ page?: string; kategori?: string; dusun?: string; q?: string }>;
}) {
  const { section } = await params;
  const type = asType(section);
  if (!type) notFound();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  // Berita disaring per dusun (?dusun=), konten lain per kategori (?kategori=).
  const isNews = type === "berita";
  const param = isNews ? "dusun" : "kategori";
  const kategori = ((isNews ? sp.dusun : sp.kategori) ?? "").slice(0, 80);
  const result = await listEntries(type, {
    category: kategori || undefined,
    q: q || undefined,
    page: Number(sp.page) || 1,
  });

  const { page, pages, chips } = result;
  const featured = isFeaturedSection(type) ? type : null;
  const pinned = featured ? featuredSlugs(featured) : [];
  // Konten unggulan sudah tampil di etalase atas; jangan diulang di daftar.
  const items = result.items.filter((e) => !pinned.includes(e.id));
  const total = result.total - (result.items.length - items.length);
  // Konten unggulan + perubahan dari admin; yang diarsipkan/draf di admin disembunyikan.
  const adminRows = featured ? await featuredRows(featured, pinned) : {};
  const showcase = featured
    ? FEATURED[featured].items.filter((t) => !isHiddenByAdmin(adminRows[t.slug])).map((t) => withAdmin(t, adminRows[t.slug]))
    : [];
  // Tanpa etalase unggulan, daftar (atau pesan "sedang disiapkan") selalu tampil.
  const showList = !featured || showcase.length === 0 || items.length > 0 || Boolean(q || kategori);

  const info = pageText(await getSiteSettings(), type);
  const isPlant = type === "tanaman-obat";
  const chipHref = (slug?: string) => {
    const qs = new URLSearchParams();
    if (slug) qs.set(param, slug);
    if (q) qs.set("q", q);
    const s = qs.toString();
    return s ? `/${type}?${s}` : `/${type}`;
  };

  return (
    <>
      <PageHero
        eyebrow={info.eyebrow}
        title={info.title}
        desc={info.desc}
        icon={menuItems.find((i) => i.path === type)?.icon ?? "leaf"}
        crumbs={[{ label: info.eyebrow }]}
      />
      <section className="container section listing-section">
        {featured && showcase.length > 0 && <FeaturedShowcase section={featured} items={showcase} />}
        {featured && showcase.length > 0 && showList && (
          <div className="section-heading ws-more-heading">
            <div>
              <div className="eyebrow">
                <span />
                {FEATURED[featured].moreEyebrow}
              </div>
              <h2>{FEATURED[featured].moreTitle}</h2>
            </div>
          </div>
        )}
        {isPlant && <SafetyNote kind="plant" />}
        {isPlant && (
          <p className="listing-description">
            Jelajahi berdasarkan keluhan umum di desa. Kategori disusun dari hasil survei desa dan tidak dimaksudkan sebagai
            diagnosis atau saran pengobatan.
          </p>
        )}
        {showList && (
        <>
        <div className="filter-bar">
          {chips.length > 0 ? (
            <div className="filter-chips" aria-label={isNews ? "Filter berita per dusun" : "Filter kategori"}>
              <Link href={chipHref()} className={!kategori ? "selected" : ""}>
                {isNews ? "Semua Dusun" : "Semua"}
              </Link>
              {chips.map((c) => (
                <Link key={c.slug} href={chipHref(c.slug)} className={kategori === c.slug ? "selected" : ""}>
                  {c.name}
                </Link>
              ))}
            </div>
          ) : (
            <div />
          )}
          <ListingSearch initial={q} kategori={kategori || undefined} param={param} placeholder={`Cari ${isPlant ? "tanaman" : type}...`} />
        </div>
        {items.length > 0 ? (
          <ListingView
            count={
              <>
                Menampilkan {total} {isPlant ? "tanaman" : isNews ? "berita" : "cerita & potensi"}
                {isNews && kategori ? ` dari ${chips.find((c) => c.slug === kategori)?.name ?? "dusun terpilih"}` : ""}
              </>
            }
          >
            {items.map((e) => (
              <Card key={e.id} entry={e} />
            ))}
          </ListingView>
        ) : q || kategori ? (
          <EmptyState
            title={isNews && kategori && !q ? "Belum ada berita dari dusun ini" : "Belum menemukan yang dicari?"}
            text={isNews ? "Coba kata kunci lain atau tampilkan berita dari semua dusun." : "Coba kata kunci lain atau tampilkan semua kategori."}
          >
            <Link className="button" href={`/${type}`}>
              Tampilkan semua
              <Icon name="arrow" size={17} />
            </Link>
          </EmptyState>
        ) : (
          <EmptyState
            title="Konten sedang disiapkan"
            text={
              isPlant
                ? "Tanaman obat baru ditampilkan setelah informasinya ditinjau tenaga kesehatan atau pihak berwenang."
                : "Konten untuk bagian ini akan segera hadir setelah pendataan bersama warga selesai."
            }
          />
        )}
        <Pagination page={page} pages={pages} basePath={`/${type}`} params={{ [param]: kategori || undefined, q: q || undefined }} />
        </>
        )}
      </section>
    </>
  );
}
