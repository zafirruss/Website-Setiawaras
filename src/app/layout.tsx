import type { Metadata, Viewport } from "next";
import { DM_Sans, Manrope } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
import { siteUrl } from "@/lib/site";
import { getSiteSettings } from "@/lib/site-settings-server";

const baseMetadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Desa Setiawaras — Harmoni Alam, Hangatnya Kebersamaan",
    template: "%s | Desa Setiawaras",
  },
  description:
    "Website resmi Desa Setiawaras: profil desa, adat dan budaya, UMKM, wisata, tanaman obat, informasi evakuasi bencana, galeri, dan berita.",
  applicationName: "Desa Setiawaras",
  icons: { icon: "/favicon.png" },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Desa Setiawaras",
    title: "Desa Setiawaras — Harmoni Alam, Hangatnya Kebersamaan",
    description: "Jelajahi keindahan alam, hangatnya budaya, dan potensi lokal Desa Setiawaras.",
    images: [{ url: "/images/setiawaras-landscape.webp" }],
  },
};

/** Favicon dan gambar pratinjau tautan (WhatsApp/Facebook) mengikuti menu "Tampilan Website". */
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  return {
    ...baseMetadata,
    icons: { icon: s.faviconImage || "/favicon.png" },
    openGraph: { ...baseMetadata.openGraph, images: [{ url: s.heroImage }] },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#31532e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${dmSans.variable} ${manrope.variable}`}>
      <body>{children}</body>
    </html>
  );
}
