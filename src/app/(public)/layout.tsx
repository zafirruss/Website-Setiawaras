import Footer from "@/components/public/Footer";
import SiteHeader from "@/components/public/SiteHeader";
import { getProfile } from "@/lib/queries";

// Halaman publik di-cache dan diperbarui otomatis; perubahan dari admin juga memicu revalidatePath.
export const revalidate = 300;

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  const location = [profile?.regency, profile?.province].filter(Boolean).join(", ") || "Indonesia";
  return (
    <>
      <SiteHeader location={location} />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <Footer profile={profile} />
    </>
  );
}
