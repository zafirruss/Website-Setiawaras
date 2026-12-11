import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DetailView from "@/components/public/DetailView";
import EvacuationView from "@/components/public/EvacuationView";
import { PageHero } from "@/components/public/ui";
import { requireUser } from "@/lib/auth";
import { getDetailForPreview, getGuideForPreview, relatedEntries, toEntry } from "@/lib/queries";
import { ENTRY_TYPES, pageInfo, type EntryType } from "@/lib/site";

export const metadata: Metadata = { title: "Pratinjau", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Pratinjau konten (termasuk draft) untuk admin sebelum diterbitkan (ADM-11). */
export default async function PreviewPage({ params }: { params: Promise<{ module: string; id: string }> }) {
  await requireUser("content.edit");
  const { module, id } = await params;

  const banner = (
    <div className="container" style={{ paddingBlock: 14 }}>
      <Link className="text-link" href={`/admin/${module}/${id}`}>
        ← Kembali ke editor
      </Link>
    </div>
  );

  if (module === "evakuasi") {
    const guide = await getGuideForPreview(id);
    if (!guide) notFound();
    return (
      <>
        {banner}
        <PageHero variant="evac" eyebrow={pageInfo.evakuasi.eyebrow} title={guide.title} desc={`Pratinjau · status ${guide.status}`} icon="shield" />
        <EvacuationView guides={[guide]} selected={guide} preview />
      </>
    );
  }

  if (!(ENTRY_TYPES as string[]).includes(module)) notFound();
  const type = module as EntryType;
  const data = await getDetailForPreview(type, id);
  if (!data) notFound();
  const entry = toEntry(type, data);
  const related = await relatedEntries(type, data.slug);
  return (
    <>
      {banner}
      <PageHero eyebrow={pageInfo[type].eyebrow} title={entry.title} desc={entry.meta} crumbs={[{ label: "Pratinjau" }]} />
      <DetailView type={type} data={data} entry={entry} related={related} preview />
    </>
  );
}
