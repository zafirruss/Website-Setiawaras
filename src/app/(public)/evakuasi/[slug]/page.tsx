import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EvacuationView from "@/components/public/EvacuationView";
import { PageHero } from "@/components/public/ui";
import { getGuides } from "@/lib/queries";
import { pageInfo } from "@/lib/site";
import { pageText } from "@/lib/site-settings";
import { getSiteSettings } from "@/lib/site-settings-server";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const guide = (await getGuides()).find((g) => g.slug === slug);
  return guide ? { title: guide.title, description: guide.summary } : {};
}

export default async function EvacuationGuidePage({ params }: { params: Params }) {
  const { slug } = await params;
  const guides = await getGuides();
  const selected = guides.find((g) => g.slug === slug);
  if (!selected) notFound();
  const info = pageText(await getSiteSettings(), "evakuasi");
  return (
    <>
      <PageHero variant="evac" eyebrow={info.eyebrow} title={info.title} desc={info.desc} icon="shield" crumbs={[{ label: info.eyebrow, href: "/evakuasi" }, { label: selected.hazardType }]} />
      <EvacuationView guides={guides} selected={selected} />
    </>
  );
}
