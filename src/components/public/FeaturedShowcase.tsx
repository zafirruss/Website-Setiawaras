"use client";

import { useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import { onTabKey } from "@/components/public/Interactive";
import FeaturedArt from "@/components/public/FeaturedArt";
import { FEATURED, mapsLink, type FeaturedItem, type FeaturedSection } from "@/lib/featured";
import { optimizeImage } from "@/lib/utils";

function Media({ t, cover, label = true }: { t: FeaturedItem; cover?: string; label?: boolean }) {
  if (cover) {
    return (
      <div className="wisata-art">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={optimizeImage(cover, 1200)} alt={t.name} loading="lazy" decoding="async" />
      </div>
    );
  }
  return <FeaturedArt kind={t.art} label={label} />;
}

/** Etalase konten unggulan (Wisata / UMKM) dengan pemilih interaktif di halaman daftar. */
export default function FeaturedShowcase({
  section,
  items,
}: {
  section: FeaturedSection;
  /** Konten unggulan yang sudah digabung dengan perubahan admin (cover = foto sampul dari admin). */
  items: (FeaturedItem & { cover?: string })[];
}) {
  const cfg = FEATURED[section];
  const slugs = items.map((t) => t.slug);
  const [active, setActive] = useState<string>(slugs[0]);
  const t = items.find((x) => x.slug === active) ?? items[0];

  return (
    <section className={`wisata-showcase is-${section}`} aria-labelledby={`${section}-unggulan`}>
      <div className="ws-intro">
        <div>
          <div className="eyebrow">
            <span />
            {cfg.eyebrow}
          </div>
          <h2 id={`${section}-unggulan`}>{cfg.title}</h2>
        </div>
        <p>{cfg.intro}</p>
      </div>

      <div className={`ws-picker count-${items.length}`} role="tablist" aria-label={`Pilih ${cfg.label}`} onKeyDown={(e) => onTabKey(e, slugs, active, setActive)}>
        {items.map((x) => (
          <button
            key={x.slug}
            role="tab"
            id={`ws-tab-${x.slug}`}
            aria-selected={active === x.slug}
            aria-controls="ws-panel"
            tabIndex={active === x.slug ? 0 : -1}
            className={active === x.slug ? "selected" : ""}
            onClick={() => setActive(x.slug)}
          >
            <span className="ws-thumb">
              <Media t={x} cover={x.cover} label={false} />
            </span>
            <span className="ws-pick-text">
              <small>{x.kind}</small>
              <strong>{x.name}</strong>
              <em>{x.tagline}</em>
            </span>
            <Icon name="arrow" size={18} />
          </button>
        ))}
      </div>

      <div className="ws-panel tab-panel" id="ws-panel" role="tabpanel" aria-labelledby={`ws-tab-${t.slug}`} key={t.slug}>
        <div className="ws-hero">
          <div className="ws-media">
            <Media t={t} cover={t.cover} />
            <span className="ws-badge">
              <Icon name="check" size={14} />
              {t.badge}
            </span>
          </div>
          <div className="ws-copy">
            <span className="small-tag">{t.kind}</span>
            <h3>{t.name}</h3>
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
            <div className="ws-cta">
              <Link className="button" href={`/${section}/${t.slug}`}>
                Lihat informasi lengkap
                <Icon name="arrow" size={17} />
              </Link>
              {t.mapsQuery && (
                <a className="button outline" href={mapsLink(t.mapsQuery)} target="_blank" rel="noopener noreferrer">
                  Cari di Maps
                  <Icon name="diagonal" size={16} />
                </a>
              )}
            </div>
          </div>
        </div>

        <ul className="ws-info">
          {t.info.map((i) => (
            <li key={i.label}>
              <span className="round-icon">
                <Icon name={i.icon} size={19} />
              </span>
              <div>
                <small>{i.label}</small>
                <strong>{i.value}</strong>
                {i.note && <em>{i.note}</em>}
              </div>
            </li>
          ))}
        </ul>

        <div className={`ws-highlights count-${t.highlights.length}`}>
          {t.highlights.map((h) => (
            <div key={h.title}>
              <Icon name={h.icon} size={22} />
              <strong>{h.title}</strong>
              <p>{h.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
