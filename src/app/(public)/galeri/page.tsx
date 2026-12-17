import type { Metadata } from "next";
import { GalleryGrid } from "@/components/public/Lightbox";
import { EmptyState, PageHero } from "@/components/public/ui";
import { getGallery } from "@/lib/queries";
import { pageInfo } from "@/lib/site";
import { pageText } from "@/lib/site-settings";
import { getSiteSettings } from "@/lib/site-settings-server";

export const revalidate = 300;
export const metadata: Metadata = { title: "Galeri Desa", description: pageInfo.galeri.desc };

export default async function GalleryPage() {
  const photos = await getGallery();
  const info = pageText(await getSiteSettings(), "galeri");
  return (
    <>
      <PageHero eyebrow={info.eyebrow} title={info.title} desc={info.desc} icon="image" crumbs={[{ label: info.eyebrow }]} />
      <section className="container section">
        {photos.length ? (
          <>
            <GalleryGrid photos={photos} />
            <p className="section-footnote">Klik foto untuk memperbesar. Seluruh foto diterbitkan dengan izin publikasi.</p>
          </>
        ) : (
          <EmptyState title="Galeri sedang disiapkan" text="Foto akan ditampilkan setelah izin publikasinya dikonfirmasi." />
        )}
      </section>
    </>
  );
}
