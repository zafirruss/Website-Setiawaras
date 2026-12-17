import Footer from "@/components/public/Footer";
import SiteHeader from "@/components/public/SiteHeader";
import { getProfile } from "@/lib/queries";
import { getSiteSettings } from "@/lib/site-settings-server";

// Halaman publik di-cache dan diperbarui otomatis; perubahan dari admin juga memicu revalidatePath.
export const revalidate = 300;

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [profile, s] = await Promise.all([getProfile(), getSiteSettings()]);
  const location = [profile?.regency, profile?.province].filter(Boolean).join(", ") || "Indonesia";
  const brand = { name: s.brandName, tagline: s.brandTagline, logo: s.logoImage || undefined };
  return (
    <>
      <SiteHeader
        location={location}
        brand={brand}
        topbarText={s.topbarText}
        button={{ text: s.headerButtonText, href: s.headerButtonLink }}
      />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <Footer profile={profile} settings={s} brand={brand} />
    </>
  );
}
