import type { Metadata } from "next";
import Icon from "@/components/Icon";
import OrgFinder from "@/components/public/OrgFinder";
import { EmptyState, PageHero } from "@/components/public/ui";
import { critical, prisma } from "@/lib/db";
import { buildVisibleTree, initials, splitRoots, type Tree } from "@/lib/officials";
import { pageInfo } from "@/lib/site";
import { pageText } from "@/lib/site-settings";
import { getSiteSettings } from "@/lib/site-settings-server";
import { optimizeImage, telHref } from "@/lib/utils";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Struktur Pemerintahan Desa",
  description: "Susunan perangkat Pemerintah Desa Setiawaras dari Kepala Desa hingga Kepala Dusun.",
};

type Official = {
  id: string;
  parentId: string | null;
  displayOrder: number;
  name: string;
  position: string;
  photoUrl: string | null;
  photoAlt: string | null;
  photoConsent: boolean;
  termStart: Date | null;
  termEnd: Date | null;
  phone: string | null;
  email: string | null;
  contactConsent: boolean;
  status: string;
  dusun: { name: string } | null;
};

const year = (d: Date | null) => (d ? new Intl.DateTimeFormat("id-ID", { year: "numeric", timeZone: "Asia/Jakarta" }).format(d) : null);

function term(o: Official): string | null {
  const a = year(o.termStart);
  const b = year(o.termEnd);
  if (a && b) return `Periode ${a}–${b}`;
  if (a) return `Menjabat sejak ${a}`;
  return null;
}

function Card({ o }: { o: Official }) {
  const showPhoto = o.photoConsent && o.photoUrl;
  const showContact = o.contactConsent && (o.phone || o.email);
  const t = term(o);
  return (
    <div className="official-card">
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={optimizeImage(o.photoUrl!, 240)} alt={o.photoAlt || `Foto ${o.name}`} loading="lazy" decoding="async" />
      ) : (
        <span className="official-avatar" aria-hidden="true">
          {initials(o.name)}
        </span>
      )}
      <div>
        <small className="official-position">{o.position}</small>
        <strong>{o.name}</strong>
        {o.dusun && <small>{o.dusun.name}</small>}
        {t && <small>{t}</small>}
        {showContact && (
          <span className="official-contact">
            {o.phone && (
              <a href={telHref(o.phone)}>
                <Icon name="phone" size={12} /> {o.phone}
              </a>
            )}
            {o.email && (
              <a href={`mailto:${o.email}`}>
                <Icon name="mail" size={12} /> {o.email}
              </a>
            )}
          </span>
        )}
      </div>
    </div>
  );
}

/** Bagan pohon untuk layar lebar (CSS murni). */
function OrgTree({ nodes }: { nodes: Tree<Official>[] }) {
  return (
    <ul>
      {nodes.map((n) => (
        <li key={n.id}>
          <Card o={n} />
          {n.children.length > 0 && <OrgTree nodes={n.children} />}
        </li>
      ))}
    </ul>
  );
}

/** Daftar bertingkat yang bisa dilipat untuk ponsel. */
function OrgList({ nodes, depth = 0 }: { nodes: Tree<Official>[]; depth?: number }) {
  return (
    <ul className={depth === 0 ? "org-list" : undefined}>
      {nodes.map((n) => (
        <li key={n.id}>
          {n.children.length > 0 ? (
            <details open={depth < 1}>
              <summary>
                <Card o={n} />
                <span className="org-count">{n.children.length} bawahan</span>
              </summary>
              <OrgList nodes={n.children} depth={depth + 1} />
            </details>
          ) : (
            <Card o={n} />
          )}
        </li>
      ))}
    </ul>
  );
}

export default async function StructurePage() {
  const rows = await critical(
    () =>
      prisma.villageOfficial.findMany({
        where: { status: "PUBLISHED" },
        select: {
          id: true,
          parentId: true,
          displayOrder: true,
          name: true,
          position: true,
          photoUrl: true,
          photoAlt: true,
          photoConsent: true,
          termStart: true,
          termEnd: true,
          phone: true,
          email: true,
          contactConsent: true,
          status: true,
          dusun: { select: { name: true } },
        },
      }),
    [],
  );
  const { main, others } = splitRoots(buildVisibleTree(rows, () => true));
  const info = pageText(await getSiteSettings(), "struktur-pemerintahan");
  return (
    <>
      <PageHero eyebrow={info.eyebrow} title={info.title} desc={info.desc} icon="tree" crumbs={[{ label: "Profil Desa", href: "/profil" }, { label: "Struktur Pemerintahan" }]} />
      <section className="container section structure-section">
        {main.length === 0 ? (
          <EmptyState title="Struktur sedang disiapkan" text="Susunan perangkat desa akan ditampilkan setelah dikonfirmasi pemerintah desa." />
        ) : (
          <>
            <OrgFinder />
            <div className="org-tree" aria-label="Bagan struktur pemerintahan desa">
              <OrgTree nodes={main} />
            </div>
            <OrgList nodes={main} />
            {others.length > 0 && (
              <div className="org-others">
                <h2>Lembaga lain</h2>
                <div className="org-tree">
                  <OrgTree nodes={others} />
                </div>
                <OrgList nodes={others} />
              </div>
            )}
          </>
        )}
        <p className="data-disclaimer">
          <Icon name="info" size={16} />
          Susunan mengikuti Peraturan Desa tentang Susunan Organisasi dan Tata Kerja (SOTK) Pemerintah Desa Setiawaras. Foto dan
          kontak hanya ditampilkan atas persetujuan yang bersangkutan.
        </p>
      </section>
    </>
  );
}
