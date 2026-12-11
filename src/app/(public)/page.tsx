import Link from "next/link";
import Icon from "@/components/Icon";
import { Card, LinkButton, SectionTitle } from "@/components/public/ui";
import { getGallery, getProfile, latestEntries } from "@/lib/queries";
import { menuItems } from "@/lib/site";
import { FALLBACK_IMAGE, optimizeImage } from "@/lib/utils";
import { getVillageStatsSafe } from "@/lib/village-stats";

export const revalidate = 300;

export default async function HomePage() {
  const [profile, wisata, umkm, berita, strip, stats] = await Promise.all([
    getProfile(),
    latestEntries("wisata", 3),
    latestEntries("umkm", 3),
    latestEntries("berita", 3),
    getGallery({ take: 4, featuredFirst: true }),
    getVillageStatsSafe(),
  ]);
  const nf = new Intl.NumberFormat("id-ID");
  // Ringkasan data desa hanya tampil bila sudah ada data yang disetujui.
  const summary = stats.hasData
    ? [
        { label: "Jumlah penduduk", value: stats.population ? nf.format(stats.population.total) : null, icon: "users" },
        { label: "Kartu Keluarga", value: stats.population ? nf.format(stats.population.households) : null, icon: "home" },
        { label: "Prevalensi stunting", value: stats.stunting?.prevalenceLabel ?? null, icon: "heart" },
        { label: "Balita terdata", value: stats.toddlers?.label ?? null, icon: "leaf" },
      ].filter((x) => x.value !== null)
    : [];
  const landscape = profile?.heroImage || FALLBACK_IMAGE;
  const aboutLead =
    profile?.shortDescription ||
    "Selamat datang di Desa Setiawaras. Sebuah ruang kehidupan yang menyatukan pesona alam, kearifan lokal, dan semangat gotong royong dalam keseharian.";

  return (
    <>
      <section className="home-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero-bg" src={optimizeImage(landscape, 1800)} fetchPriority="high" decoding="async" alt="Hamparan sawah hijau, permukiman desa, dan pegunungan di sekitar Desa Setiawaras" />
        <div className="hero-shade" />
        <div className="container hero-content">
          <span className="hero-pill">
            <span /> SELAMAT DATANG DI DESA SETIAWARAS
          </span>
          <h1>
            Desa yang Asri.
            <br />
            Cerita yang <span>Menginspirasi.</span>
          </h1>
          <p>
            Jelajahi keindahan alam, hangatnya budaya, dan potensi lokal
            <br className="desktop-br" /> yang tumbuh bersama masyarakat Desa Setiawaras.
          </p>
          <div className="hero-buttons">
            <LinkButton to="wisata" light>
              Jelajahi Potensi Desa
            </LinkButton>
            <Link className="hero-secondary" href="/profil">
              <span>
                <Icon name="play" size={13} />
              </span>
              Kenali Desa Kami
            </Link>
          </div>
          <div className="hero-caption">
            <span className="tiny-line" />
            <Icon name="pin" size={13} /> Sebuah cerita dari tanah yang kita cintai
          </div>
        </div>
        <div className="hero-side-label">ALAM TERJAGA · BUDAYA BERDAYA</div>
        <div className="torn-edge" />
      </section>

      <section className="quick-section container" aria-label="Akses cepat">
        <div className="quick-heading">
          <span>
            Lebih dekat
            <br />
            <strong>dengan desa.</strong>
          </span>
          <Icon name="arrow" size={24} />
        </div>
        <div className="quick-grid">
          {menuItems.map((item) => (
            <Link className="quick-item" key={item.path} href={`/${item.path}`}>
              <span className="quick-icon">
                <Icon name={item.icon} size={27} />
              </span>
              <strong>{item.name}</strong>
              <small>{item.desc}</small>
            </Link>
          ))}
        </div>
      </section>

      {summary.length > 0 && (
        <section className="container home-data" aria-label="Ringkasan data desa">
          <div className="home-data-head">
            <div className="eyebrow">
              <span />
              DATA DESA TERKINI
            </div>
            <Link className="text-link" href="/data-desa">
              Lihat dashboard data desa
              <Icon name="arrow" size={18} />
            </Link>
          </div>
          <div className="home-data-grid">
            {summary.map((item) => (
              <Link key={item.label} href="/data-desa" className="home-data-item">
                <Icon name={item.icon} size={22} />
                <strong>{item.value}</strong>
                <small>{item.label}</small>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="container section about-section">
        <div className="about-visual">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="about-main" src={optimizeImage(landscape, 1000)} alt="Persawahan dan rumah warga desa" loading="lazy" decoding="async" />
          <div className="about-small">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={optimizeImage(landscape, 700)} alt="Suasana kehidupan kampung" style={{ objectPosition: "85% center" }} loading="lazy" decoding="async" />
          </div>
          <div className="about-badge">
            <Icon name="leaf" size={29} />
            <span>
              Berakar pada tradisi,
              <br />
              <strong>tumbuh dengan harmoni.</strong>
            </span>
          </div>
          <span className="dot-pattern" />
        </div>
        <div className="about-copy">
          <div className="eyebrow">
            <span />
            SEKILAS TENTANG DESA
          </div>
          <h2>
            Tempat Alam dan
            <br />
            Kebersamaan Bertemu.
          </h2>
          <p>{aboutLead}</p>
          <p>
            Melalui ruang digital ini, kami mengajak Anda mengenal lebih dekat cerita desa, mendukung karya warga, dan
            merasakan hangatnya kebersamaan.
          </p>
          <div className="about-values">
            {["Alam yang lestari", "Budaya yang terjaga", "Warga yang berdaya", "Desa yang tangguh"].map((v) => (
              <span key={v}>
                <i>
                  <Icon name="check" size={13} />
                </i>
                {v}
              </span>
            ))}
          </div>
          <LinkButton to="profil">Lebih Dekat dengan Desa</LinkButton>
        </div>
      </section>

      {wisata.length > 0 && (
        <section className="potential-section">
          <div className="container">
            <SectionTitle
              eyebrow="TEMUKAN POTENSINYA"
              title={
                <>
                  Hal Sederhana,
                  <br />
                  Pesona yang Luar Biasa.
                </>
              }
              text="Ada banyak cara untuk jatuh cinta pada Desa Setiawaras."
              to="wisata"
              linkText="Jelajahi semua wisata"
            />
            <div className="card-grid">
              {wisata.map((e) => (
                <Card key={e.id} entry={e} />
              ))}
            </div>
          </div>
        </section>
      )}

      {umkm.length > 0 && (
        <section className="container section umkm-section">
          <SectionTitle
            eyebrow="DARI TANGAN WARGA"
            title="Lokal Karyanya, Istimewa Rasanya."
            text="Kenali pelaku usaha dan dukung potensi ekonomi desa kita."
            to="umkm"
            linkText="Lihat semua UMKM"
          />
          <div className="card-grid">
            {umkm.map((e) => (
              <Card key={e.id} entry={e} />
            ))}
          </div>
        </section>
      )}

      <section className="culture-banner container">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={optimizeImage(landscape, 1400)} alt="" loading="lazy" decoding="async" />
        <div className="culture-overlay" />
        <div>
          <div className="eyebrow">
            <span />
            WARISAN YANG KITA JAGA
          </div>
          <h2>
            Budaya Bukan Sekadar Cerita.
            <br />
            Ia Hidup Bersama Kita.
          </h2>
          <p>
            Kenali tradisi dan kearifan lokal yang menyatukan
            <br />
            generasi, dari dahulu hingga hari ini.
          </p>
          <LinkButton to="budaya" light>
            Temukan Cerita Budaya
          </LinkButton>
        </div>
        <span className="culture-line-art">
          <Icon name="culture" size={150} />
        </span>
      </section>

      <section className="container section care-section">
        <div className="care-card herbal-card">
          <div className="care-top">
            <span className="round-icon">
              <Icon name="leaf" size={27} />
            </span>
            <span className="small-tag">PENGETAHUAN LOKAL</span>
          </div>
          <h2>
            Kenali Tanaman,
            <br />
            Rawat Pengetahuan.
          </h2>
          <p>Jelajahi tanaman obat di sekitar kita beserta pengetahuan lokal dan informasi edukatifnya.</p>
          <Link className="text-link" href="/tanaman-obat">
            Jelajahi tanaman obat
            <Icon name="arrow" size={18} />
          </Link>
          <span className="care-decoration">
            <Icon name="leaf" size={140} />
          </span>
        </div>
        <div className="care-card safety-card">
          <div className="care-top">
            <span className="round-icon">
              <Icon name="shield" size={27} />
            </span>
            <span className="small-tag">BERSAMA LEBIH SIAGA</span>
          </div>
          <h2>
            Kenali Risiko.
            <br />
            Siapkan Langkah.
          </h2>
          <p>Pelajari kesiapsiagaan bencana, alur informasi evakuasi, dan pentingnya titik kumpul yang aman.</p>
          <Link className="text-link" href="/evakuasi">
            Informasi evakuasi bencana
            <Icon name="arrow" size={18} />
          </Link>
          <span className="care-decoration">
            <Icon name="shield" size={140} />
          </span>
        </div>
      </section>

      {berita.length > 0 && (
        <section className="news-section">
          <div className="container">
            <SectionTitle
              eyebrow="CERITA TERBARU"
              title="Kabar dari Desa Kita."
              text="Informasi, kegiatan, dan cerita baik dari Setiawaras."
              to="berita"
              linkText="Semua kabar desa"
            />
            <div className="card-grid">
              {berita.map((e) => (
                <Card key={e.id} entry={e} />
              ))}
            </div>
          </div>
        </section>
      )}

      {strip.length > 0 && (
        <section className="container section gallery-preview">
          <SectionTitle eyebrow="DALAM BINGKAI" title="Setiap Sudut Punya Cerita." to="galeri" linkText="Buka galeri desa" />
          <div className="gallery-strip">
            {strip.map((p) => (
              <Link key={p.id} href="/galeri">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={optimizeImage(p.image, 700)} alt={p.alt} loading="lazy" decoding="async" />
                <span>
                  {p.category}
                  <Icon name="diagonal" size={19} />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="visit-cta">
        <div className="container">
          <div>
            <div className="eyebrow">
              <span />
              RUANG UNTUK TERHUBUNG
            </div>
            <h2>Cerita Desa Ini Lebih Indah Bersama Anda.</h2>
            <p>Mari mengenal, mendukung, dan tumbuh bersama Desa Setiawaras.</p>
          </div>
          <LinkButton to="kontak" light>
            Hubungi Kami
          </LinkButton>
        </div>
      </section>
    </>
  );
}
