import Link from "next/link";
import Icon from "@/components/Icon";
import { Card, Lines, LinkButton, SectionTitle, toHref } from "@/components/public/ui";
import { getGallery, getProfile, latestEntries } from "@/lib/queries";
import { menuItems } from "@/lib/site";
import { FALLBACK_IMAGE, FALLBACK_IMAGE_SMALL, optimizeImage } from "@/lib/utils";
import { getSiteSettings } from "@/lib/site-settings-server";
import { getVillageStatsSafe } from "@/lib/village-stats";

export const revalidate = 300;

const firstLine = (t: string) => t.split("\n")[0];
const restLines = (t: string) => t.split("\n").slice(1).join(" ");

export default async function HomePage() {
  const [profile, s, wisata, umkm, berita, strip, stats] = await Promise.all([
    getProfile({ strict: true }),
    getSiteSettings(),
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
  const aboutLead =
    profile?.shortDescription ||
    "Selamat datang di Desa Setiawaras. Sebuah ruang kehidupan yang menyatukan pesona alam, kearifan lokal, dan semangat gotong royong dalam keseharian.";

  return (
    <>
      <section className="home-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="hero-bg"
          src={optimizeImage(s.heroImage, 1800)}
          // HP mengunduh versi 800px (±60 KB) alih-alih versi penuh (±330 KB).
          srcSet={s.heroImage === FALLBACK_IMAGE ? `${FALLBACK_IMAGE_SMALL} 800w, ${FALLBACK_IMAGE} 1376w` : undefined}
          sizes={s.heroImage === FALLBACK_IMAGE ? "100vw" : undefined}
          fetchPriority="high" decoding="async" alt="Hamparan sawah hijau, permukiman desa, dan pegunungan di sekitar Desa Setiawaras" />
        <div className="hero-shade" />
        <div className="container hero-content">
          <span className="hero-pill">
            <span /> {s.heroPill}
          </span>
          <h1>
            <Lines text={s.heroTitle} /> <span>{s.heroHighlight}</span>
          </h1>
          <p>
            <Lines text={s.heroText} />
          </p>
          <div className="hero-buttons">
            <LinkButton to={s.heroButtonLink} light>
              {s.heroButtonText}
            </LinkButton>
            <Link className="hero-secondary" href={toHref(s.heroSecondaryLink)}>
              <span>
                <Icon name="play" size={13} />
              </span>
              {s.heroSecondaryText}
            </Link>
          </div>
          <div className="hero-caption">
            <span className="tiny-line" />
            <Icon name="pin" size={13} /> {s.heroCaption}
          </div>
        </div>
        <div className="hero-side-label">{s.heroSideLabel}</div>
        <div className="torn-edge" />
      </section>

      <section className="quick-section container" aria-label="Akses cepat">
        <div className="quick-heading">
          <span>
            {firstLine(s.quickTitle)}
            <br />
            <strong>{restLines(s.quickTitle)}</strong>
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
          <img className="about-main" src={optimizeImage(s.aboutImage, 1000)} alt="Persawahan dan rumah warga desa" loading="lazy" decoding="async" />
          <div className="about-small">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={optimizeImage(s.aboutSmallImage, 700)} alt="Suasana kehidupan kampung" style={{ objectPosition: "85% center" }} loading="lazy" decoding="async" />
          </div>
          <div className="about-badge">
            <Icon name="leaf" size={29} />
            <span>
              {firstLine(s.aboutBadge)}
              <br />
              <strong>{restLines(s.aboutBadge)}</strong>
            </span>
          </div>
          <span className="dot-pattern" />
        </div>
        <div className="about-copy">
          <div className="eyebrow">
            <span />
            {s.aboutEyebrow}
          </div>
          <h2>
            <Lines text={s.aboutTitle} />
          </h2>
          <p>{aboutLead}</p>
          <p>{s.aboutText}</p>
          <div className="about-values">
            {s.aboutValues.split("\n").map((v) => v.trim()).filter(Boolean).map((v) => (
              <span key={v}>
                <i>
                  <Icon name="check" size={13} />
                </i>
                {v}
              </span>
            ))}
          </div>
          <LinkButton to="profil">{s.aboutButton}</LinkButton>
        </div>
      </section>

      {wisata.length > 0 && (
        <section className="potential-section">
          <div className="container">
            <SectionTitle
              eyebrow={s.wisataEyebrow}
              title={<Lines text={s.wisataTitle} />}
              text={s.wisataText}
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
            eyebrow={s.umkmEyebrow}
            title={<Lines text={s.umkmTitle} />}
            text={s.umkmText}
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
        <img src={optimizeImage(s.cultureImage, 1400)} alt="" loading="lazy" decoding="async" />
        <div className="culture-overlay" />
        <div>
          <div className="eyebrow">
            <span />
            {s.cultureEyebrow}
          </div>
          <h2>
            <Lines text={s.cultureTitle} />
          </h2>
          <p>
            <Lines text={s.cultureText} />
          </p>
          <LinkButton to="budaya" light>
            {s.cultureButton}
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
            <span className="small-tag">{s.herbalTag}</span>
          </div>
          <h2>
            <Lines text={s.herbalTitle} />
          </h2>
          <p>{s.herbalText}</p>
          <Link className="text-link" href="/tanaman-obat">
            {s.herbalLink}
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
            <span className="small-tag">{s.safetyTag}</span>
          </div>
          <h2>
            <Lines text={s.safetyTitle} />
          </h2>
          <p>{s.safetyText}</p>
          <Link className="text-link" href="/evakuasi">
            {s.safetyLink}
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
              eyebrow={s.newsEyebrow}
              title={<Lines text={s.newsTitle} />}
              text={s.newsText}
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
          <SectionTitle eyebrow={s.galleryEyebrow} title={<Lines text={s.galleryTitle} />} to="galeri" linkText="Buka galeri desa" />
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
              {s.ctaEyebrow}
            </div>
            <h2>
              <Lines text={s.ctaTitle} />
            </h2>
            <p>{s.ctaText}</p>
          </div>
          <LinkButton to={s.ctaLink} light>
            {s.ctaButton}
          </LinkButton>
        </div>
      </section>
    </>
  );
}
