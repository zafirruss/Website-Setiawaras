import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DetailView from "@/components/public/DetailView";
import { PageHero } from "@/components/public/ui";
import { getDetail, relatedEntries, toEntry } from "@/lib/queries";
import { ENTRY_TYPES, menuItems, pageInfo, type EntryType } from "@/lib/site";
import { pageText } from "@/lib/site-settings";
import { getSiteSettings } from "@/lib/site-settings-server";
import { optimizeImage } from "@/lib/utils";

export const revalidate = 300;

function asType(section: string): EntryType | null {
  return (ENTRY_TYPES as string[]).includes(section) ? (section as EntryType) : null;
}

type Params = Promise<{ section: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { section, slug } = await params;
  const type = asType(section);
  if (!type) return {};
  const data = await getDetail(type, slug);
  if (!data) return {};
  const entry = toEntry(type, data);
  return {
    title: entry.title,
    description: entry.description,
    openGraph: { title: entry.title, description: entry.description, images: [{ url: optimizeImage(entry.image, 1200) }] },
  };
}

export default async function DetailPage({ params }: { params: Params }) {
  const { section, slug } = await params;
  const type = asType(section);
  if (!type) notFound();
  const data = await getDetail(type, slug);
  if (!data) notFound();
  const entry = toEntry(type, data);
  const related = await relatedEntries(type, slug);
  const info = pageText(await getSiteSettings(), type);
  return (
    <>
      <PageHero
        eyebrow={info.eyebrow}
        title={entry.title}
        desc={entry.meta}
        icon={menuItems.find((i) => i.path === type)?.icon ?? "leaf"}
        crumbs={[{ label: info.eyebrow, href: `/${type}` }, { label: "Detail" }]}
      />
      <DetailView type={type} data={data} entry={entry} related={related} />
    </>
  );
}
