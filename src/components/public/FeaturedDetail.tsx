import Link from "next/link";
import Icon from "@/components/Icon";
import { CopyButton, ShareButton } from "@/components/public/Interactive";
import { PhotoViewer } from "@/components/public/Lightbox";
import FeaturedArt from "@/components/public/FeaturedArt";
import { FEATURED, mapsLink, type FeaturedItem, type FeaturedSection } from "@/lib/featured";

const CONTACT_ICON = { instagram: "instagram", phone: "phone", mail: "mail" } as const;

/** Halaman detail lengkap konten unggulan. Tampil walau database kosong; foto admin menggantikan ilustrasi. */
export default function FeaturedDetail({ section, t, cover }: { section: FeaturedSection; t: FeaturedItem; cover?: string | null }) {
  const cfg = FEATURED[section];
  const others = cfg.items.filter((x) => x.slug !== t.slug);
  return (
    <div className="container section wisata-detail">
      <Link href={`/${section}`} className="text-link back-link">
        <Icon name="arrow" size={17} />
        Kembali ke {cfg.label}
      </Link>

      <div className="wd-hero">
        <div className="wd-media">
          {cover ? <PhotoViewer photo={{ title: t.name, image: cover, alt: t.name }} /> : <FeaturedArt kind={t.art} />}
          <span className="ws-badge">
            <Icon name="check" size={14} />
            {t.badge}
          </span>
        </div>
        <div className="wd-intro">
          <span className="small-tag">{t.kind}</span>
          <h2>{t.name}</h2>
          <p className="ws-tagline">{t.tagline}</p>
          <p>{t.summary}</p>
          <dl className="ws-stats">
            {t.stats.map((s) => (
              <div key={s.label}>
                <dt>{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="wd-layout">
        <article>
          <section className="wd-block">
            <h3>
              <Icon name="file" size={19} /> Tentang {t.name}
            </h3>
            {t.story.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </section>

          <section className="wd-block">
            <h3>
              <Icon name="leaf" size={19} /> Daya tarik utama
            </h3>
            <div className="ws-highlights is-two">
              {t.highlights.map((h) => (
                <div key={h.title}>
                  <Icon name={h.icon} size={22} />
                  <strong>{h.title}</strong>
                  <p>{h.text}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="wd-block wd-rules">
            <h3>
              <Icon name="shield" size={19} /> {t.rules.title}
            </h3>
            <ul>
              {t.rules.items.map((r) => (
                <li key={r}>
                  <Icon name="check" size={16} />
                  {r}
                </li>
              ))}
            </ul>
          </section>

          {t.audience && (
            <section className="wd-block">
              <h3>
                <Icon name="users" size={19} /> Siapa saja yang berkunjung
              </h3>
              <div className="wd-chips">
                {t.audience.map((a) => (
                  <span key={a}>{a}</span>
                ))}
              </div>
            </section>
          )}

          {t.timeline.length > 0 && (
            <section className="wd-block">
              <h3>
                <Icon name="calendar" size={19} /> Perjalanan
              </h3>
              <ol className="wd-timeline">
                {t.timeline.map((x) => (
                  <li key={x.when + x.text}>
                    <b>{x.when}</b>
                    <p>{x.text}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="wd-sources">
            <h4>Sumber informasi</h4>
            <ul>
              {t.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.label}
                    <Icon name="diagonal" size={13} />
                  </a>
                </li>
              ))}
            </ul>
            <p>Informasi seperti jam buka dan harga dapat berubah. Konfirmasi ke pengelola sebelum datang.</p>
          </section>
        </article>

        <aside className="detail-sidebar wd-sidebar">
          <h3>{section === "wisata" ? "Rencanakan Kunjungan" : "Informasi Usaha"}</h3>
          <ul className="wd-facts">
            {t.info.map((i) => (
              <li key={i.label}>
                <Icon name={i.icon} size={17} />
                <div>
                  <small>{i.label}</small>
                  <strong>{i.value}</strong>
                  {i.note && <em>{i.note}</em>}
                </div>
              </li>
            ))}
          </ul>

          {t.facilities && t.facilities.length > 0 && (
            <>
              <h4>Fasilitas desa wisata</h4>
              <div className="wd-chips">
                {t.facilities.map((f) => (
                  <span key={f}>
                    <Icon name="check" size={13} /> {f}
                  </span>
                ))}
              </div>
            </>
          )}

          <h4>Hubungi</h4>
          {t.contacts.length > 0 ? (
            <ul className="wd-contacts">
              {t.contacts.map((c) => (
                <li key={c.href}>
                  <a href={c.href} target={c.kind === "instagram" ? "_blank" : undefined} rel="noopener noreferrer">
                    <Icon name={CONTACT_ICON[c.kind]} size={16} />
                    <span>
                      <small>{c.label}</small>
                      {c.value}
                    </span>
                  </a>
                  {c.kind !== "instagram" && <CopyButton text={c.value} label="Salin" />}
                </li>
              ))}
            </ul>
          ) : (
            <p className="wd-nocontact">Kontak usaha belum dipublikasikan. Hubungi Pemerintah Desa Setiawaras melalui halaman Kontak.</p>
          )}

          {t.mapsQuery ? (
            <a className="button wd-maps" href={mapsLink(t.mapsQuery)} target="_blank" rel="noopener noreferrer">
              Cari lokasi di Google Maps
              <Icon name="diagonal" size={16} />
            </a>
          ) : (
            t.contacts.length === 0 && (
              <Link className="button wd-maps" href="/kontak">
                Hubungi Pemerintah Desa
                <Icon name="arrow" size={16} />
              </Link>
            )
          )}
          <ShareButton title={t.name} text={t.tagline} />

          {t.sidebarNote && (
            <div className="sidebar-note">
              <Icon name="info" size={18} />
              <p>{t.sidebarNote}</p>
            </div>
          )}
        </aside>
      </div>

      {others.length > 0 && (
        <div className="wd-others">
          <h3>{section === "wisata" ? "Destinasi unggulan lainnya" : "Usaha lainnya di Setiawaras"}</h3>
          <div className={`wd-others-grid count-${others.length}`}>
            {others.map((o) => (
              <Link className="wd-next" href={`/${section}/${o.slug}`} key={o.slug}>
                <span className="wd-next-art">
                  <FeaturedArt kind={o.art} label={false} />
                </span>
                <span>
                  <small>{o.kind}</small>
                  <strong>{o.name}</strong>
                  <em>{o.tagline}</em>
                </span>
                <Icon name="arrow" size={20} />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
