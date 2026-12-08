import type { Metadata } from "next";
import Icon from "@/components/Icon";
import { Card, EmptyState, PageHero } from "@/components/public/ui";
import { searchContent } from "@/lib/queries";

export const metadata: Metadata = { title: "Pencarian", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const results = q ? await searchContent(q, 24) : [];
  return (
    <>
      <PageHero eyebrow="Pencarian" title={q ? `Hasil untuk “${q}”` : "Cari Informasi Desa"} desc="Telusuri wisata, UMKM, budaya, tanaman obat, dan berita Desa Setiawaras." icon="search" crumbs={[{ label: "Pencarian" }]} />
      <section className="container section">
        <form className="search-field" role="search" action="/cari" method="get">
          <Icon name="search" size={17} />
          <input aria-label="Kata kunci" name="q" defaultValue={q} placeholder="Cari wisata, UMKM, tanaman obat..." />
        </form>
        {q && results.length > 0 && (
          <div className="card-grid" style={{ marginTop: 30 }}>
            {results.map((e) => (
              <Card key={`${e.type}-${e.id}`} entry={e} />
            ))}
          </div>
        )}
        {q && results.length === 0 && <EmptyState title="Belum ada hasil" text="Coba kata kunci lain, misalnya nama wisata, usaha, atau tanaman." />}
      </section>
    </>
  );
}
