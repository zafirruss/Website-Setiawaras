import Link from "next/link";
import Icon from "@/components/Icon";
import type { Entry } from "@/lib/queries";
import { optimizeImage } from "@/lib/utils";

export function LinkButton({
  to,
  children,
  light = false,
  outline = false,
}: {
  to: string;
  children: React.ReactNode;
  light?: boolean;
  outline?: boolean;
}) {
  return (
    <Link
      className={`button ${light ? "lime" : ""} ${outline ? "outline" : ""}`}
      href={toHref(to)}
    >
      {children}
      <Icon name="arrow" size={17} />
    </Link>
  );
}

/** Ubah "wisata" menjadi "/wisata"; tautan "/..." dan "https://..." dibiarkan. */
export function toHref(to: string): string {
  return to.startsWith("/") || to.startsWith("https://") ? to : `/${to}`;
}

/** Teks dengan baris baru (Enter) ditampilkan sebagai pindah baris. */
export function Lines({ text }: { text: string }) {
  const parts = text.split("\n");
  return (
    <>
      {parts.map((line, i) => (
        <span key={i} style={{ display: "contents" }}>
          {i > 0 && <br />}
          {line}
        </span>
      ))}
    </>
  );
}

export type BrandInfo = { name: string; tagline: string; logo?: string };

const DEFAULT_BRAND: BrandInfo = { name: "SETIAWARAS", tagline: "Harmoni Alam, Hangatnya Kebersamaan" };

export function Brand({ light = false, brand = DEFAULT_BRAND }: { light?: boolean; brand?: BrandInfo }) {
  return (
    <Link
      href="/"
      className={`brand ${light ? "brand-light" : ""}`}
      aria-label={`${brand.name}, beranda`}
    >
      <span className={`brand-mark ${brand.logo ? "has-logo" : ""}`}>
        {brand.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={optimizeImage(brand.logo, 120)} alt="" />
        ) : (
          <>
            <Icon name="leaf" size={29} />
            <i />
          </>
        )}
      </span>
      <span>
        {brand.name}
        <small>{brand.tagline}</small>
      </span>
    </Link>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  text,
  to,
  linkText,
}: {
  eyebrow: string;
  title: React.ReactNode;
  text?: string;
  to?: string;
  linkText?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        <div className="eyebrow">
          <span />
          {eyebrow}
        </div>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
      {to && (
        <Link className="text-link" href={`/${to}`}>
          {linkText || "Lihat selengkapnya"}
          <Icon name="arrow" size={18} />
        </Link>
      )}
    </div>
  );
}

export function Card({ entry }: { entry: Entry }) {
  return (
    <Link className="content-card" href={`/${entry.type}/${entry.id}`}>
      <div className="card-image">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={optimizeImage(entry.image, 700)}
          alt=""
          loading="lazy"
          decoding="async"
        />
        <span className="category-label">{entry.category}</span>
        <span className="image-arrow">
          <Icon name="diagonal" size={20} />
        </span>
      </div>
      <div className="card-body">
        <div className="card-meta">
          <Icon
            name={
              entry.type === "berita"
                ? "calendar"
                : entry.type === "tanaman-obat"
                  ? "leaf"
                  : "pin"
            }
            size={13}
          />
          {entry.meta}
        </div>
        <h3>{entry.title}</h3>
        <p>{entry.description}</p>
        {entry.latin && <em>{entry.latin}</em>}
      </div>
    </Link>
  );
}

/** Catatan keselamatan/batasan informasi (PRD 4.1, 6.4, 6.5). */
export function SafetyNote({ kind }: { kind: "plant" | "evacuation" }) {
  return (
    <div className="demo-note safety-note">
      <Icon name="shield" size={19} />
      <p>
        {kind === "plant" ? (
          <>
            <strong>Informasi edukatif, bukan pengganti nasihat medis.</strong>{" "}
            Website ini tidak memberikan diagnosis maupun resep. Konsultasikan
            keluhan kepada tenaga kesehatan, terutama bila berat atau berlanjut.
          </>
        ) : (
          <>
            <strong>Kesiapsiagaan, bukan peringatan real-time.</strong> Panduan
            ini tidak menggantikan arahan resmi BPBD dan petugas setempat saat
            bencana terjadi. Ikuti selalu instruksi petugas.
          </>
        )}
      </p>
    </div>
  );
}

export function EmptyState({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <Icon name="leaf" size={36} />
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}

export function Paragraphs({ items }: { items: string[] }) {
  return (
    <>
      {items.map((text, i) => (
        <p key={i}>{text}</p>
      ))}
    </>
  );
}

export function Pagination({
  page,
  pages,
  basePath,
  params,
}: {
  page: number;
  pages: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
    if (p > 1) qs.set("page", String(p));
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  return (
    <nav className="pagination" aria-label="Halaman daftar">
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev">
          ← Sebelumnya
        </Link>
      ) : (
        <span aria-disabled="true">← Sebelumnya</span>
      )}
      <span className="pagination-current">
        Halaman {page} dari {pages}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} rel="next">
          Berikutnya →
        </Link>
      ) : (
        <span aria-disabled="true">Berikutnya →</span>
      )}
    </nav>
  );
}

export function PageHero({
  eyebrow,
  title,
  desc,
  icon = "leaf",
  crumbs = [],
  variant,
}: {
  eyebrow: string;
  title: string;
  desc: string;
  icon?: string;
  crumbs?: { label: string; href?: string }[];
  variant?: "evac";
}) {
  return (
    <section className={`page-hero ${variant === "evac" ? "evac-hero" : ""}`}>
      <div className="container">
        <nav className="breadcrumb" aria-label="Jejak halaman">
          <Link href="/">Beranda</Link>
          {crumbs.map((c) => (
            <span key={c.label} style={{ display: "contents" }}>
              <span>/</span>
              {c.href ? (
                <Link href={c.href}>{c.label}</Link>
              ) : (
                <span>{c.label}</span>
              )}
            </span>
          ))}
        </nav>
        <div className="eyebrow">
          <span />
          {eyebrow}
        </div>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      <div className="hero-decoration">
        <Icon name={icon} size={180} />
      </div>
    </section>
  );
}
