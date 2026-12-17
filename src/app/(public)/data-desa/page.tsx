import type { Metadata } from "next";
import { PageHero } from "@/components/public/ui";
import LiveDashboard from "@/components/public/LiveDashboard";
import { pageInfo } from "@/lib/site";
import { pageText } from "@/lib/site-settings";
import { getSiteSettings } from "@/lib/site-settings-server";
import { getVillageStatsSafe } from "@/lib/village-stats";

// Diperbarui otomatis saat laporan disetujui (revalidateTag/revalidatePath); 60 detik sebagai jaring pengaman.
export const revalidate = 60;
export const metadata: Metadata = {
  title: "Data Desa",
  description: "Dashboard data agregat Desa Setiawaras: penduduk, stunting, kesehatan, bantuan sosial, dan kebencanaan.",
};

export default async function DataDesaPage() {
  const stats = await getVillageStatsSafe();
  const info = pageText(await getSiteSettings(), "data-desa");
  return (
    <>
      <PageHero eyebrow={info.eyebrow} title={info.title} desc={info.desc} icon="chart" crumbs={[{ label: "Profil Desa", href: "/profil" }, { label: "Data Desa" }]} />
      <section className="container section data-section">
        <LiveDashboard initial={stats} />
      </section>
    </>
  );
}
