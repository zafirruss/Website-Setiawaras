import type { Metadata } from "next";
import ProfilePage from "@/components/public/ProfilePage";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Profil Desa",
  description: "Mengenal identitas, perjalanan, dan semangat kebersamaan Desa Setiawaras.",
};

export default function Page() {
  return <ProfilePage initialTab="Tentang Desa" />;
}
