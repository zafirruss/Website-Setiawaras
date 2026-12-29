import Link from "next/link";
import Icon from "@/components/Icon";
import { Brand, Lines, type BrandInfo } from "@/components/public/ui";
import type { VillageProfile } from "@prisma/client";
import type { SiteSettings } from "@/lib/site-settings";
import { tiktokAccount } from "@/lib/utils";

export default function Footer({ profile, settings: s, brand }: { profile: VillageProfile | null; settings: SiteSettings; brand: BrandInfo }) {
  const year = new Date().getFullYear();
  const tiktok = tiktokAccount(profile?.tiktokAccount);
  const place = [profile?.villageName ? `Desa ${profile.villageName}` : "Desa Setiawaras", profile?.regency, profile?.province]
    .filter(Boolean)
    .join(", ");
  return (
    <footer>
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand">
            <Brand light brand={brand} />
            <p>
              <Lines text={s.footerText} />
            </p>
            <div className="footer-status">
              <span />
              {s.footerStatus}
            </div>
          </div>
          <div>
            <h4>Jelajahi Desa</h4>
            <Link href="/profil">Profil Desa</Link>
            <Link href="/sejarah">Sejarah Desa</Link>
            <Link href="/struktur-pemerintahan">Struktur Pemerintahan</Link>
            <Link href="/data-desa">Data Desa</Link>
            <Link href="/budaya">Adat & Budaya</Link>
            <Link href="/wisata">Wisata Desa</Link>
            <Link href="/umkm">UMKM Desa</Link>
          </div>
          <div>
            <h4>Informasi</h4>
            <Link href="/tanaman-obat">Tanaman Obat</Link>
            <Link href="/evakuasi">Evakuasi Bencana</Link>
            <Link href="/berita">Berita & Pengumuman</Link>
            <Link href="/galeri">Galeri Desa</Link>
          </div>
          <div className="footer-contact">
            <h4>Mari Terhubung</h4>
            <Link href="/kontak">
              <Icon name="pin" size={17} />
              {place}
            </Link>
            <Link href="/kontak">
              <Icon name="mail" size={17} />
              Informasi kontak desa
              <Icon name="diagonal" size={13} />
            </Link>
            {profile?.address ? (
              <p>{profile.address}</p>
            ) : (
              <p>
                Alamat dan kontak resmi
                <br />
                dalam proses konfirmasi.
              </p>
            )}
            <div className="footer-social">
              {profile?.instagramUrl && (
                <a href={profile.instagramUrl} target="_blank" rel="noopener noreferrer">
                  Instagram
                </a>
              )}
              {profile?.facebookUrl && (
                <a href={profile.facebookUrl} target="_blank" rel="noopener noreferrer">
                  Facebook
                </a>
              )}
              {profile?.youtubeUrl && (
                <a href={profile.youtubeUrl} target="_blank" rel="noopener noreferrer">
                  YouTube
                </a>
              )}
              {tiktok && (
                <a href={tiktok.url} target="_blank" rel="noopener noreferrer" aria-label={`TikTok ${tiktok.handle}`}>
                  TikTok {tiktok.handle}
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {year} {s.footerCopyright}
          </span>
          <span>{s.footerCredit}</span>
          <Link href="/kontak">
            Saran & Koreksi
            <Icon name="diagonal" size={12} />
          </Link>
        </div>
      </div>
    </footer>
  );
}
