import type { Metadata } from "next";
import EvacuationView from "@/components/public/EvacuationView";
import { PageHero } from "@/components/public/ui";
import { getGuides } from "@/lib/queries";
import { pageInfo } from "@/lib/site";

export const revalidate = 300;
export const metadata: Metadata = { title: "Evakuasi Bencana", description: pageInfo.evakuasi.desc };

export default async function EvacuationPage() {
  const guides = await getGuides();
  const info = pageInfo.evakuasi;
  return (
    <>
      <PageHero variant="evac" eyebrow={info.eyebrow} title={info.title} desc={info.desc} icon="shield" crumbs={[{ label: info.eyebrow }]} />
      <EvacuationView guides={guides} selected={null} />
    </>
  );
}
