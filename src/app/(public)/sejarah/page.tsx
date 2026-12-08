import type { Metadata } from "next";
import ProfilePage from "@/components/public/ProfilePage";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Sejarah Desa",
  description: "Sejarah dan perjalanan Desa Setiawaras.",
};

export default function Page() {
  return <ProfilePage initialTab="Sejarah" />;
}
