import { LinkButton, PageHero } from "@/components/public/ui";

export default function NotFound() {
  return (
    <>
      <PageHero eyebrow="Desa Setiawaras" title="Halaman Tidak Ditemukan" desc="Halaman yang Anda cari tidak tersedia atau sudah dipindahkan. Mari kembali menjelajahi desa." />
      <div className="container section">
        <LinkButton to="">Kembali ke beranda</LinkButton>
      </div>
    </>
  );
}
