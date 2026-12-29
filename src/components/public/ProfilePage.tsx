import { PageHero } from "@/components/public/ui";
import ProfileTabs, { type ProfileView } from "@/components/public/ProfileTabs";
import { getProfile } from "@/lib/queries";
import { formatDate, paragraphs, tiktokAccount } from "@/lib/utils";
import { pageText } from "@/lib/site-settings";
import { getSiteSettings } from "@/lib/site-settings-server";

export default async function ProfilePage({ initialTab }: { initialTab: "Tentang Desa" | "Sejarah" }) {
  const [p, settings] = await Promise.all([getProfile({ strict: true }), getSiteSettings()]);
  const region = [p?.subdistrict && `Kec. ${p.subdistrict}`, p?.regency, p?.province, p?.postalCode].filter(Boolean).join(", ") || null;
  const contacts = [p?.officialContact, p?.officialEmail].filter(Boolean).join(" · ") || null;
  const view: ProfileView = {
    name: p?.villageName ?? "Setiawaras",
    image: settings.profileImage,
    region,
    address: p?.address ?? null,
    contact: contacts,
    tiktok: tiktokAccount(p?.tiktokAccount),
    tagline: p?.tagline ?? null,
    about: paragraphs(p?.fullDescription ?? p?.shortDescription),
    history: paragraphs(p?.history),
    historySource: p?.historySource ?? null,
    historyVerified: p?.historyVerifiedBy
      ? `Diverifikasi oleh ${p.historyVerifiedBy}${p.historyVerifiedAt ? `, ${formatDate(p.historyVerifiedAt)}` : ""}`
      : null,
    vision: p?.vision ?? null,
    mission: (p?.mission ?? "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
  };
  const info = pageText(settings, initialTab === "Sejarah" ? "sejarah" : "profil");
  return (
    <>
      <PageHero eyebrow={info.eyebrow} title={info.title} desc={info.desc} icon="home" crumbs={[{ label: info.eyebrow }]} />
      <section className="container section">
        <ProfileTabs view={view} initialTab={initialTab} />
      </section>
    </>
  );
}
